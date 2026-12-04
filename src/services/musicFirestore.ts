import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, OWNER_EMAIL } from '../firebase';
import { INITIAL_ALBUMS, INITIAL_ARTISTS, INITIAL_TRACKS } from '../data/initialData';
import { EntryStatus, MusicAlbum, MusicArtist, MusicTrackItem } from '../types';

function clampStr(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const pendingAdminVerifications = new Map<string, Promise<boolean>>();
const pendingCatalogSeeds = new Map<string, Promise<boolean>>();

export async function verifyAndBootstrapOwnerAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (!uid || !emailVerified) return false;

  const existingPromise = pendingAdminVerifications.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async (): Promise<boolean> => {
    const adminRef = doc(db, 'admins', uid);
    try {
      const snap = await getDoc(adminRef);
      if (snap.exists()) {
        const data = snap.data();
        return data.role === 'owner' && data.uid === uid;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `admins/${uid}`);
    }

    if (email && email.toLowerCase() === OWNER_EMAIL.toLowerCase()) {
      try {
        await setDoc(adminRef, {
          uid,
          email,
          role: 'owner',
          createdAt: serverTimestamp(),
        });
        return true;
      } catch (createErr) {
        // Check once whether a concurrent client just created the record
        try {
          const retrySnap = await getDoc(adminRef);
          if (retrySnap.exists()) {
            const data = retrySnap.data();
            return data.role === 'owner' && data.uid === uid;
          }
        } catch {
          // ignore re-read error and surface original create error
        }
        handleFirestoreError(createErr, OperationType.CREATE, `admins/${uid}`);
      }
    }

    return false;
  })();

  pendingAdminVerifications.set(uid, run);
  try {
    return await run;
  } finally {
    pendingAdminVerifications.delete(uid);
  }
}

export async function checkCatalogInitialized(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'music_meta', 'catalog'));
    return snap.exists() && snap.data().initialized === true;
  } catch {
    return false;
  }
}

export async function seedInitialMusicCatalogIfNeeded(ownerUid: string): Promise<boolean> {
  const existingSeed = pendingCatalogSeeds.get(ownerUid);
  if (existingSeed) {
    return existingSeed;
  }

  const run = (async (): Promise<boolean> => {
    const metaRef = doc(db, 'music_meta', 'catalog');
    try {
      const metaSnap = await getDoc(metaRef);
      if (metaSnap.exists() && metaSnap.data().initialized === true) {
        return false;
      }

      const batch = writeBatch(db);

      for (const artist of INITIAL_ARTISTS) {
        batch.set(doc(db, 'music_artists', artist.id), {
          name: clampStr(artist.name, 120),
          shortName: clampStr(artist.shortName, 60),
          imageUrl: clampStr(artist.imageUrl, 1000),
          status: artist.status,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const album of INITIAL_ALBUMS) {
        batch.set(doc(db, 'music_albums', album.id), {
          title: clampStr(album.title, 160),
          artist: clampStr(album.artist, 120),
          year: clampStr(album.year, 16),
          imageUrl: clampStr(album.imageUrl, 1000),
          audioUrl: clampStr(album.audioUrl, 1000),
          status: album.status,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const track of INITIAL_TRACKS) {
        batch.set(doc(db, 'music_tracks', track.id), {
          title: clampStr(track.title, 160),
          subtitle: clampStr(track.subtitle, 180),
          type: track.type,
          externalUrl: clampStr(track.externalUrl, 1000),
          audioUrl: clampStr(track.audioUrl, 1000),
          imageUrl: clampStr(track.imageUrl, 1000),
          status: track.status,
          ownerUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(metaRef, {
        initialized: true,
        ownerUid,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'music_meta/catalog');
    }
  })();

  pendingCatalogSeeds.set(ownerUid, run);
  try {
    return await run;
  } finally {
    pendingCatalogSeeds.delete(ownerUid);
  }
}

export function subscribeMusicCatalog(
  ownerUid: string | null,
  onArtists: (items: MusicArtist[]) => void,
  onAlbums: (items: MusicAlbum[]) => void,
  onTracks: (items: MusicTrackItem[]) => void
): () => void {
  const artistsQ = ownerUid
    ? query(collection(db, 'music_artists'), where('ownerUid', '==', ownerUid))
    : query(collection(db, 'music_artists'), where('status', '==', 'published'));

  const albumsQ = ownerUid
    ? query(collection(db, 'music_albums'), where('ownerUid', '==', ownerUid))
    : query(collection(db, 'music_albums'), where('status', '==', 'published'));

  const tracksQ = ownerUid
    ? query(collection(db, 'music_tracks'), where('ownerUid', '==', ownerUid))
    : query(collection(db, 'music_tracks'), where('status', '==', 'published'));

  const unsubArtists = onSnapshot(
    artistsQ,
    (snap) => {
      const list: MusicArtist[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          shortName: String(data.shortName || ''),
          imageUrl: String(data.imageUrl || ''),
          status: (data.status === 'draft' ? 'draft' : 'published') as EntryStatus,
          ownerUid: String(data.ownerUid || ''),
        };
      });
      onArtists(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'music_artists');
    }
  );

  const unsubAlbums = onSnapshot(
    albumsQ,
    (snap) => {
      const list: MusicAlbum[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          artist: String(data.artist || ''),
          year: String(data.year || ''),
          imageUrl: String(data.imageUrl || ''),
          audioUrl: String(data.audioUrl || ''),
          status: (data.status === 'draft' ? 'draft' : 'published') as EntryStatus,
          ownerUid: String(data.ownerUid || ''),
        };
      });
      onAlbums(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'music_albums');
    }
  );

  const unsubTracks = onSnapshot(
    tracksQ,
    (snap) => {
      const list: MusicTrackItem[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title || ''),
          subtitle: String(data.subtitle || ''),
          type: data.type === 'playlist' ? 'playlist' : 'track',
          externalUrl: String(data.externalUrl || ''),
          audioUrl: String(data.audioUrl || ''),
          imageUrl: String(data.imageUrl || ''),
          status: (data.status === 'draft' ? 'draft' : 'published') as EntryStatus,
          ownerUid: String(data.ownerUid || ''),
        };
      });
      onTracks(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'music_tracks');
    }
  );

  return () => {
    unsubArtists();
    unsubAlbums();
    unsubTracks();
  };
}

function requireCurrentUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    handleFirestoreError(
      new Error('Missing or insufficient permissions: authentication required.'),
      OperationType.WRITE,
      null
    );
  }
  return uid;
}

export async function createMusicArtistInFirestore(input: {
  name: string;
  shortName: string;
  imageUrl: string;
  status: EntryStatus;
}) {
  const uid = requireCurrentUid();
  const id = makeDocId('artist');
  const path = `music_artists/${id}`;
  try {
    await setDoc(doc(db, 'music_artists', id), {
      name: clampStr(input.name, 120) || 'Untitled Artist',
      shortName: clampStr(input.shortName || input.name, 60) || 'Artist',
      imageUrl: clampStr(input.imageUrl, 1000),
      status: input.status,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMusicArtistInFirestore(
  id: string,
  updates: Partial<{ name: string; shortName: string; imageUrl: string; status: EntryStatus }>
) {
  requireCurrentUid();
  const path = `music_artists/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.name !== undefined) payload.name = clampStr(updates.name, 120);
  if (updates.shortName !== undefined) payload.shortName = clampStr(updates.shortName, 60);
  if (updates.imageUrl !== undefined) payload.imageUrl = clampStr(updates.imageUrl, 1000);
  if (updates.status !== undefined) payload.status = updates.status;

  try {
    await updateDoc(doc(db, 'music_artists', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMusicArtistInFirestore(id: string) {
  requireCurrentUid();
  const path = `music_artists/${id}`;
  try {
    await deleteDoc(doc(db, 'music_artists', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMusicAlbumInFirestore(input: {
  title: string;
  artist: string;
  year: string;
  imageUrl: string;
  audioUrl: string;
  status: EntryStatus;
}) {
  const uid = requireCurrentUid();
  const id = makeDocId('album');
  const path = `music_albums/${id}`;
  try {
    await setDoc(doc(db, 'music_albums', id), {
      title: clampStr(input.title, 160) || 'Untitled Album',
      artist: clampStr(input.artist, 120) || 'Archive Artist',
      year: clampStr(input.year, 16) || String(new Date().getFullYear()),
      imageUrl: clampStr(input.imageUrl, 1000),
      audioUrl: clampStr(input.audioUrl, 1000),
      status: input.status,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMusicAlbumInFirestore(
  id: string,
  updates: Partial<{
    title: string;
    artist: string;
    year: string;
    imageUrl: string;
    audioUrl: string;
    status: EntryStatus;
  }>
) {
  requireCurrentUid();
  const path = `music_albums/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = clampStr(updates.title, 160);
  if (updates.artist !== undefined) payload.artist = clampStr(updates.artist, 120);
  if (updates.year !== undefined) payload.year = clampStr(updates.year, 16);
  if (updates.imageUrl !== undefined) payload.imageUrl = clampStr(updates.imageUrl, 1000);
  if (updates.audioUrl !== undefined) payload.audioUrl = clampStr(updates.audioUrl, 1000);
  if (updates.status !== undefined) payload.status = updates.status;

  try {
    await updateDoc(doc(db, 'music_albums', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMusicAlbumInFirestore(id: string) {
  requireCurrentUid();
  const path = `music_albums/${id}`;
  try {
    await deleteDoc(doc(db, 'music_albums', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createMusicTrackInFirestore(input: {
  title: string;
  subtitle: string;
  type: 'track' | 'playlist';
  externalUrl: string;
  audioUrl: string;
  imageUrl: string;
  status: EntryStatus;
}) {
  const uid = requireCurrentUid();
  const id = makeDocId(input.type === 'playlist' ? 'playlist' : 'track');
  const path = `music_tracks/${id}`;
  try {
    await setDoc(doc(db, 'music_tracks', id), {
      title: clampStr(input.title, 160) || 'Untitled Track',
      subtitle: clampStr(input.subtitle, 180) || 'External link',
      type: input.type,
      externalUrl: clampStr(input.externalUrl, 1000),
      audioUrl: clampStr(input.audioUrl, 1000),
      imageUrl: clampStr(input.imageUrl, 1000),
      status: input.status,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMusicTrackInFirestore(
  id: string,
  updates: Partial<{
    title: string;
    subtitle: string;
    type: 'track' | 'playlist';
    externalUrl: string;
    audioUrl: string;
    imageUrl: string;
    status: EntryStatus;
  }>
) {
  requireCurrentUid();
  const path = `music_tracks/${id}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (updates.title !== undefined) payload.title = clampStr(updates.title, 160);
  if (updates.subtitle !== undefined) payload.subtitle = clampStr(updates.subtitle, 180);
  if (updates.type !== undefined) payload.type = updates.type;
  if (updates.externalUrl !== undefined) payload.externalUrl = clampStr(updates.externalUrl, 1000);
  if (updates.audioUrl !== undefined) payload.audioUrl = clampStr(updates.audioUrl, 1000);
  if (updates.imageUrl !== undefined) payload.imageUrl = clampStr(updates.imageUrl, 1000);
  if (updates.status !== undefined) payload.status = updates.status;

  try {
    await updateDoc(doc(db, 'music_tracks', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMusicTrackInFirestore(id: string) {
  requireCurrentUid();
  const path = `music_tracks/${id}`;
  try {
    await deleteDoc(doc(db, 'music_tracks', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
