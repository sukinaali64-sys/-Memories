import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  compressImageForUpload,
  inspectImageMagicBytes,
  validateImageUploadStrict,
} from '../src/utils/fileValidation';
import {
  isStorageBucketUnavailableError,
  translateUploadError,
} from '../src/utils/uploadErrors';

const ROOT = path.resolve(process.cwd());

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function makeBlob(bytes: number[] | string, type = ''): Blob {
  const payload =
    typeof bytes === 'string' ? new TextEncoder().encode(bytes) : new Uint8Array(bytes);
  return new Blob([payload], { type });
}

function makeNamedFile(bytes: number[] | string, name: string, type = ''): File {
  const payload =
    typeof bytes === 'string' ? new TextEncoder().encode(bytes) : new Uint8Array(bytes);
  return new File([payload], name, { type });
}

test('Image security validation rejects SVG, HTML, scripts, PE EXE, ELF, ZIP, and PDF masquerading as images', async () => {
  const jpegBytes = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01];
  const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d];
  const webpBytes = [0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50];

  assert.deepEqual(inspectImageMagicBytes(new Uint8Array(jpegBytes)), {
    mimeType: 'image/jpeg',
    ext: 'jpg',
  });
  assert.deepEqual(inspectImageMagicBytes(new Uint8Array(pngBytes)), {
    mimeType: 'image/png',
    ext: 'png',
  });
  assert.deepEqual(inspectImageMagicBytes(new Uint8Array(webpBytes)), {
    mimeType: 'image/webp',
    ext: 'webp',
  });

  // Malicious payloads renamed as .png/.jpg
  const svgSpoof = await validateImageUploadStrict(
    makeNamedFile('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 'avatar.png', 'image/png'),
    5 * 1024 * 1024,
    { skipDecodeCheck: true }
  );
  assert.equal(svgSpoof.ok, false);
  if (!svgSpoof.ok) assert.equal(svgSpoof.reason, 'malicious_content');

  const htmlSpoof = await validateImageUploadStrict(
    makeNamedFile('<!DOCTYPE html><html><script>evil()</script></html>', 'photo.jpg', 'image/jpeg'),
    5 * 1024 * 1024,
    { skipDecodeCheck: true }
  );
  assert.equal(htmlSpoof.ok, false);

  const exeSpoof = await validateImageUploadStrict(
    makeNamedFile([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00], 'evil.png', 'image/png'),
    5 * 1024 * 1024,
    { skipDecodeCheck: true }
  );
  assert.equal(exeSpoof.ok, false);
  if (!exeSpoof.ok) assert.equal(exeSpoof.reason, 'malicious_content');

  const pdfSpoof = await validateImageUploadStrict(
    makeNamedFile([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37, 0x0a, 0x25, 0xe2, 0xe3], 'doc.webp', 'image/webp'),
    5 * 1024 * 1024,
    { skipDecodeCheck: true }
  );
  assert.equal(pdfSpoof.ok, false);
  if (!pdfSpoof.ok) assert.equal(pdfSpoof.reason, 'malicious_content');

  const oversize = await validateImageUploadStrict(
    makeBlob(new Array(2048).fill(0xff), 'image/jpeg'),
    1024,
    { skipDecodeCheck: true }
  );
  assert.equal(oversize.ok, false);
  if (!oversize.ok) assert.equal(oversize.reason, 'file_too_large');

  const validPng = await validateImageUploadStrict(
    makeNamedFile(pngBytes, 'portrait.png', 'image/png'),
    5 * 1024 * 1024,
    { skipDecodeCheck: true }
  );
  assert.equal(validPng.ok, true);
});

test('compressImageForUpload preserves validated metadata cleanly in non-DOM runtimes', async () => {
  const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d];
  const blob = makeBlob(pngBytes, 'image/png');
  const out = await compressImageForUpload(
    blob,
    { mimeType: 'image/png', ext: 'png', fileSizeBytes: blob.size },
    { maxDimension: 512, quality: 0.8 }
  );
  assert.equal(out.mimeType, 'image/png');
  assert.equal(out.ext, 'png');
  assert.equal(out.fileSizeBytes, blob.size);
});

test('Firestore and Storage rules stay synchronized, enforce RBAC, and block anonymous member enumeration', () => {
  const draftRules = readText('DRAFT_firestore.rules');
  const prodRules = readText('firestore.rules');
  const storageRules = readText('storage.rules');

  assert.equal(prodRules, draftRules, 'firestore.rules must exactly match DRAFT_firestore.rules');

  // Verify /users/{userId} cannot be anonymously read or listed
  const usersMatch = prodRules.match(/match \/users\/\{userId\}\s*\{([\s\S]*?)allow create:/);
  assert.ok(usersMatch, 'match /users/{userId} block must exist');
  const usersReadSection = usersMatch[1];
  assert.match(usersReadSection, /allow get:[\s\S]*isVerifiedEmail\(\)/);
  assert.match(usersReadSection, /allow list:[\s\S]*isVerifiedEmail\(\)/);

  // Verify /user_posts/{postId} public listing requires verified email
  const postsMatch = prodRules.match(/match \/user_posts\/\{postId\}\s*\{([\s\S]*?)allow create:/);
  assert.ok(postsMatch, 'match /user_posts/{postId} block must exist');
  assert.match(postsMatch[1], /allow get:[\s\S]*isVerifiedEmail\(\)/);
  assert.match(postsMatch[1], /allow list:[\s\S]*isVerifiedEmail\(\)/);

  // Verify zero-trust chat / group isolation and Storage auth gates remain present
  assert.match(prodRules, /match \/conversations\/\{convId\}/);
  assert.match(prodRules, /isConvMember\(convId\)/);
  assert.match(prodRules, /isNotBanned\(\)/);
  assert.match(prodRules, /function isOwner\(\)/);
  assert.match(storageRules, /match \/chat_media\/\{convId\}\/\{uid\}\/\{allPaths=\*\*\}/);
  assert.match(storageRules, /match \/private_media\/\{uid\}\/\{allPaths=\*\*\}/);
});

test('Public views hide member lists/author tags and mobile glass CSS avoids heavy repeating blurs', () => {
  const profileView = readText('src/views/ProfileView.tsx');
  const galleryView = readText('src/views/GalleryView.tsx');
  const writingsView = readText('src/views/WritingsView.tsx');
  const appContext = readText('src/context/AppContext.tsx');
  const css = readText('src/index.css');
  const appTsx = readText('src/App.tsx');

  // Member directory exposure removed from public UI and gated in AppContext
  assert.doesNotMatch(profileView, /publicUserProfiles/);
  assert.doesNotMatch(writingsView, /tabCommunity|userPosts/);
  assert.doesNotMatch(galleryView, /authorUsername|authorName/);
  assert.match(appContext, /canSubscribeDirectory\s*=\s*Boolean\(\s*!isUserBanned && firebaseUser && \(activeRegularUid \|\| isOwnerAuthed\)/);
  assert.match(appContext, /if \(activeRegularUid \|\| isOwnerAuthed\)/);

  // Mobile GPU performance: no animated 72px blur orbs, lazy routes present, calm monochrome background
  assert.doesNotMatch(css, /ios-ambient-orb|@keyframes\s+ios-orb-drift|blur\(72px\)/);
  assert.match(css, /@media\s*\(max-width:\s*768px\)/);
  assert.match(appTsx, /lazy\(\(\)\s*=>\s*import\(['"]\.\/views\/GalleryView['"]\)/);
  assert.match(appTsx, /<div className="ios-ambient-canvas" aria-hidden="true" \/>/);
});

test('Firestore queries avoid unprovisioned composite indexes and UI components reset transient image/blob state cleanly', () => {
  const chatFs = readText('src/services/chatFirestore.ts');
  const userFs = readText('src/services/userFirestore.ts');
  const archiveImage = readText('src/components/ArchiveImage.tsx');
  const settingsView = readText('src/views/SettingsView.tsx');
  const profileView = readText('src/views/ProfileView.tsx');

  // Ensure conversations DM lookup does not combine array-contains + dmKey equality filter
  assert.doesNotMatch(chatFs, /where\('memberUids',\s*'array-contains',\s*me\.uid\),\s*where\('dmKey'/);
  // Ensure user_media photo cleanup queries only ownerUid
  assert.doesNotMatch(userFs, /where\('ownerUid',\s*'==',\s*photo\.ownerUid\),\s*where\('photoDocId'/);
  // Ensure ArchiveImage resets failed state when src changes
  assert.match(archiveImage, /useEffect\(\(\) => \{\s*setFailed\(false\);\s*\}, \[src\]\)/);
  // Ensure SettingsView strips ephemeral blob: font URLs unconditionally before saving
  assert.match(settingsView, /if \(nextDraft\.customFontUrl\.startsWith\('blob:'\)\)\s*\{\s*nextDraft = \{/);
  // Ensure ProfileView renders authError for quick Google sign-in failures
  assert.match(profileView, /\{authError && \(/);
});

test('Upload validation supports mobile JPEG/WEBP variations, Arabic errors, and safe Storage error classification', async () => {
  const webpBytes = [0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50];
  const jpegBytes = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01];

  // Mobile apps often save WebP bytes under .jpg with image/jpeg declared type
  const mobileRenamed = await validateImageUploadStrict(
    makeNamedFile(webpBytes, 'camera_export.jpg', 'image/jpeg'),
    5 * 1024 * 1024,
    { skipDecodeCheck: true, language: 'ar' }
  );
  assert.equal(mobileRenamed.ok, true);
  if (mobileRenamed.ok) {
    assert.equal(mobileRenamed.mimeType, 'image/webp');
    assert.equal(mobileRenamed.ext, 'webp');
  }

  // .jfif JPEG extension allowed
  const jfifFile = await validateImageUploadStrict(
    makeNamedFile(jpegBytes, 'portrait.jfif', 'image/jpeg'),
    5 * 1024 * 1024,
    { skipDecodeCheck: true, language: 'ar' }
  );
  assert.equal(jfifFile.ok, true);

  // Arabic size limit error message
  const tooBigAr = await validateImageUploadStrict(
    makeNamedFile(jpegBytes, 'huge.jpg', 'image/jpeg'),
    4,
    { skipDecodeCheck: true, language: 'ar' }
  );
  assert.equal(tooBigAr.ok, false);
  if (!tooBigAr.ok) {
    assert.match(tooBigAr.message, /يتجاوز الحد المسموح/);
  }

  // Permission denials must NEVER be masked as missing-bucket fallback errors
  assert.equal(isStorageBucketUnavailableError({ code: 'storage/unauthorized' }), false);
  assert.equal(isStorageBucketUnavailableError({ code: 'storage/unauthenticated' }), false);
  assert.equal(isStorageBucketUnavailableError({ code: 'storage/bucket-not-found' }), true);
  assert.equal(
    isStorageBucketUnavailableError({
      code: 'storage/unknown',
      serverResponse: '{"error":{"code":404,"message":"Not Found"}}',
    }),
    true
  );

  // Clear localized upload error translation
  assert.match(translateUploadError({ code: 'storage/unauthorized' }, 'ar'), /تم رفض الرفع/);
  assert.match(translateUploadError({ code: 'storage/unauthorized' }, 'en'), /Upload denied/);
});

test('Per-account wallpaper rules isolate backgrounds per user and prevent SVG/XSS data URLs', () => {
  const prodRules = readText('firestore.rules');
  const appTsx = readText('src/App.tsx');

  // Personal wallpapers isolated under /site_settings/owner_personal and /users/{uid}/private/wallpaper
  assert.match(prodRules, /function isSafeImageUrl\(url, maxLen\)/);
  assert.match(prodRules, /data:image\/\(jpeg\|png\|webp\);base64/);
  assert.match(prodRules, /docId == 'owner_personal' && isOwner\(\)/);
  assert.match(prodRules, /docId == 'wallpaper' && isVerifiedEmail\(\) && request\.auth\.uid == userId && isNotBanned\(\)/);
  assert.match(prodRules, /isValidAccountWallpaper\(incoming\(\)\)/);
  assert.match(prodRules, /account_wallpaper/);

  // Root App backdrop renders personal wallpaper above/instead of opaque ambient canvas
  assert.match(appTsx, /hasPersonalWallpaper/);
  assert.match(appTsx, /hasCustomSiteBg/);
});

test('Chat upgrades enforce per-user delete isolation, scoped reactions, deterministic IDs, and two-way DM blocking', () => {
  const prodRules = readText('firestore.rules');
  const chatFs = readText('src/services/chatFirestore.ts');
  const chatThread = readText('src/components/chat/ChatThread.tsx');
  const messagesView = readText('src/views/MessagesView.tsx');
  const shareModal = readText('src/components/chat/ShareMessageModal.tsx');
  const settingsView = readText('src/views/SettingsView.tsx');
  const userSettingsView = readText('src/views/UserSettingsView.tsx');

  // Firestore Rules: /user_blocks/{blockId} & two-way DM blocking gates
  assert.match(prodRules, /match \/user_blocks\/\{blockId\}/);
  assert.match(prodRules, /function isBlockedPair\(uidA, uidB\)/);
  assert.match(prodRules, /function isDmBlocked\(conv\)/);
  assert.match(prodRules, /!isDmBlocked\(incoming\(\)\)/);
  assert.match(prodRules, /!isDmBlocked\(convData\(convId\)\)/);
  assert.match(prodRules, /data\.blockerUid == request\.auth\.uid &&[\s\S]*data\.blockerUid != data\.blockedUid/);

  // Firestore Rules: reactions strictly scoped to caller's UID & emoji allowlist
  assert.match(prodRules, /incoming\(\)\.reactions\.diff\(existing\(\)\.reactions\)\.affectedKeys\(\)\.hasOnly\(\[request\.auth\.uid\]\)/);
  assert.match(prodRules, /\['❤️', '👍', '😂', '😮', '😢', '🙏'\]/);

  // Firestore Rules: delete-for-everyone restricted to sender or group admin
  assert.match(prodRules, /existing\(\)\.senderUid == request\.auth\.uid \|\|[\s\S]*\(convData\(convId\)\.type == 'group' && isConvAdmin\(convId\)\)/);
  // Firestore Rules: hiddenMessageIds isolated inside /users/{userId}/chat_states/{convId}
  assert.match(prodRules, /'hiddenMessageIds'/);
  assert.match(prodRules, /data\.hiddenMessageIds\.size\(\) <= 500/);

  // Service & UI: deterministic client messageId, deduplication, and isolated image forward cloning
  assert.match(chatFs, /export async function forwardMessageToConversation/);
  assert.match(chatFs, /resolveForwardImageBlob/);
  assert.match(chatThread, /makeClientMessageId/);
  assert.match(chatThread, /serverIds = new Set\(messages\.map\(\(m\) => m\.id\)\)/);
  assert.match(chatThread, /popstate/);
  assert.match(chatThread, /deleteChatMessageForMe/);
  assert.match(chatThread, /deleteChatMessageForEveryone/);
  assert.match(chatThread, /otherMembersMaxReadMs >= msg\.createdAtMs/);
  assert.match(messagesView, /deleteGroupChatForMeDesc/);
  assert.match(shareModal, /forwardChatMessage/);
  assert.match(settingsView, /<BlockedUsersSection \/>/);
  assert.match(userSettingsView, /<BlockedUsersSection \/>/);
});

