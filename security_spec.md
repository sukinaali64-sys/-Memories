# Security Specification — MEMORIES RBAC, Messaging, Groups, Wallpapers & Media Protection

## 1. Data Invariants
1. **Two-Tier Authority (`Owner` vs `User`)**:
   - The single exclusive **Owner** (`uid == 'jFbliQfWfWUwnMqaDX5H6EaKJ7B2'` / verified `sukinaali64@gmail.com` / `/admins/{uid}`) holds exclusive write access over `site_settings/*`, `music_*`, `novels`, `novels/*/chapters`, and `users/{uid}.banned` moderation.
   - Regular verified Google **Users** auto-provision `/users/{uid}` with `role == 'user'`, `banned == false`, `uploadCount == 0`. Users CANNOT alter `role`, `banned`, or `uid`.
2. **PII Isolation**:
   - Email addresses are strictly isolated inside `/users/{userId}/private/info`, readable ONLY by `request.auth.uid == userId` or `isOwner()`.
3. **Conversation & Group Membership Isolation (Zero-Trust Gate)**:
   - `/conversations/{convId}`, `/conversations/{convId}/members/*`, `/conversations/{convId}/messages/*`, and `/conversations/{convId}/typing/*` are readable and writable ONLY when `isVerifiedEmail() && isNotBanned()` AND `request.auth.uid in conversation.memberUids`.
   - Knowing a `convId` or `groupId` grants ZERO access without active membership.
   - Message `senderUid` MUST equal `request.auth.uid` on creation and is immutable forever (anti-impersonation).
   - Group settings (`title`, `description`, `photoUrl`, adding/removing `memberUids`, promoting `adminUids`) are restricted strictly to group admins (`request.auth.uid in existing().adminUids || request.auth.uid == existing().createdBy`), and the group creator cannot be removed by other admins.
4. **Per-User Chat Deletion & Wallpaper Isolation**:
   - Local conversation deletion (`hidden`, `clearedBeforeMs`), unread read cursors (`lastReadMs`), and custom per-chat/per-group wallpapers (`wallpaperMode`, `wallpaperColor`, `wallpaperGradient`, `wallpaperImageUrl`) live exclusively inside `/users/{userId}/chat_states/{convId}`, readable and writable ONLY by `request.auth.uid == userId && isNotBanned()`.
   - Deleting a conversation or changing a wallpaper for User A NEVER modifies User B's list, messages, or wallpaper.
5. **Uploaded Media Ownership & Privacy Binding**:
   - Every uploaded image (personal photo, chat image, group photo, chat wallpaper, avatar) creates a linked `/user_media/{mediaId}` record with `ownerUid == request.auth.uid`, `storagePath`, `mimeType` (`image/jpeg | image/png | image/webp`), `fileSizeBytes <= policy.maxUploadSizeMb * 1048576`, and `visibility` (`public | members | private`).
   - Private chat/wallpaper uploads in Firebase Storage use protected paths (`/chat_media/{convId}/{uid}/*`, `/private_media/{uid}/*`) denying anonymous Storage reads (`if isSignedIn()` or `if isOwner() || request.auth.uid == uid`).
   - Deleting an image requires `existing().ownerUid == request.auth.uid` (or `isOwner()`) and removes both Storage object and linked Firestore record.
6. **Client & Server File Validation**:
   - Client inspects raw binary magic bytes (`JPEG`, `PNG`, `WEBP`) + decodes bitmap before upload, blocking SVG/HTML/JS/executable files even when renamed to `.jpg`/`.png`.
   - Firestore and Storage rules independently enforce MIME types and file size ceilings.
7. **Suspension Enforcement (`banned == true`)**:
   - Banned users are immediately blocked from reading/listing or writing in chats, groups, wallpapers, user media, photos, and posts.

## 2. Adversarial Payloads Covered (Dirty Dozen + Chat/Media Scenarios)
1. **Cross-DM Snooping**: User C (non-member) attempts `get` / `list` on private DM `/conversations/dm_A_B` or its `/messages/*` -> `PERMISSION_DENIED`.
2. **Non-Member Group Access**: User C attempts `get` / `list` / `create` inside Group G `/conversations/grp_1/messages` -> `PERMISSION_DENIED`.
3. **Cross-User Profile / Data Tampering**: User A attempts `update` or `delete` on `/users/userB`, `/user_posts/postB`, or `/user_photos/photoB` -> `PERMISSION_DENIED`.
4. **Privilege Escalation to Owner**: Regular user attempts `create`/`update` on `/users/userA` with `role: 'owner'` or `create` on `/admins/userA` -> `PERMISSION_DENIED`.
5. **Unauthorized Private Photo / Chat Image Access**: User C attempts `get` / `list` on `/user_media/chat_img_AB` (`visibility: 'members'`, `conversationId: 'dm_A_B'`) or private `/user_photos/privB` -> `PERMISSION_DENIED`; anonymous Storage read on `/private_media/*` or `/chat_media/*` -> `PERMISSION_DENIED`.
6. **Cross-User Media Deletion**: User A attempts `delete` on `/user_media/media_of_B` or `/user_photos/photo_of_B` -> `PERMISSION_DENIED`.
7. **Cross-User Chat Wallpaper Tampering**: User A attempts `create` / `update` / `get` on `/users/userB/chat_states/dm_A_B` -> `PERMISSION_DENIED`.
8. **Message Sender Impersonation**: User A (member of DM/Group) attempts `create` on `/conversations/grp_1/messages/m_spoof` with `senderUid: 'userB'` -> `PERMISSION_DENIED`.
9. **Banned User Chat Bypass**: Banned user (`users/{bannedUid}.banned == true`) attempts `get`, `list`, or `create` on `/conversations/*` or `/conversations/*/messages/*` -> `PERMISSION_DENIED`.
10. **Size & Malicious File Type Bypass**: User uploads `fileSizeBytes` > `policy.maxUploadSizeMb * 1048576` or non-image `mimeType` (`image/svg+xml`, `text/html`, `.exe` renamed `.png`) -> blocked by binary magic-byte validator + Firestore/Storage rules -> `PERMISSION_DENIED`.
11. **Group Admin Hijack**: Regular group member (not in `adminUids`) attempts `update` on `/conversations/grp_1` to modify `adminUids`, `memberUids`, or `title` -> `PERMISSION_DENIED`.
12. **Unverified Email & Timestamp Spoofing**: Unverified account (`email_verified: false`) or forged `createdAt != request.time` write -> `PERMISSION_DENIED`.
