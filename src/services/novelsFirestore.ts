import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  ChapterLineSpacing,
  ChapterTextAlign,
  EntryStatus,
  Novel,
  NovelChapter,
} from '../types';
import { deleteStorageAsset } from './appearanceFirestore';

function clampStr(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function requireCurrentUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    handleFirestoreError(
      new Error('Missing or insufficient permissions: owner authentication required.'),
      OperationType.WRITE,
      null
    );
  }
  return uid;
}

export function countWords(text: string): number {
  const cleaned = (text || '')
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/^\*{3,}$/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function subscribeNovels(
  ownerUid: string | null,
  onUpdate: (novels: Novel[]) => void
): () => void {
  const novelsQ = ownerUid
    ? query(collection(db, 'novels'), where('ownerUid', '==', ownerUid))
    : query(collection(db, 'novels'), where('status', '==', 'published'));

  return onSnapshot(
    novelsQ,
    (snap) => {
      const list: Novel[] = snap.docs.map((d) => {
        const data = d.data() || {};
        return {
          id: d.id,
          title: String(data.title || 'Untitled Novel'),
          description: String(data.description || ''),
          coverUrl: String(data.coverUrl || ''),
          coverStoragePath: String(data.coverStoragePath || ''),
          languageDir: data.languageDir === 'rtl' ? 'rtl' : 'ltr',
          status: (data.status === 'draft' ? 'draft' : 'published') as EntryStatus,
          totalWordCount: Number(data.totalWordCount || 0),
          chapterCount: Number(data.chapterCount || 0),
          lastEditedChapterId: String(data.lastEditedChapterId || ''),
          lastEditedPosition: Number(data.lastEditedPosition || 0),
          ownerUid: String(data.ownerUid || ''),
        };
      });
      onUpdate(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'novels')
  );
}

export function subscribeNovelChapters(
  novelId: string,
  ownerUid: string | null,
  onUpdate: (chapters: NovelChapter[]) => void
): () => void {
  const chaptersCol = collection(db, 'novels', novelId, 'chapters');
  const chaptersQ = ownerUid
    ? query(chaptersCol, where('ownerUid', '==', ownerUid))
    : query(
        chaptersCol,
        where('status', '==', 'published'),
        where('novelStatus', '==', 'published')
      );

  return onSnapshot(
    chaptersQ,
    (snap) => {
      const list: NovelChapter[] = snap.docs
        .map((d) => {
          const data = d.data() || {};
          const align: ChapterTextAlign =
            data.textAlign === 'center' || data.textAlign === 'justify' ? data.textAlign : 'start';
          const spacing: ChapterLineSpacing =
            data.lineSpacing === 'compact' || data.lineSpacing === 'airy'
              ? data.lineSpacing
              : 'comfortable';
          return {
            id: d.id,
            novelId: String(data.novelId || novelId),
            title: String(data.title || 'Untitled Chapter'),
            orderIndex: Number(data.orderIndex ?? 0),
            content: String(data.content || ''),
            textAlign: align,
            lineSpacing: spacing,
            wordCount: Number(data.wordCount ?? 0),
            cursorOffset: Number(data.cursorOffset ?? 0),
            novelStatus: (data.novelStatus === 'draft' ? 'draft' : 'published') as EntryStatus,
            status: (data.status === 'draft' ? 'draft' : 'published') as EntryStatus,
            ownerUid: String(data.ownerUid || ''),
          };
        })
        .sort((a, b) => a.orderIndex - b.orderIndex);
      onUpdate(list);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, `novels/${novelId}/chapters`)
  );
}

export async function createNovelInFirestore(input: {
  title: string;
  description: string;
  coverUrl: string;
  coverStoragePath: string;
  languageDir: 'ltr' | 'rtl';
  status: EntryStatus;
}): Promise<string> {
  const uid = requireCurrentUid();
  const novelId = makeDocId('novel');
  const chapterId = makeDocId('chapter');
  const firstChapterTitle = input.languageDir === 'rtl' ? 'الفصل الأول' : 'Chapter One';

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'novels', novelId), {
      title: clampStr(input.title, 180) || 'Untitled Novel',
      description: clampStr(input.description, 2000),
      coverUrl: clampStr(input.coverUrl, 500000),
      coverStoragePath: clampStr(input.coverStoragePath, 300),
      languageDir: input.languageDir,
      status: input.status,
      totalWordCount: 0,
      chapterCount: 1,
      lastEditedChapterId: chapterId,
      lastEditedPosition: 0,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'novels', novelId, 'chapters', chapterId), {
      novelId,
      title: firstChapterTitle,
      orderIndex: 0,
      content: '',
      textAlign: 'start',
      lineSpacing: 'comfortable',
      wordCount: 0,
      cursorOffset: 0,
      novelStatus: input.status,
      status: input.status,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return novelId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `novels/${novelId}`);
  }
}

export async function materializeSampleNovelInFirestore(
  sampleNovel: Novel,
  sampleChapters: NovelChapter[]
): Promise<string> {
  const uid = requireCurrentUid();
  const novelId = makeDocId('novel');
  try {
    const batch = writeBatch(db);
    let lastEditedChapterId = '';
    const chapterIds: string[] = [];

    sampleChapters.forEach((ch, idx) => {
      const chId = makeDocId(`ch${idx + 1}`);
      chapterIds.push(chId);
      if (ch.id === sampleNovel.lastEditedChapterId) {
        lastEditedChapterId = chId;
      }
      batch.set(doc(db, 'novels', novelId, 'chapters', chId), {
        novelId,
        title: clampStr(ch.title, 180) || 'Chapter',
        orderIndex: idx,
        content: (ch.content || '').slice(0, 250000),
        textAlign: ch.textAlign || 'start',
        lineSpacing: ch.lineSpacing || 'comfortable',
        wordCount: countWords(ch.content || ''),
        cursorOffset: ch.cursorOffset || 0,
        novelStatus: sampleNovel.status,
        status: ch.status || 'published',
        ownerUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    const totalWordCount = sampleChapters.reduce(
      (sum, ch) => sum + countWords(ch.content || ''),
      0
    );

    batch.set(doc(db, 'novels', novelId), {
      title: clampStr(sampleNovel.title, 180) || 'Untitled Novel',
      description: clampStr(sampleNovel.description, 2000),
      coverUrl: clampStr(sampleNovel.coverUrl, 500000),
      coverStoragePath: '',
      languageDir: sampleNovel.languageDir,
      status: sampleNovel.status,
      totalWordCount,
      chapterCount: sampleChapters.length,
      lastEditedChapterId: lastEditedChapterId || chapterIds[0] || '',
      lastEditedPosition: 0,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return novelId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `novels/${novelId}`);
  }
}

export async function updateNovelInFirestore(
  novelId: string,
  updates: Partial<{
    title: string;
    description: string;
    coverUrl: string;
    coverStoragePath: string;
    languageDir: 'ltr' | 'rtl';
    status: EntryStatus;
    lastEditedChapterId: string;
    lastEditedPosition: number;
  }>
): Promise<void> {
  const uid = requireCurrentUid();
  const path = `novels/${novelId}`;
  try {
    const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) payload.title = clampStr(updates.title, 180) || 'Untitled Novel';
    if (updates.description !== undefined) payload.description = clampStr(updates.description, 2000);
    if (updates.coverUrl !== undefined) payload.coverUrl = clampStr(updates.coverUrl, 500000);
    if (updates.coverStoragePath !== undefined)
      payload.coverStoragePath = clampStr(updates.coverStoragePath, 300);
    if (updates.languageDir !== undefined) payload.languageDir = updates.languageDir;
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.lastEditedChapterId !== undefined)
      payload.lastEditedChapterId = clampStr(updates.lastEditedChapterId, 128);
    if (updates.lastEditedPosition !== undefined)
      payload.lastEditedPosition = Math.max(0, Math.floor(updates.lastEditedPosition));

    if (updates.status !== undefined) {
      const batch = writeBatch(db);
      batch.update(doc(db, 'novels', novelId), payload);
      const chSnap = await getDocs(
        query(collection(db, 'novels', novelId, 'chapters'), where('ownerUid', '==', uid))
      );
      chSnap.docs.forEach((chDoc) => {
        batch.update(chDoc.ref, {
          novelStatus: updates.status,
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } else {
      await updateDoc(doc(db, 'novels', novelId), payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteNovelInFirestore(novel: Novel): Promise<void> {
  const uid = requireCurrentUid();
  const path = `novels/${novel.id}`;
  try {
    const chSnap = await getDocs(
      query(collection(db, 'novels', novel.id, 'chapters'), where('ownerUid', '==', uid))
    );
    const batch = writeBatch(db);
    chSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'novels', novel.id));
    await batch.commit();

    if (novel.coverStoragePath) {
      try {
        await deleteStorageAsset(novel.coverStoragePath);
      } catch {
        // ignore cleanup error
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createChapterInFirestore(input: {
  novel: Novel;
  title: string;
  orderIndex: number;
  status?: EntryStatus;
}): Promise<string> {
  const uid = requireCurrentUid();
  const chapterId = makeDocId('chapter');
  const path = `novels/${input.novel.id}/chapters/${chapterId}`;
  const chapterStatus = input.status || input.novel.status;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'novels', input.novel.id, 'chapters', chapterId), {
      novelId: input.novel.id,
      title: clampStr(input.title, 180) || 'Untitled Chapter',
      orderIndex: Math.max(0, Math.min(10000, Math.floor(input.orderIndex))),
      content: '',
      textAlign: 'start',
      lineSpacing: 'comfortable',
      wordCount: 0,
      cursorOffset: 0,
      novelStatus: input.novel.status,
      status: chapterStatus,
      ownerUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'novels', input.novel.id), {
      chapterCount: Math.max(1, input.orderIndex + 1),
      lastEditedChapterId: chapterId,
      lastEditedPosition: 0,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return chapterId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveChapterInFirestore(input: {
  novelId: string;
  chapterId: string;
  title: string;
  content: string;
  textAlign: ChapterTextAlign;
  lineSpacing: ChapterLineSpacing;
  cursorOffset: number;
  status: EntryStatus;
  allChapters: NovelChapter[];
}): Promise<void> {
  requireCurrentUid();
  const path = `novels/${input.novelId}/chapters/${input.chapterId}`;
  const clampedContent = (input.content || '').slice(0, 250000);
  const words = countWords(clampedContent);
  const safeCursor = Math.max(0, Math.min(clampedContent.length, Math.floor(input.cursorOffset || 0)));

  const totalWordCount = input.allChapters.reduce(
    (acc, ch) => acc + (ch.id === input.chapterId ? words : ch.wordCount),
    0
  );

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'novels', input.novelId, 'chapters', input.chapterId), {
      title: clampStr(input.title, 180) || 'Untitled Chapter',
      content: clampedContent,
      textAlign: input.textAlign,
      lineSpacing: input.lineSpacing,
      wordCount: words,
      cursorOffset: safeCursor,
      status: input.status,
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'novels', input.novelId), {
      totalWordCount,
      chapterCount: input.allChapters.length,
      lastEditedChapterId: input.chapterId,
      lastEditedPosition: safeCursor,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reorderChaptersInFirestore(
  novelId: string,
  orderedChapters: NovelChapter[]
): Promise<void> {
  requireCurrentUid();
  try {
    const batch = writeBatch(db);
    orderedChapters.forEach((ch, idx) => {
      batch.update(doc(db, 'novels', novelId, 'chapters', ch.id), {
        orderIndex: idx,
        updatedAt: serverTimestamp(),
      });
    });
    batch.update(doc(db, 'novels', novelId), {
      chapterCount: orderedChapters.length,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `novels/${novelId}/chapters`);
  }
}

export async function deleteChapterInFirestore(
  novelId: string,
  chapterId: string,
  remainingChapters: NovelChapter[]
): Promise<void> {
  requireCurrentUid();
  const path = `novels/${novelId}/chapters/${chapterId}`;
  try {
    const filtered = remainingChapters.filter((ch) => ch.id !== chapterId);
    const totalWordCount = filtered.reduce((acc, ch) => acc + ch.wordCount, 0);
    const batch = writeBatch(db);

    batch.delete(doc(db, 'novels', novelId, 'chapters', chapterId));
    filtered.forEach((ch, idx) => {
      if (ch.orderIndex !== idx) {
        batch.update(doc(db, 'novels', novelId, 'chapters', ch.id), {
          orderIndex: idx,
          updatedAt: serverTimestamp(),
        });
      }
    });
    batch.update(doc(db, 'novels', novelId), {
      totalWordCount,
      chapterCount: filtered.length,
      lastEditedChapterId: filtered[0]?.id || '',
      lastEditedPosition: 0,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
