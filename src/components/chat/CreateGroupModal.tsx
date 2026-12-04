import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { IMAGES } from '../../data/initialData';
import { getPageTransition, getSpringTransition } from '../../motionConfig';
import { ChatParticipantSummary } from '../../types';
import { validateImageUploadStrict } from '../../utils/fileValidation';
import { ArchiveImage } from '../ArchiveImage';
import { IosNavIconButton } from '../IosNavIcons';

interface CreateGroupModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (convId: string) => void;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  open,
  onClose,
  onCreated,
}) => {
  const {
    language,
    activeAppearance,
    isOwnerAuthed,
    sitePolicy,
    chatUsersDirectory,
    currentParticipantSummary,
    createNewGroup,
  } = useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const previewBlobRef = useRef('');

  useEffect(() => {
    return () => {
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = '';
      }
    };
  }, []);

  const candidates = useMemo(() => {
    const myUid = currentParticipantSummary?.uid;
    const q = searchQuery.trim().toLowerCase();
    return chatUsersDirectory.filter((u) => {
      if (u.uid === myUid) return false;
      if (!q) return true;
      return u.displayName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q);
    });
  }, [chatUsersDirectory, currentParticipantSummary?.uid, searchQuery]);

  const toggleUid = (uid: string) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const resetAndClose = () => {
    if (previewBlobRef.current) {
      URL.revokeObjectURL(previewBlobRef.current);
      previewBlobRef.current = '';
    }
    setTitle('');
    setDescription('');
    setSearchQuery('');
    setSelectedUids([]);
    setPhotoFile(null);
    setPhotoPreviewUrl('');
    setErrorMsg(null);
    onClose();
  };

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

    if (previewBlobRef.current) URL.revokeObjectURL(previewBlobRef.current);
    const nextBlob = URL.createObjectURL(file);
    previewBlobRef.current = nextBlob;
    setPhotoPreviewUrl(nextBlob);
    setPhotoFile(file);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg(language === 'ar' ? 'يرجى إدخال اسم المجموعة.' : 'Please enter a group name.');
      return;
    }

    setCreating(true);
    setErrorMsg(null);
    try {
      const members: ChatParticipantSummary[] = chatUsersDirectory.filter((u) =>
        selectedUids.includes(u.uid)
      );
      const convId = await createNewGroup({
        title: title.trim(),
        description: description.trim(),
        photoFile,
        members,
      });
      resetAndClose();
      onCreated(convId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create group.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.createGroupTitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={fade}
          onClick={resetAndClose}
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={spring}
            onClick={(e) => e.stopPropagation()}
            className="rounded-[28px] ios-glass-modal p-5 w-full max-w-md max-h-[88vh] overflow-y-auto flex flex-col gap-3.5 text-light-on-surface dark:text-dark-on-surface"
          >
            <header className="flex items-center justify-between">
              <h2 className="text-title-lg">{t.createGroupTitle}</h2>
              <IosNavIconButton onClick={resetAndClose} ariaLabel="Close">
                <span className="material-symbols-outlined text-[20px] opacity-75" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </header>

            {errorMsg && (
              <div className="rounded-[12px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2 text-label-sm">
                {errorMsg}
              </div>
            )}

            {/* Group Photo Picker */}
            <div className="flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-full overflow-hidden border border-white/45 dark:border-white/20 ios-glass-card flex items-center justify-center shrink-0">
                {photoPreviewUrl ? (
                  <img
                    src={photoPreviewUrl}
                    alt="Group preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="material-symbols-outlined text-[26px] opacity-65" aria-hidden="true">
                    groups
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1.5 flex-1">
                <span className="text-label-md">{t.groupPhotoLabel}</span>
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
                    className="px-3.5 py-1.5 rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable"
                  >
                    {t.chooseGroupPhoto}
                  </button>
                  {photoPreviewUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(photoPreviewUrl);
                        setPhotoPreviewUrl('');
                        setPhotoFile(null);
                      }}
                      className="text-label-sm text-light-error dark:text-dark-error cursor-pointer"
                    >
                      {t.cancelBtn}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.groupNameLabel}</span>
              <input
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.groupNamePlaceholder}
                className="px-3.5 py-2.5 rounded-[14px] ios-glass-input text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.groupDescLabel}</span>
              <textarea
                rows={2}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.groupDescPlaceholder}
                className="px-3.5 py-2.5 rounded-[14px] ios-glass-input text-body-md"
              />
            </label>

            {/* Invite Members */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-label-md">{t.selectMembersLabel}</span>
                <span className="text-label-sm archive-secondary tabular-nums">
                  {selectedUids.length} selected
                </span>
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.userSearchPlaceholder}
                className="px-3.5 py-2 rounded-[12px] ios-glass-input text-body-md"
              />
              <div className="max-h-44 overflow-y-auto flex flex-col gap-1.5 pe-0.5">
                {candidates.map((u) => {
                  const checked = selectedUids.includes(u.uid);
                  return (
                    <button
                      key={u.uid}
                      type="button"
                      onClick={() => toggleUid(u.uid)}
                      className={`w-full text-start p-2 rounded-[14px] flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                        checked
                          ? 'bg-light-primary/15 dark:bg-dark-primary/15 border border-light-primary/35 dark:border-dark-primary/35'
                          : 'ios-glass-pill'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0">
                          <ArchiveImage
                            src={u.avatarUrl || IMAGES.profilePortrait}
                            alt={u.displayName}
                          />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-label-lg truncate">{u.displayName}</span>
                          <span className="text-[11px] archive-secondary truncate">
                            {u.username}
                          </span>
                        </div>
                      </div>
                      <span
                        className={`material-symbols-outlined text-[20px] shrink-0 ${
                          checked ? 'material-symbols-filled opacity-100' : 'opacity-35'
                        }`}
                        aria-hidden="true"
                      >
                        {checked ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating || !title.trim()}
              className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-55 ios-pressable mt-1"
            >
              {creating ? t.creatingGroup : t.createGroupSubmit}
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
