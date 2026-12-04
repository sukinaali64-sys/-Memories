import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { IMAGES } from '../../data/initialData';
import { getPageTransition, getSpringTransition } from '../../motionConfig';
import { ChatParticipantSummary, Conversation, ConversationMember } from '../../types';
import { validateImageUploadStrict } from '../../utils/fileValidation';
import { ArchiveImage } from '../ArchiveImage';
import { IosNavIconButton } from '../IosNavIcons';
import { ChatUserProfileModal } from './ChatUserProfileModal';

interface GroupManageModalProps {
  open: boolean;
  conv: Conversation;
  members: ConversationMember[];
  onClose: () => void;
  onLeftGroup: () => void;
  onStatusToast?: (msg: string) => void;
}

export const GroupManageModal: React.FC<GroupManageModalProps> = ({
  open,
  conv,
  members,
  onClose,
  onLeftGroup,
  onStatusToast,
}) => {
  const {
    language,
    activeAppearance,
    isOwnerAuthed,
    sitePolicy,
    currentParticipantSummary,
    chatUsersDirectory,
    editGroupInfo,
    inviteGroupMembers,
    removeMemberFromGroup,
    toggleGroupAdminRole,
    startDirectChat,
  } = useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const myUid = currentParticipantSummary?.uid || '';
  const isCreator = conv.createdBy === myUid;
  const isAdmin = isCreator || conv.adminUids.includes(myUid);

  const [title, setTitle] = useState(conv.title);
  const [description, setDescription] = useState(conv.description);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(conv.photoUrl);
  const [removePhoto, setRemovePhoto] = useState(false);

  const [inviteSearch, setInviteSearch] = useState('');
  const [selectedInvites, setSelectedInvites] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inspectUser, setInspectUser] = useState<ChatParticipantSummary | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const previewBlobRef = useRef('');

  useEffect(() => {
    if (!open) {
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = '';
      }
      return;
    }
    setTitle(conv.title);
    setDescription(conv.description);
    setPhotoFile(null);
    setPhotoPreviewUrl(conv.photoUrl);
    setRemovePhoto(false);
    setInviteSearch('');
    setSelectedInvites([]);
    setSuccessMsg(null);
    setErrorMsg(null);
  }, [open, conv]);

  useEffect(() => {
    return () => {
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = '';
      }
    };
  }, []);

  const nonMembers = useMemo(() => {
    const q = inviteSearch.trim().toLowerCase();
    return chatUsersDirectory.filter((u) => {
      if (conv.memberUids.includes(u.uid)) return false;
      if (!q) return true;
      return u.displayName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
    });
  }, [chatUsersDirectory, conv.memberUids, inviteSearch]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const maxBytes = (isOwnerAuthed ? 15 : sitePolicy.maxUploadSizeMb) * 1024 * 1024;
    const check = await validateImageUploadStrict(file, maxBytes, { language });
    if (!check.ok) {
      setErrorMsg(check.message);
      return;
    }

    if (previewBlobRef.current) {
      URL.revokeObjectURL(previewBlobRef.current);
    }
    const nextBlob = URL.createObjectURL(file);
    previewBlobRef.current = nextBlob;
    setPhotoFile(file);
    setPhotoPreviewUrl(nextBlob);
    setRemovePhoto(false);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setBusy(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await editGroupInfo(conv, {
        title: title.trim(),
        description: description.trim(),
        photoFile,
        removePhoto,
      });
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = '';
      }
      setPhotoFile(null);
      setSuccessMsg(t.groupSavedToast);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save group details.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddMembers = async () => {
    if (!isAdmin || selectedInvites.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const additions: ChatParticipantSummary[] = chatUsersDirectory.filter((u) =>
        selectedInvites.includes(u.uid)
      );
      await inviteGroupMembers(conv, additions);
      setSelectedInvites([]);
      setInviteSearch('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to add members.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAdmin = async (member: ConversationMember) => {
    if (!isAdmin || member.uid === conv.createdBy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      await toggleGroupAdminRole(conv, member.uid, member.role !== 'admin');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update admin role.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (targetUid: string) => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await removeMemberFromGroup(conv, targetUid);
      if (targetUid === myUid) {
        onClose();
        onLeftGroup();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update membership.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.groupInfoTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={spring}
            onClick={(e) => e.stopPropagation()}
            className="rounded-[28px] ios-glass-modal p-5 w-full max-w-md max-h-[88vh] overflow-y-auto flex flex-col gap-4 text-light-on-surface dark:text-dark-on-surface"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-title-lg">{t.groupInfoTitle}</h2>
              <IosNavIconButton onClick={onClose} ariaLabel="Close">
                <span className="material-symbols-outlined text-[20px] opacity-75" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </header>

            {successMsg && (
              <div
                role="status"
                className="rounded-[12px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 px-3.5 py-2 text-label-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[16px] shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <span>{successMsg}</span>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-[12px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2 text-label-sm">
                {errorMsg}
              </div>
            )}

            {/* Group Identity (Editable for Group Admins) */}
            {isAdmin ? (
              <form onSubmit={handleSaveDetails} className="flex flex-col gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="w-16 h-16 rounded-full overflow-hidden border border-white/45 dark:border-white/15 ios-glass-card flex items-center justify-center shrink-0">
                    {photoPreviewUrl && !removePhoto ? (
                      <ArchiveImage src={photoPreviewUrl} alt={title || conv.title} />
                    ) : (
                      <span className="material-symbols-outlined text-[26px] opacity-65" aria-hidden="true">
                        groups
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="px-3.5 py-1.5 rounded-full ios-glass-pill text-label-md cursor-pointer"
                    >
                      {t.chooseGroupPhoto}
                    </button>
                    {(photoPreviewUrl || conv.photoUrl) && !removePhoto && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoFile(null);
                          setPhotoPreviewUrl('');
                          setRemovePhoto(true);
                        }}
                        className="text-label-sm text-light-error dark:text-dark-error cursor-pointer"
                      >
                        {t.removeMemberBtn}
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.groupNamePlaceholder}
                  className="px-3.5 py-2.5 rounded-[14px] ios-glass-input text-body-md"
                />
                <textarea
                  rows={2}
                  maxLength={400}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.groupDescPlaceholder}
                  className="px-3.5 py-2.5 rounded-[14px] ios-glass-input text-body-md"
                />
                <button
                  type="submit"
                  disabled={busy || !title.trim()}
                  className="py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-55 ios-pressable"
                >
                  {t.saveGroupBtn}
                </button>
              </form>
            ) : (
              <div className="rounded-[20px] ios-glass-card p-4 flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full overflow-hidden border border-white/40 flex items-center justify-center shrink-0">
                  {conv.photoUrl ? (
                    <ArchiveImage src={conv.photoUrl} alt={conv.title} />
                  ) : (
                    <span className="material-symbols-outlined text-[24px] opacity-65" aria-hidden="true">
                      groups
                    </span>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="text-title-md font-medium truncate">{conv.title}</h3>
                  {conv.description && (
                    <p className="text-body-md archive-secondary line-clamp-2">{conv.description}</p>
                  )}
                </div>
              </div>
            )}

            {/* Members List */}
            <div className="flex flex-col gap-2 pt-2 border-t border-white/25 dark:border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-label-md">
                  {members.length} {t.membersCountLabel}
                </span>
              </div>
              <div className="flex flex-col gap-1.5 max-h-52 overflow-y-auto pe-0.5">
                {members.map((m) => {
                  const memberIsCreator = m.uid === conv.createdBy;
                  const memberIsAdmin = memberIsCreator || conv.adminUids.includes(m.uid) || m.role === 'admin';
                  return (
                    <div
                      key={m.uid}
                      className="rounded-[16px] ios-glass-pill p-2.5 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          m.uid !== myUid &&
                          setInspectUser({
                            uid: m.uid,
                            displayName: m.displayName,
                            username: m.username,
                            avatarUrl: m.avatarUrl,
                          })
                        }
                        className={`flex items-center gap-2.5 min-w-0 text-start ${
                          m.uid !== myUid ? 'cursor-pointer hover:opacity-85' : 'cursor-default'
                        }`}
                      >
                        <div className="w-9 h-9 rounded-full overflow-hidden shrink-0">
                          <ArchiveImage
                            src={m.avatarUrl || IMAGES.profilePortrait}
                            alt={m.displayName}
                          />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-label-lg truncate">{m.displayName}</span>
                            <span className="px-2 py-0.5 rounded-full ios-glass-card text-[10px] shrink-0">
                              {memberIsCreator
                                ? t.groupCreatorBadge
                                : memberIsAdmin
                                ? t.groupAdminBadge
                                : t.groupMemberBadge}
                            </span>
                          </div>
                          <span className="text-[11px] archive-secondary truncate">{m.username}</span>
                        </div>
                      </button>

                      {isAdmin && !memberIsCreator && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleAdmin(m)}
                            className="px-2 py-1 rounded-full ios-glass-card text-[11px] cursor-pointer"
                          >
                            {memberIsAdmin ? t.removeAdminBtn : t.makeAdminBtn}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemove(m.uid)}
                            className="px-2 py-1 rounded-full text-[11px] text-light-error dark:text-dark-error cursor-pointer"
                          >
                            {t.removeMemberBtn}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Add Members (Admins only) */}
            {isAdmin && nonMembers.length > 0 && (
              <div className="flex flex-col gap-2 pt-2 border-t border-white/25 dark:border-white/10">
                <input
                  type="search"
                  value={inviteSearch}
                  onChange={(e) => setInviteSearch(e.target.value)}
                  placeholder={t.userSearchPlaceholder}
                  className="px-3.5 py-2 rounded-[12px] ios-glass-input text-body-md"
                />
                <div className="max-h-32 overflow-y-auto flex flex-col gap-1">
                  {nonMembers.map((u) => {
                    const checked = selectedInvites.includes(u.uid);
                    return (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() =>
                          setSelectedInvites((prev) =>
                            prev.includes(u.uid)
                              ? prev.filter((id) => id !== u.uid)
                              : [...prev, u.uid]
                          )
                        }
                        className={`w-full text-start p-2 rounded-[12px] flex items-center justify-between gap-2 cursor-pointer ${
                          checked ? 'bg-light-primary/15 dark:bg-dark-primary/15' : 'ios-glass-pill'
                        }`}
                      >
                        <span className="text-label-md truncate">
                          {u.displayName} <span className="opacity-65">{u.username}</span>
                        </span>
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          {checked ? 'check_circle' : 'add_circle_outline'}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {selectedInvites.length > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleAddMembers}
                    className="py-2 rounded-full ios-glass-pill text-label-md font-medium cursor-pointer"
                  >
                    {t.addMembersBtn} ({selectedInvites.length})
                  </button>
                )}
              </div>
            )}

            {/* Leave Group for Non-Creator */}
            {!isCreator && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleRemove(myUid)}
                className="w-full py-2.5 rounded-full text-label-md text-light-error dark:text-dark-error hover:bg-light-error-container/25 transition-colors cursor-pointer"
              >
                {t.leaveGroupBtn}
              </button>
            )}
          </motion.div>

          <ChatUserProfileModal
            open={Boolean(inspectUser)}
            user={inspectUser}
            onClose={() => setInspectUser(null)}
            onStartDm={async (u) => {
              await startDirectChat(u);
              setInspectUser(null);
              onClose();
            }}
            onStatusToast={onStatusToast}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
