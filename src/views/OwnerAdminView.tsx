import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { IMAGES } from '../data/initialData';
import {
  EntryStatus,
  MusicAlbum,
  MusicArtist,
  MusicTrackItem,
  SitePolicy,
  UserPhoto,
  UserPost,
} from '../types';
import { ArchiveImage } from '../components/ArchiveImage';
import { IosBackButton, IosNavIconButton } from '../components/IosNavIcons';
import { getPageTransition, getSpringTransition } from '../motionConfig';

type ArchiveKind = 'photo' | 'writing' | 'interest';
type MusicKind = 'artist' | 'album' | 'track';

interface MusicModalState {
  mode: 'create' | 'edit';
  kind: MusicKind;
  id?: string;
  nameOrTitle: string;
  secondary: string; // shortName (artist) | artist (album) | subtitle (track)
  year: string;
  trackType: 'track' | 'playlist';
  imageUrl: string;
  externalUrl: string;
  audioUrl: string;
  status: EntryStatus;
}

const EMPTY_MUSIC_MODAL = (kind: MusicKind): MusicModalState => ({
  mode: 'create',
  kind,
  nameOrTitle: '',
  secondary: '',
  year: String(new Date().getFullYear()),
  trackType: 'track',
  imageUrl: IMAGES.albumNocturne,
  externalUrl: '',
  audioUrl: '',
  status: 'published',
});

export const OwnerAdminView: React.FC = () => {
  const {
    photos,
    writings,
    artists,
    albums,
    tracks,
    interests,
    comments,
    allUsersForAdmin,
    sitePolicy,
    userPhotos,
    userPosts,
    isOwnerAuthed,
    ownerUid,
    ownerEmail,
    activeAppearance,
    navigate,
    createAdminEntry,
    toggleEntryStatus,
    deleteEntry,
    createMusicArtist,
    updateMusicArtist,
    deleteMusicArtist,
    createMusicAlbum,
    updateMusicAlbum,
    deleteMusicAlbum,
    createMusicTrack,
    updateMusicTrack,
    deleteMusicTrack,
    updateCommentStatus,
    saveSitePolicy,
    setUserBannedStatus,
    deletePersonalPhoto,
    deletePersonalPost,
    signOutOwner,
  } = useApp();

  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [activeTab, setActiveTab] = useState<
    'music' | 'users' | 'governance' | 'content' | 'comments'
  >('music');
  const [musicFilter, setMusicFilter] = useState<'all' | MusicKind>('all');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Governance policy draft
  const [policyDraft, setPolicyDraft] = useState<SitePolicy>(sitePolicy);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [banBusyUid, setBanBusyUid] = useState<string | null>(null);

  useEffect(() => {
    setPolicyDraft(sitePolicy);
  }, [sitePolicy]);

  // Archive modal state
  const [createArchiveOpen, setCreateArchiveOpen] = useState(false);
  const [newType, setNewType] = useState<ArchiveKind>('photo');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('stillness');
  const [newDesc, setNewDesc] = useState('');
  const [newMediaUrl, setNewMediaUrl] = useState('');

  // Music create/edit modal state
  const [musicModal, setMusicModal] = useState<MusicModalState | null>(null);

  // Unified delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<
    | {
        scope: 'archive' | 'music';
        kind: ArchiveKind | MusicKind;
        id: string;
        title: string;
      }
    | {
        scope: 'member-photo';
        id: string;
        title: string;
        photo: UserPhoto;
      }
    | {
        scope: 'member-post';
        id: string;
        title: string;
        post: UserPost;
      }
    | null
  >(null);

  if (!isOwnerAuthed) {
    return (
      <div className="min-h-screen flex flex-col max-w-md mx-auto px-4 py-8 justify-center">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
          className="rounded-[28px] ios-glass-card border-light-error/40 dark:border-dark-error/40 p-6 flex flex-col items-center text-center gap-4"
        >
          <span
            className="material-symbols-outlined text-[32px] text-light-error dark:text-dark-error"
            aria-hidden="true"
          >
            gpp_bad
          </span>
          <h1 className="text-headline-md">Owner UID Required</h1>
          <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Sign in with the verified owner Google account to manage music, entries, and comments.
          </p>
          <button
            type="button"
            onClick={() => navigate('owner-login')}
            className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer ios-pressable"
          >
            Go to Owner Login
          </button>
        </motion.div>
      </div>
    );
  }

  const showNotice = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3200);
  };

  const archiveEntries = [
    ...photos.map((p) => ({
      kind: 'photo' as const,
      id: p.id,
      label: `PHOTO · ${p.status.toUpperCase()}`,
      date: p.date,
      title: p.title,
      status: p.status,
    })),
    ...writings.map((w) => ({
      kind: 'writing' as const,
      id: w.id,
      label: `WRITING · ${w.status.toUpperCase()}`,
      date: w.date,
      title: w.title,
      status: w.status,
    })),
    ...interests.map((i) => ({
      kind: 'interest' as const,
      id: i.id,
      label: `INTEREST · ${i.status.toUpperCase()}`,
      date: '2026.11.15',
      title: i.title,
      status: i.status,
    })),
  ];

  const totalMusicCount = artists.length + albums.length + tracks.length;

  const openEditArtist = (artist: MusicArtist) => {
    setMusicModal({
      mode: 'edit',
      kind: 'artist',
      id: artist.id,
      nameOrTitle: artist.name,
      secondary: artist.shortName,
      year: '',
      trackType: 'track',
      imageUrl: artist.imageUrl,
      externalUrl: '',
      audioUrl: '',
      status: artist.status,
    });
  };

  const openEditAlbum = (album: MusicAlbum) => {
    setMusicModal({
      mode: 'edit',
      kind: 'album',
      id: album.id,
      nameOrTitle: album.title,
      secondary: album.artist,
      year: album.year,
      trackType: 'track',
      imageUrl: album.imageUrl,
      externalUrl: '',
      audioUrl: album.audioUrl || '',
      status: album.status,
    });
  };

  const openEditTrack = (track: MusicTrackItem) => {
    setMusicModal({
      mode: 'edit',
      kind: 'track',
      id: track.id,
      nameOrTitle: track.title,
      secondary: track.subtitle,
      year: '',
      trackType: track.type,
      imageUrl: track.imageUrl,
      externalUrl: track.externalUrl,
      audioUrl: track.audioUrl || '',
      status: track.status,
    });
  };

  const handleMusicSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!musicModal || !musicModal.nameOrTitle.trim()) return;
    setSaving(true);
    try {
      if (musicModal.kind === 'artist') {
        if (musicModal.mode === 'create') {
          await createMusicArtist({
            name: musicModal.nameOrTitle,
            shortName: musicModal.secondary || musicModal.nameOrTitle,
            imageUrl: musicModal.imageUrl,
            status: musicModal.status,
          });
          showNotice('Artist saved to Firestore.');
        } else if (musicModal.id) {
          await updateMusicArtist(musicModal.id, {
            name: musicModal.nameOrTitle,
            shortName: musicModal.secondary || musicModal.nameOrTitle,
            imageUrl: musicModal.imageUrl,
            status: musicModal.status,
          });
          showNotice('Artist updated in Firestore.');
        }
      } else if (musicModal.kind === 'album') {
        if (musicModal.mode === 'create') {
          await createMusicAlbum({
            title: musicModal.nameOrTitle,
            artist: musicModal.secondary || 'Archive Artist',
            year: musicModal.year || String(new Date().getFullYear()),
            imageUrl: musicModal.imageUrl,
            audioUrl: musicModal.audioUrl,
            status: musicModal.status,
          });
          showNotice('Album saved to Firestore.');
        } else if (musicModal.id) {
          await updateMusicAlbum(musicModal.id, {
            title: musicModal.nameOrTitle,
            artist: musicModal.secondary || 'Archive Artist',
            year: musicModal.year || String(new Date().getFullYear()),
            imageUrl: musicModal.imageUrl,
            audioUrl: musicModal.audioUrl,
            status: musicModal.status,
          });
          showNotice('Album updated in Firestore.');
        }
      } else if (musicModal.kind === 'track') {
        if (musicModal.mode === 'create') {
          await createMusicTrack({
            title: musicModal.nameOrTitle,
            subtitle: musicModal.secondary || 'External link',
            type: musicModal.trackType,
            externalUrl: musicModal.externalUrl,
            audioUrl: musicModal.audioUrl,
            imageUrl: musicModal.imageUrl,
            status: musicModal.status,
          });
          showNotice('Song / playlist saved to Firestore.');
        } else if (musicModal.id) {
          await updateMusicTrack(musicModal.id, {
            title: musicModal.nameOrTitle,
            subtitle: musicModal.secondary || 'External link',
            type: musicModal.trackType,
            externalUrl: musicModal.externalUrl,
            audioUrl: musicModal.audioUrl,
            imageUrl: musicModal.imageUrl,
            status: musicModal.status,
          });
          showNotice('Song / playlist updated in Firestore.');
        }
      }
      setMusicModal(null);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to save music item.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMusicStatus = async (
    kind: MusicKind,
    id: string,
    currentStatus: EntryStatus
  ) => {
    const nextStatus: EntryStatus = currentStatus === 'published' ? 'draft' : 'published';
    try {
      if (kind === 'artist') await updateMusicArtist(id, { status: nextStatus });
      if (kind === 'album') await updateMusicAlbum(id, { status: nextStatus });
      if (kind === 'track') await updateMusicTrack(id, { status: nextStatus });
      showNotice(nextStatus === 'published' ? 'Published to visitors.' : 'Hidden as draft.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to update status.');
    }
  };

  const handleCreateArchive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createAdminEntry({
      type: newType,
      title: newTitle,
      category: newCategory,
      description: newDesc,
      mediaUrl: newMediaUrl,
    });
    setNewTitle('');
    setNewDesc('');
    setNewMediaUrl('');
    setCreateArchiveOpen(false);
    showNotice('Saved entry to archive.');
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      if (deleteTarget.scope === 'archive') {
        deleteEntry(deleteTarget.kind as ArchiveKind, deleteTarget.id);
      } else if (deleteTarget.scope === 'member-photo') {
        await deletePersonalPhoto(deleteTarget.photo);
      } else if (deleteTarget.scope === 'member-post') {
        await deletePersonalPost(deleteTarget.id);
      } else {
        if (deleteTarget.kind === 'artist') await deleteMusicArtist(deleteTarget.id);
        if (deleteTarget.kind === 'album') await deleteMusicAlbum(deleteTarget.id);
        if (deleteTarget.kind === 'track') await deleteMusicTrack(deleteTarget.id);
      }
      setDeleteTarget(null);
      showNotice('Entry removed permanently.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete entry.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPolicy(true);
    try {
      await saveSitePolicy(policyDraft);
      showNotice('Site Governance Policy updated in Firestore.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to save policy.');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleToggleUserBan = async (targetUid: string, currentBanned: boolean) => {
    if (targetUid === ownerUid) return;
    setBanBusyUid(targetUid);
    try {
      await setUserBannedStatus(targetUid, !currentBanned);
      showNotice(!currentBanned ? 'User account suspended.' : 'User account reinstated.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to update user status.');
    } finally {
      setBanBusyUid(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col max-w-2xl md:max-w-3xl mx-auto relative">
      {/* Authenticated Owner iOS Glass Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <div className="flex items-center gap-1.5 min-w-0">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back to Profile" />
          <h1 className="text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
            Owner Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('owner-login')}
          className="inline-flex items-center gap-1 px-3 min-h-[34px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-sm cursor-pointer whitespace-nowrap ios-pressable shrink-0"
        >
          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
            verified_user
          </span>
          <span>OWNER UID</span>
        </button>
      </header>

      <main className="flex-1 px-4 pt-4 pb-16 flex flex-col gap-5">
        {/* Firebase Backend Status Strip */}
        <div className="rounded-[18px] ios-glass-card px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="material-symbols-outlined text-[16px] text-light-on-surface dark:text-dark-on-surface shrink-0"
              aria-hidden="true"
            >
              cloud_done
            </span>
            <span className="text-label-sm archive-secondary text-light-on-surface dark:text-dark-on-surface truncate">
              Firestore Rules · {ownerEmail} ({ownerUid?.slice(0, 8)}…)
            </span>
          </div>
          <button
            type="button"
            onClick={() => signOutOwner()}
            className="text-label-sm archive-secondary underline shrink-0 cursor-pointer"
          >
            Sign out
          </button>
        </div>

        {/* Status Banner */}
        <AnimatePresence>
          {statusBanner && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={fade}
              className="rounded-[14px] px-4 py-2.5 text-label-md flex items-center justify-between bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
            >
              <span>{statusBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Action Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface">
            Owner Control Center
          </span>
          {(activeTab === 'music' || activeTab === 'content') && (
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'music') {
                  const defaultKind: MusicKind =
                    musicFilter === 'all' ? 'track' : musicFilter;
                  setMusicModal(EMPTY_MUSIC_MODAL(defaultKind));
                } else {
                  setCreateArchiveOpen(true);
                }
              }}
              className="inline-flex items-center gap-1 px-4 min-h-[38px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer whitespace-nowrap ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>{activeTab === 'music' ? 'Add Music' : 'Create'}</span>
            </button>
          )}
        </div>

        {/* Section Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('music')}
            className={`shrink-0 px-4 min-h-[36px] rounded-full text-label-md cursor-pointer whitespace-nowrap ios-pressable ${
              activeTab === 'music'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                : 'ios-glass-pill text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            Music ({totalMusicCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`shrink-0 px-4 min-h-[36px] rounded-full text-label-md cursor-pointer whitespace-nowrap ios-pressable ${
              activeTab === 'users'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                : 'ios-glass-pill text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            Users ({allUsersForAdmin.filter((u) => u.uid !== ownerUid).length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('governance')}
            className={`shrink-0 px-4 min-h-[36px] rounded-full text-label-md cursor-pointer whitespace-nowrap ios-pressable ${
              activeTab === 'governance'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                : 'ios-glass-pill text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            Governance
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('content')}
            className={`shrink-0 px-4 min-h-[36px] rounded-full text-label-md cursor-pointer whitespace-nowrap ios-pressable ${
              activeTab === 'content'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                : 'ios-glass-pill text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            Entries ({archiveEntries.length + userPhotos.length + userPosts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('comments')}
            className={`shrink-0 px-4 min-h-[36px] rounded-full text-label-md cursor-pointer whitespace-nowrap ios-pressable ${
              activeTab === 'comments'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs'
                : 'ios-glass-pill text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            Comments ({comments.length})
          </button>
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="shrink-0 px-4 min-h-[36px] rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer whitespace-nowrap ios-pressable"
          >
            Appearance
          </button>
        </div>

        {/* USERS MANAGEMENT TAB */}
        {activeTab === 'users' && (
          <div className="flex flex-col gap-3">
            <div className="rounded-[18px] ios-glass-pill px-4 py-3 flex items-center justify-between gap-2 text-label-sm archive-secondary">
              <span>Exclusive Owner: {ownerEmail}</span>
              <span>Role Changes: Locked</span>
            </div>

            {allUsersForAdmin.filter((u) => u.uid !== ownerUid).length === 0 ? (
              <div className="rounded-[22px] ios-glass-card p-6 text-center text-body-md archive-secondary">
                No registered Google member accounts yet.
              </div>
            ) : (
              allUsersForAdmin
                .filter((u) => u.uid !== ownerUid)
                .map((u) => (
                  <article
                    key={u.uid}
                    className="rounded-[20px] ios-glass-card p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full overflow-hidden border border-white/35 shrink-0">
                          <ArchiveImage
                            src={u.avatarUrl || IMAGES.profilePortrait}
                            alt={u.displayName}
                          />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                              {u.displayName}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                                u.banned
                                  ? 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {u.banned ? 'BANNED' : 'ACTIVE'}
                            </span>
                          </div>
                          <span className="text-label-sm archive-secondary truncate">
                            {u.username} {u.email ? `· ${u.email}` : ''}
                          </span>
                          <span className="text-[11px] archive-secondary opacity-75">
                            ROLE: {u.role.toUpperCase()} · {u.profileVisibility.toUpperCase()} ·
                            Uploads: {u.uploadCount}/{sitePolicy.maxFilesPerUser}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={banBusyUid === u.uid}
                        onClick={() => handleToggleUserBan(u.uid, u.banned)}
                        className={`px-3.5 min-h-[34px] rounded-full text-label-md shrink-0 cursor-pointer disabled:opacity-60 ios-pressable ${
                          u.banned
                            ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                            : 'bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container'
                        }`}
                      >
                        {banBusyUid === u.uid
                          ? '...'
                          : u.banned
                          ? 'Unban Account'
                          : 'Ban Account'}
                      </button>
                    </div>
                  </article>
                ))
            )}
          </div>
        )}

        {/* GOVERNANCE POLICY TAB */}
        {activeTab === 'governance' && (
          <form onSubmit={handleSavePolicy} className="flex flex-col gap-4">
            <div className="rounded-[22px] ios-glass-card p-5 flex flex-col gap-4">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-title-md">User Permissions &amp; Upload Limits</h2>
                <p className="text-body-md archive-secondary">
                  Control what regular Google users can customize or upload across their personal spaces.
                </p>
              </div>

              {(
                [
                  {
                    key: 'allowUserRegistrations',
                    label: 'Allow new Google member sign-ups',
                  },
                  {
                    key: 'allowUserAvatarUpload',
                    label: 'Allow members to upload personal avatars',
                  },
                  {
                    key: 'allowUserTextColor',
                    label: 'Allow members to customize personal text colors',
                  },
                  {
                    key: 'allowUserFontChoice',
                    label: 'Allow members to choose personal fonts & size',
                  },
                  {
                    key: 'allowUserProfileTheme',
                    label: 'Allow members to customize profile card theme',
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 py-1 cursor-pointer"
                >
                  <span className="text-body-md">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={policyDraft[item.key]}
                    onChange={(e) =>
                      setPolicyDraft((prev) => ({ ...prev, [item.key]: e.target.checked }))
                    }
                    className="w-4 h-4 accent-light-primary dark:accent-dark-primary shrink-0"
                  />
                </label>
              ))}

              <label className="flex flex-col gap-1.5 pt-2 border-t border-white/20 dark:border-white/10">
                <div className="flex justify-between">
                  <span className="text-label-md">Max upload file size (MB)</span>
                  <span className="text-label-sm archive-secondary tabular-nums">
                    {policyDraft.maxUploadSizeMb} MB
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={15}
                  value={policyDraft.maxUploadSizeMb}
                  onChange={(e) =>
                    setPolicyDraft((prev) => ({
                      ...prev,
                      maxUploadSizeMb: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <div className="flex justify-between">
                  <span className="text-label-md">Max files per user</span>
                  <span className="text-label-sm archive-secondary tabular-nums">
                    {policyDraft.maxFilesPerUser} files
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={policyDraft.maxFilesPerUser}
                  onChange={(e) =>
                    setPolicyDraft((prev) => ({
                      ...prev,
                      maxFilesPerUser: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
                />
              </label>

              <button
                type="submit"
                disabled={savingPolicy}
                className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-60 ios-pressable mt-1"
              >
                {savingPolicy ? 'Saving Policy...' : 'Save Governance Policy'}
              </button>
            </div>
          </form>
        )}

        {/* MUSIC MANAGEMENT TAB (Firestore, Owner UID Protected) */}
        {activeTab === 'music' && (
          <div className="flex flex-col gap-4">
            {/* Sub-filter & Quick Create Row */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'artist', label: `Artists (${artists.length})` },
                    { id: 'album', label: `Albums (${albums.length})` },
                    { id: 'track', label: `Songs & Playlists (${tracks.length})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMusicFilter(item.id)}
                    className={`px-3 min-h-[32px] rounded-full text-label-sm cursor-pointer whitespace-nowrap ios-pressable ${
                      musicFilter === item.id
                        ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                        : 'ios-glass-pill archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Artists List */}
            {(musicFilter === 'all' || musicFilter === 'artist') && (
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-outline uppercase">
                    Favorite Artists
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMusicModal(EMPTY_MUSIC_MODAL('artist'))}
                    className="text-label-sm text-light-on-surface dark:text-dark-on-surface underline cursor-pointer"
                  >
                    + New Artist
                  </button>
                </div>
                {artists.map((artist) => (
                  <article
                    key={artist.id}
                    className="rounded-[20px] ios-glass-card p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 border border-white/35">
                        <ArchiveImage src={artist.imageUrl} alt={artist.name} />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col">
                        <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                          ARTIST · {artist.status.toUpperCase()}
                        </span>
                        <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {artist.name}
                        </h3>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/20 dark:border-white/10 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEditArtist(artist)}
                        className="px-3.5 min-h-[34px] rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMusicStatus('artist', artist.id, artist.status)}
                        className={`px-3.5 min-h-[34px] rounded-full text-label-md cursor-pointer ios-pressable ${
                          artist.status === 'published'
                            ? 'ios-glass-pill'
                            : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        }`}
                      >
                        {artist.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            scope: 'music',
                            kind: 'artist',
                            id: artist.id,
                            title: artist.name,
                          })
                        }
                        className="px-3.5 min-h-[34px] rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-label-md cursor-pointer ios-pressable"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}

            {/* Albums List */}
            {(musicFilter === 'all' || musicFilter === 'album') && (
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-outline uppercase">
                    Albums
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMusicModal(EMPTY_MUSIC_MODAL('album'))}
                    className="text-label-sm text-light-on-surface dark:text-dark-on-surface underline cursor-pointer"
                  >
                    + New Album
                  </button>
                </div>
                {albums.map((album) => (
                  <article
                    key={album.id}
                    className="rounded-[20px] ios-glass-card p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <ArchiveImage
                        src={album.imageUrl}
                        alt={album.title}
                        className="w-12 h-12 rounded-[10px] object-cover shrink-0 border border-white/30"
                      />
                      <div className="flex-1 min-w-0 flex flex-col">
                        <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                          ALBUM · {album.status.toUpperCase()} · {album.year}
                        </span>
                        <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {album.title}
                        </h3>
                        <span className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {album.artist}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/20 dark:border-white/10 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEditAlbum(album)}
                        className="px-3.5 min-h-[34px] rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMusicStatus('album', album.id, album.status)}
                        className={`px-3.5 min-h-[34px] rounded-full text-label-md cursor-pointer ios-pressable ${
                          album.status === 'published'
                            ? 'ios-glass-pill'
                            : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        }`}
                      >
                        {album.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            scope: 'music',
                            kind: 'album',
                            id: album.id,
                            title: album.title,
                          })
                        }
                        className="px-3.5 min-h-[34px] rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-label-md cursor-pointer ios-pressable"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}

            {/* Songs & Playlists List */}
            {(musicFilter === 'all' || musicFilter === 'track') && (
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-outline uppercase">
                    Songs &amp; Playlists
                  </h2>
                  <button
                    type="button"
                    onClick={() => setMusicModal(EMPTY_MUSIC_MODAL('track'))}
                    className="text-label-sm text-light-on-surface dark:text-dark-on-surface underline cursor-pointer"
                  >
                    + New Song / Playlist
                  </button>
                </div>
                {tracks.map((tr) => (
                  <article
                    key={tr.id}
                    className="rounded-[20px] ios-glass-card p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col min-w-0">
                        <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                          {tr.type.toUpperCase()} · {tr.status.toUpperCase()}
                        </span>
                        <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                          {tr.title}
                        </h3>
                        <span className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {tr.subtitle}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/20 dark:border-white/10 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEditTrack(tr)}
                        className="px-3.5 min-h-[34px] rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleMusicStatus('track', tr.id, tr.status)}
                        className={`px-3.5 min-h-[34px] rounded-full text-label-md cursor-pointer ios-pressable ${
                          tr.status === 'published'
                            ? 'ios-glass-pill'
                            : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                        }`}
                      >
                        {tr.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            scope: 'music',
                            kind: 'track',
                            id: tr.id,
                            title: tr.title,
                          })
                        }
                        className="px-3.5 min-h-[34px] rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-label-md cursor-pointer ios-pressable"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </div>
        )}

        {/* ARCHIVE ENTRIES & MEMBER CONTENT MODERATION TAB */}
        {activeTab === 'content' && (
          <div className="flex flex-col gap-5">
            {(userPhotos.length > 0 || userPosts.length > 0) && (
              <section className="flex flex-col gap-2.5">
                <h2 className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-outline uppercase">
                  Community Member Moderation ({userPhotos.length + userPosts.length})
                </h2>

                {userPhotos.map((up) => (
                  <article
                    key={`mp-${up.id}`}
                    className="rounded-[20px] ios-glass-card p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ArchiveImage
                        src={up.imageUrl}
                        alt={up.title}
                        className="w-12 h-12 rounded-[10px] object-cover shrink-0 border border-white/30"
                      />
                      <div className="flex flex-col min-w-0">
                        <span className="text-label-sm archive-secondary">
                          MEMBER PHOTO · {up.visibility.toUpperCase()} · {up.authorUsername}
                        </span>
                        <h3 className="text-title-md truncate">{up.title}</h3>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          scope: 'member-photo',
                          id: up.id,
                          title: up.title,
                          photo: up,
                        })
                      }
                      className="px-3.5 min-h-[34px] rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-label-md shrink-0 cursor-pointer ios-pressable"
                    >
                      Delete
                    </button>
                  </article>
                ))}

                {userPosts.map((post) => (
                  <article
                    key={`mw-${post.id}`}
                    dir={post.dir}
                    className="rounded-[20px] ios-glass-card p-4 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-label-sm archive-secondary">
                        MEMBER POST · {post.visibility.toUpperCase()} · {post.authorUsername}
                      </span>
                      <span className="text-label-sm archive-secondary tabular-nums">
                        {new Date(post.createdAtMs || Date.now()).toISOString().slice(0, 10).replace(/-/g, '.')}
                      </span>
                    </div>
                    <h3 className="text-title-md">{post.title}</h3>
                    <p className="text-body-md archive-secondary line-clamp-2">{post.body}</p>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            scope: 'member-post',
                            id: post.id,
                            title: post.title,
                            post,
                          })
                        }
                        className="px-3.5 min-h-[34px] rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-label-md cursor-pointer ios-pressable"
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}

            <section className="flex flex-col gap-3">
              <h2 className="text-label-md archive-secondary text-light-on-surface-variant dark:text-dark-outline uppercase">
                Archive Entries ({archiveEntries.length})
              </h2>
              {archiveEntries.map((entry) => (
                <article
                  key={`${entry.kind}-${entry.id}`}
                  className="rounded-[20px] ios-glass-card p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                      {entry.label}
                    </span>
                    <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline tabular-nums">
                      {entry.date}
                    </span>
                  </div>
                  <h2 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {entry.title}
                  </h2>
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/20 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        toggleEntryStatus(entry.kind, entry.id);
                        showNotice(
                          entry.status === 'published' ? 'Moved entry to draft.' : 'Entry published.'
                        );
                      }}
                      className={`px-3.5 min-h-[34px] rounded-full text-label-md cursor-pointer ios-pressable ${
                        entry.status === 'published'
                          ? 'ios-glass-pill text-light-on-surface dark:text-dark-on-surface'
                          : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      }`}
                    >
                      {entry.status === 'published' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          scope: 'archive',
                          kind: entry.kind,
                          id: entry.id,
                          title: entry.title,
                        })
                      }
                      className="px-3.5 min-h-[34px] rounded-full bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container text-label-md cursor-pointer ios-pressable"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </section>
          </div>
        )}

        {/* COMMENTS MODERATION TAB */}
        {activeTab === 'comments' && (
          <div className="flex flex-col gap-3">
            {comments.map((comment) => (
              <article
                key={comment.id}
                className="rounded-[20px] ios-glass-card p-4 flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                      {comment.author}
                    </span>
                    <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline truncate">
                      · {comment.targetTitle}
                    </span>
                  </div>
                  <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline uppercase shrink-0">
                    {comment.status}
                  </span>
                </div>
                <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {comment.text}
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      updateCommentStatus(comment.id, 'hidden');
                      showNotice('Comment hidden.');
                    }}
                    className="px-3.5 min-h-[34px] rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface cursor-pointer ios-pressable"
                  >
                    Hide
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateCommentStatus(comment.id, 'approved');
                      showNotice('Comment approved.');
                    }}
                    className="px-4 min-h-[34px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer ios-pressable"
                  >
                    Approve
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Music Create / Edit Modal */}
      <AnimatePresence>
        {musicModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Manage Music Item"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setMusicModal(null)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal p-5 w-full max-w-md max-h-[90vh] overflow-y-auto text-light-on-surface dark:text-dark-on-surface"
            >
              <header className="flex items-center justify-between mb-4">
                <h2 className="text-title-lg">
                  {musicModal.mode === 'create' ? 'Add Music Entry' : 'Edit Music Entry'}
                </h2>
                <IosNavIconButton onClick={() => setMusicModal(null)} ariaLabel="Close">
                  <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                    close
                  </span>
                </IosNavIconButton>
              </header>

              <form onSubmit={handleMusicSubmit} className="flex flex-col gap-3">
                {musicModal.mode === 'create' && (
                  <select
                    value={musicModal.kind}
                    onChange={(e) => setMusicModal(EMPTY_MUSIC_MODAL(e.target.value as MusicKind))}
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                  >
                    <option value="artist">Favorite Artist</option>
                    <option value="album">Album</option>
                    <option value="track">Song / Playlist</option>
                  </select>
                )}

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm archive-secondary">
                    {musicModal.kind === 'artist' ? 'Artist Name' : 'Title'}
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={musicModal.kind === 'artist' ? 120 : 160}
                    value={musicModal.nameOrTitle}
                    onChange={(e) => setMusicModal({ ...musicModal, nameOrTitle: e.target.value })}
                    placeholder={musicModal.kind === 'artist' ? 'e.g. Ryuichi Sakamoto' : 'Title...'}
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm archive-secondary">
                    {musicModal.kind === 'artist'
                      ? 'Short Display Label'
                      : musicModal.kind === 'album'
                      ? 'Artist Name'
                      : 'Subtitle / Artist & Metadata'}
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={musicModal.kind === 'artist' ? 60 : 180}
                    value={musicModal.secondary}
                    onChange={(e) => setMusicModal({ ...musicModal, secondary: e.target.value })}
                    placeholder={
                      musicModal.kind === 'artist'
                        ? 'e.g. R. Sakamoto'
                        : musicModal.kind === 'album'
                        ? 'e.g. Nils Frahm'
                        : 'e.g. Haruka Nakamura · External link'
                    }
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                  />
                </label>

                {musicModal.kind === 'album' && (
                  <label className="flex flex-col gap-1">
                    <span className="text-label-sm archive-secondary">Release Year</span>
                    <input
                      type="text"
                      required
                      maxLength={16}
                      value={musicModal.year}
                      onChange={(e) => setMusicModal({ ...musicModal, year: e.target.value })}
                      className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                    />
                  </label>
                )}

                {musicModal.kind === 'track' && (
                  <>
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm archive-secondary">Entry Type</span>
                      <select
                        value={musicModal.trackType}
                        onChange={(e) =>
                          setMusicModal({
                            ...musicModal,
                            trackType: e.target.value as 'track' | 'playlist',
                          })
                        }
                        className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                      >
                        <option value="track">Song / Track</option>
                        <option value="playlist">Playlist</option>
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-label-sm archive-secondary">
                        External Link URL (Spotify / Bandcamp)
                      </span>
                      <input
                        type="url"
                        maxLength={1000}
                        value={musicModal.externalUrl}
                        onChange={(e) =>
                          setMusicModal({ ...musicModal, externalUrl: e.target.value })
                        }
                        placeholder="https://..."
                        className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                      />
                    </label>
                  </>
                )}

                {(musicModal.kind === 'album' || musicModal.kind === 'track') && (
                  <label className="flex flex-col gap-1">
                    <span className="text-label-sm archive-secondary">
                      Direct Audio Stream URL (optional)
                    </span>
                    <input
                      type="url"
                      maxLength={1000}
                      value={musicModal.audioUrl}
                      onChange={(e) => setMusicModal({ ...musicModal, audioUrl: e.target.value })}
                      placeholder="https://.../audio.mp3"
                      className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                    />
                  </label>
                )}

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm archive-secondary">Artwork / Portrait URL</span>
                  <input
                    type="url"
                    maxLength={1000}
                    value={musicModal.imageUrl}
                    onChange={(e) => setMusicModal({ ...musicModal, imageUrl: e.target.value })}
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm archive-secondary">Visibility</span>
                  <select
                    value={musicModal.status}
                    onChange={(e) =>
                      setMusicModal({ ...musicModal, status: e.target.value as EntryStatus })
                    }
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                  >
                    <option value="published">Published (Visible to all visitors)</option>
                    <option value="draft">Draft (Owner only)</option>
                  </select>
                </label>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-60 mt-1 ios-pressable"
                >
                  {saving ? 'Saving to Firestore...' : 'Save to Firestore'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Archive Create Modal */}
      <AnimatePresence>
        {createArchiveOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Create Entry"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setCreateArchiveOpen(false)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[26px] ios-glass-modal p-5 w-full max-w-md text-light-on-surface dark:text-dark-on-surface"
            >
              <header className="flex items-center justify-between mb-4">
                <h2 className="text-title-lg">Create Archive Entry</h2>
                <IosNavIconButton onClick={() => setCreateArchiveOpen(false)} ariaLabel="Close">
                  <span className="material-symbols-outlined text-[20px] opacity-80" aria-hidden="true">
                    close
                  </span>
                </IosNavIconButton>
              </header>
              <form onSubmit={handleCreateArchive} className="flex flex-col gap-3">
                <select
                  value={newType}
                  onChange={(e) => {
                    const val = e.target.value as ArchiveKind;
                    setNewType(val);
                    if (val === 'photo') setNewCategory('stillness');
                    if (val === 'writing') setNewCategory('note');
                    if (val === 'interest') setNewCategory('books');
                  }}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                >
                  <option value="photo">Photo</option>
                  <option value="writing">Writing</option>
                  <option value="interest">Interest</option>
                </select>

                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Title..."
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                />

                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder={newType === 'writing' ? 'Body paragraphs...' : 'Description...'}
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                />

                {(newType === 'photo' || newType === 'interest') && (
                  <input
                    type="url"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="Image URL (optional)"
                    className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md"
                  />
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer ios-pressable"
                >
                  Save Entry
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Alert */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-label="Delete entry confirmation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
            onClick={() => setDeleteTarget(null)}
            className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 8 }}
              transition={spring}
              onClick={(e) => e.stopPropagation()}
              className="rounded-[24px] ios-glass-modal p-5 max-w-sm w-[90vw] text-light-on-surface dark:text-dark-on-surface"
            >
              <h2 className="text-title-lg mb-2">Delete entry?</h2>
              <p className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant mb-5">
                “{deleteTarget.title}” will be permanently removed from Firestore.
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="px-4 py-2 rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={confirmDelete}
                  className="px-4 py-2 rounded-full bg-light-error dark:bg-dark-error text-light-on-error dark:text-dark-on-error text-label-md cursor-pointer disabled:opacity-60 ios-pressable"
                >
                  {saving ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
