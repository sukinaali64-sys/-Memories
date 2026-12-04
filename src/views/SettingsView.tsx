import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { INITIAL_APPEARANCE } from '../data/initialData';
import { ArchiveImage } from '../components/ArchiveImage';
import { AccountWallpaperSection } from '../components/AccountWallpaperSection';
import { BlockedUsersSection } from '../components/chat/BlockedUsersSection';
import { ProfileAvatarModal } from '../components/ProfileAvatarModal';
import { IosBackButton } from '../components/IosNavIcons';
import {
  deleteCustomFontFromStorage,
  normalizeHex,
  uploadCustomFontToStorage,
  validateFontFile,
} from '../services/appearanceFirestore';
import { getPageTransition } from '../motionConfig';
import { AppearancePrefs, TransitionSpeed } from '../types';

interface ColorHexFieldProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}

const ColorHexField: React.FC<ColorHexFieldProps> = ({ label, value, onChange }) => {
  const [hexInput, setHexInput] = useState(value);

  useEffect(() => {
    setHexInput(value);
  }, [value]);

  const handleHexChange = (raw: string) => {
    setHexInput(raw);
    const cleaned = raw.trim();
    if (/^#[0-9A-Fa-f]{6}$/.test(cleaned)) {
      onChange(cleaned.toUpperCase());
    } else if (/^[0-9A-Fa-f]{6}$/.test(cleaned)) {
      onChange(`#${cleaned.toUpperCase()}`);
    }
  };

  const handleBlur = () => {
    setHexInput(normalizeHex(hexInput, value));
  };

  return (
    <div className="flex flex-col gap-1.5 rounded-[14px] ios-glass-pill p-2.5">
      <span className="text-label-sm archive-secondary truncate">{label}</span>
      <div className="flex items-center gap-2">
        <label className="relative w-9 h-9 rounded-[10px] overflow-hidden border border-white/40 dark:border-white/15 shrink-0 cursor-pointer shadow-xs">
          <input
            type="color"
            value={normalizeHex(value, '#1B1B1E')}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label={label}
          />
          <span
            className="block w-full h-full"
            style={{ backgroundColor: normalizeHex(value, '#1B1B1E') }}
          />
        </label>
        <input
          type="text"
          value={hexInput}
          onChange={(e) => handleHexChange(e.target.value)}
          onBlur={handleBlur}
          maxLength={7}
          placeholder="#FFFFFF"
          dir="ltr"
          className="w-full min-w-0 px-2.5 py-1.5 rounded-[10px] ios-glass-input text-label-md font-mono uppercase text-light-on-surface dark:text-dark-on-surface"
        />
      </div>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const {
    language,
    theme,
    setThemeMode,
    appearance,
    resolvedAvatarUrl,
    setPreviewAppearance,
    saveAppearance,
    isOwnerAuthed,
    isUserAuthed,
    ownerUid,
    navigate,
  } = useApp();
  const t = COPY[language].settings;

  const [draft, setDraft] = useState<AppearancePrefs>(appearance);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingFont, setUploadingFont] = useState(false);
  const [fontNotice, setFontNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(
    null
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pendingBlobUrl, setPendingBlobUrl] = useState<string | null>(null);
  const [pendingStorageToDelete, setPendingStorageToDelete] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(appearance);
  }, [appearance]);

  // Live preview across the entire app only while Owner is authenticated
  useEffect(() => {
    if (!isOwnerAuthed) {
      setPreviewAppearance(null);
      return;
    }
    setPreviewAppearance(draft);
  }, [draft, isOwnerAuthed, setPreviewAppearance]);

  useEffect(() => {
    return () => {
      setPreviewAppearance(null);
      if (pendingBlobUrl) {
        URL.revokeObjectURL(pendingBlobUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async () => {
    if (!isOwnerAuthed) return;
    setSaving(true);
    try {
      let nextDraft = {
        ...draft,
        appTitle: draft.appTitle.trim() || 'MEMORIES',
        bgColor: normalizeHex(draft.bgColor, INITIAL_APPEARANCE.bgColor),
        cardColor: normalizeHex(draft.cardColor, INITIAL_APPEARANCE.cardColor),
        headingColor: normalizeHex(draft.headingColor, INITIAL_APPEARANCE.headingColor),
        secondaryTextColor: normalizeHex(
          draft.secondaryTextColor,
          INITIAL_APPEARANCE.secondaryTextColor
        ),
        textColor: normalizeHex(draft.headingColor, INITIAL_APPEARANCE.textColor),
      };

      // Never persist an ephemeral blob: URL into Firestore even if a Storage upload failed
      if (nextDraft.customFontUrl.startsWith('blob:')) {
        nextDraft = {
          ...nextDraft,
          customFontUrl: appearance.customFontUrl,
          customFontName: appearance.customFontName,
          customFontStoragePath: appearance.customFontStoragePath,
          customFontFormat: appearance.customFontFormat,
        };
      }

      if (pendingStorageToDelete && isOwnerAuthed) {
        try {
          await deleteCustomFontFromStorage(pendingStorageToDelete);
        } catch {
          // ignore storage cleanup errors
        }
        setPendingStorageToDelete(null);
      }

      await saveAppearance(nextDraft, theme);
      setToastMsg(isOwnerAuthed ? t.savedToast : t.savedLocalToast);
      setTimeout(() => setToastMsg(null), 3600);
    } catch (err) {
      setToastMsg(err instanceof Error ? err.message : 'Unable to save settings.');
      setTimeout(() => setToastMsg(null), 4000);
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (mode: 'light' | 'dark') => {
    setThemeMode(mode);
    if (mode === 'light') {
      setDraft((prev) => ({
        ...prev,
        bgColor: '#ECECEF',
        cardColor: '#FFFFFF',
        textColor: '#1B1B1E',
        headingColor: '#0B0B0D',
        secondaryTextColor: '#5F5E64',
        useCustomColors: false,
      }));
    } else {
      setDraft((prev) => ({
        ...prev,
        bgColor: '#0F0F12',
        cardColor: '#1E1E23',
        textColor: '#E4E1E5',
        headingColor: '#F2F0F4',
        secondaryTextColor: '#A8A6AE',
        useCustomColors: false,
      }));
    }
  };

  const handleFontFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateFontFile(file);
    if (!validation.ok) {
      setFontNotice({
        kind: 'error',
        text: validation.reason === 'file_too_large' ? t.fontTooLarge : t.fontInvalidType,
      });
      return;
    }

    // Immediate local live preview before upload finishes
    if (pendingBlobUrl) {
      URL.revokeObjectURL(pendingBlobUrl);
    }
    const blobUrl = URL.createObjectURL(file);
    setPendingBlobUrl(blobUrl);

    const oldStoragePath = draft.customFontStoragePath;

    setDraft((prev) => ({
      ...prev,
      customFontName: validation.displayName,
      customFontUrl: blobUrl,
      customFontFormat: validation.ext,
    }));

    if (!isOwnerAuthed || !ownerUid) {
      setFontNotice({ kind: 'info', text: t.fontPreviewOnly });
      return;
    }

    setUploadingFont(true);
    setFontNotice(null);
    try {
      const uploaded = await uploadCustomFontToStorage(file, ownerUid, language);
      if (oldStoragePath && oldStoragePath !== uploaded.storagePath) {
        setPendingStorageToDelete(oldStoragePath);
      }
      setDraft((prev) => ({
        ...prev,
        customFontName: uploaded.name,
        customFontUrl: uploaded.url,
        customFontStoragePath: uploaded.storagePath,
        customFontFormat: uploaded.format,
      }));
      URL.revokeObjectURL(blobUrl);
      setPendingBlobUrl(null);
      setFontNotice({ kind: 'info', text: t.fontStorageSuccess });
    } catch (err) {
      setFontNotice({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Font upload failed.',
      });
    } finally {
      setUploadingFont(false);
    }
  };

  const handleRemoveCustomFont = async () => {
    if (pendingBlobUrl) {
      URL.revokeObjectURL(pendingBlobUrl);
      setPendingBlobUrl(null);
    }
    if (draft.customFontStoragePath) {
      setPendingStorageToDelete(draft.customFontStoragePath);
    }
    setDraft((prev) => ({
      ...prev,
      customFontName: '',
      customFontUrl: '',
      customFontStoragePath: '',
      customFontFormat: '',
    }));
    setFontNotice(null);
  };

  const hexToRgba = (hex: string, opacityPercent: number) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return hex;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacityPercent / 100})`;
  };

  const stageBg = draft.useCustomColors
    ? normalizeHex(draft.bgColor, '#ECECEF')
    : theme === 'dark'
    ? '#141418'
    : '#E5E5EA';

  const cardBg = draft.useCustomColors
    ? hexToRgba(normalizeHex(draft.cardColor, '#FFFFFF'), draft.glassOpacity)
    : theme === 'dark'
    ? hexToRgba('#1E1E23', draft.glassOpacity)
    : hexToRgba('#FFFFFF', draft.glassOpacity);

  const previewHeadingColor = draft.useCustomColors
    ? normalizeHex(draft.headingColor, '#0B0B0D')
    : theme === 'dark'
    ? '#F2F0F4'
    : '#0B0B0D';

  const previewSecondaryColor = draft.useCustomColors
    ? normalizeHex(draft.secondaryTextColor, '#5F5E64')
    : theme === 'dark'
    ? '#A8A6AE'
    : '#5F5E64';

  const activePreviewFont = draft.customFontUrl
    ? `"MemoriesCustomFont", "${draft.englishFont}", sans-serif`
    : language === 'ar'
    ? `"${draft.arabicFont}", sans-serif`
    : `"${draft.englishFont}", sans-serif`;

  const pageEase = getPageTransition(draft.transitionSpeed);

  const speedOptions: { id: TransitionSpeed; label: string }[] = [
    { id: 'calm', label: t.speedCalm },
    { id: 'natural', label: t.speedNatural },
    { id: 'brisk', label: t.speedBrisk },
  ];

  return (
    <div className="min-h-screen flex flex-col max-w-2xl mx-auto relative">
      {/* Sub-screen Contextual iOS Glass Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 ios-glass-header">
        <div className="flex items-center gap-1.5 min-w-0">
          <IosBackButton onClick={() => navigate('profile')} ariaLabel="Back to Profile" />
          <h1 className="text-title-lg truncate text-light-on-surface dark:text-dark-on-surface">
            {t.title}
          </h1>
        </div>
        {isOwnerAuthed ? (
          <button
            type="button"
            disabled={saving || uploadingFont}
            onClick={handleSave}
            className="px-4 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-60 ios-pressable shrink-0"
          >
            {saving ? t.saving : t.save}
          </button>
        ) : (
          <span className="px-3 py-1 rounded-full ios-glass-pill text-label-sm archive-secondary shrink-0">
            {COPY[language].profile.ownerBadge}
          </span>
        )}
      </header>

      <main className="flex-1 px-4 pt-4 pb-16 flex flex-col gap-5">
        {/* Save Toast */}
        <AnimatePresence>
          {toastMsg && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={pageEase}
              className="rounded-[16px] ios-glass-card bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-4 py-3 text-label-md flex items-center justify-between gap-2"
            >
              <span>{toastMsg}</span>
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                check_circle
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Owner-Only Protection Gate */}
        {!isOwnerAuthed && (
          <div className="rounded-[22px] ios-glass-card border-light-error/30 dark:border-dark-error/30 px-4 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span
                className="material-symbols-outlined text-[20px] text-light-error dark:text-dark-error shrink-0 mt-0.5"
                aria-hidden="true"
              >
                lock
              </span>
              <span className="text-body-md archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {t.ownerSyncHint}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isUserAuthed && (
                <button
                  type="button"
                  onClick={() => navigate('user-settings')}
                  className="px-3.5 min-h-[34px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md shrink-0 cursor-pointer ios-pressable"
                >
                  {COPY[language].profile.userSettingsTitle}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('owner-login')}
                className="px-3.5 min-h-[34px] rounded-full ios-glass-pill text-label-md text-light-on-surface dark:text-dark-on-surface shrink-0 cursor-pointer ios-pressable"
              >
                {t.ownerSignInBtn}
              </button>
            </div>
          </div>
        )}

        {/* Live iOS Glass Preview Card */}
        <section className="flex flex-col gap-2">
          <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.livePreview}
          </span>
          <div
            style={{ backgroundColor: stageBg }}
            className="relative overflow-hidden rounded-[26px] p-4 border border-white/30 dark:border-white/10 shadow-sm transition-colors"
          >
            {/* Subtle silver sheen behind preview card */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-white/45 via-transparent to-black/10 dark:from-white/10 dark:to-black/30 pointer-events-none"
            />

            <div
              style={{
                backgroundColor: cardBg,
                fontFamily: activePreviewFont,
                boxShadow: `inset 0 1px 0 rgba(255,255,255,${
                  0.25 + (draft.reflectionIntensity / 100) * 0.65
                }), 0 8px 22px -8px rgba(0,0,0,0.14)`,
                borderColor: `rgba(255,255,255,${0.2 + (draft.reflectionIntensity / 100) * 0.45})`,
              }}
              className="relative rounded-[20px] border p-4 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between">
                <span
                  style={{ color: previewHeadingColor }}
                  className="text-label-lg tracking-widest uppercase"
                >
                  {draft.appTitle || 'MEMORIES'}
                </span>
                <span style={{ color: previewSecondaryColor }} className="text-label-sm">
                  {t.previewTag}
                </span>
              </div>
              <div className="flex items-center gap-3 pt-0.5">
                <div className="w-11 h-11 rounded-full overflow-hidden shrink-0 border border-white/40">
                  <ArchiveImage src={resolvedAvatarUrl} alt="Preview avatar" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span style={{ color: previewHeadingColor }} className="text-title-md truncate">
                    {draft.displayName}
                  </span>
                  <span style={{ color: previewSecondaryColor }} className="text-label-sm truncate">
                    {draft.username} · {draft.location}
                  </span>
                </div>
              </div>
              <p
                style={{ fontSize: draft.baseFontSize, color: previewSecondaryColor }}
                className="leading-relaxed"
              >
                {draft.shortBio}
              </p>
            </div>
          </div>
        </section>

        {/* Isolated Personal Background for Signed-in Account */}
        <AccountWallpaperSection />

        {isOwnerAuthed && <BlockedUsersSection />}

        {/* Owner-Protected Configuration Controls */}
        <div
          className={`flex flex-col gap-5 ${
            !isOwnerAuthed ? 'pointer-events-none opacity-55 select-none' : ''
          }`}
          aria-disabled={!isOwnerAuthed}
        >
        {/* APPEARANCE SECTION */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.appearanceSection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-4">
            {/* Theme Presets */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => applyPreset('light')}
                className={`flex-1 py-2.5 rounded-[14px] bg-white/85 border text-light-on-surface text-label-md cursor-pointer ios-pressable ${
                  theme === 'light' && !draft.useCustomColors
                    ? 'border-light-primary ring-1 ring-light-primary'
                    : 'border-light-outline-variant/60'
                }`}
              >
                {t.lightMist}
              </button>
              <button
                type="button"
                onClick={() => applyPreset('dark')}
                className={`flex-1 py-2.5 rounded-[14px] bg-charcoal-veil/90 border text-silver-sheen text-label-md cursor-pointer ios-pressable ${
                  theme === 'dark' && !draft.useCustomColors
                    ? 'border-dark-primary ring-1 ring-dark-primary'
                    : 'border-dark-outline-variant/60'
                }`}
              >
                {t.obsidianDark}
              </button>
            </div>

            {/* Separate Background, Card Tint, Heading Color & Secondary Text Color with Pickers + HEX */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <ColorHexField
                label={t.bgColor}
                value={draft.bgColor}
                onChange={(hex) => setDraft((prev) => ({ ...prev, bgColor: hex, useCustomColors: true }))}
              />
              <ColorHexField
                label={t.cardColor}
                value={draft.cardColor}
                onChange={(hex) => setDraft((prev) => ({ ...prev, cardColor: hex, useCustomColors: true }))}
              />
              <ColorHexField
                label={t.headingColor}
                value={draft.headingColor}
                onChange={(hex) =>
                  setDraft((prev) => ({
                    ...prev,
                    headingColor: hex,
                    textColor: hex,
                    useCustomColors: true,
                  }))
                }
              />
              <ColorHexField
                label={t.secondaryTextColor}
                value={draft.secondaryTextColor}
                onChange={(hex) =>
                  setDraft((prev) => ({ ...prev, secondaryTextColor: hex, useCustomColors: true }))
                }
              />
            </div>

            {draft.useCustomColors && (
              <button
                type="button"
                onClick={() => applyPreset(theme)}
                className="self-start text-label-sm archive-secondary underline cursor-pointer"
              >
                {t.resetColors}
              </button>
            )}

            {/* Glass Opacity */}
            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-label-md">{t.glassOpacity}</span>
                <span className="text-label-sm archive-secondary tabular-nums">{draft.glassOpacity}%</span>
              </div>
              <input
                type="range"
                min={25}
                max={95}
                value={draft.glassOpacity}
                onChange={(e) => setDraft({ ...draft, glassOpacity: Number(e.target.value) })}
                className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>

            {/* Blur Strength */}
            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-label-md">{t.backdropBlur}</span>
                <span className="text-label-sm archive-secondary tabular-nums">{draft.backdropBlur}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={32}
                value={draft.backdropBlur}
                onChange={(e) => setDraft({ ...draft, backdropBlur: Number(e.target.value) })}
                className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>

            {/* Reflection Intensity */}
            <label className="flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-label-md">{t.reflectionIntensity}</span>
                <span className="text-label-sm archive-secondary tabular-nums">
                  {draft.reflectionIntensity}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={draft.reflectionIntensity}
                onChange={(e) =>
                  setDraft({ ...draft, reflectionIntensity: Number(e.target.value) })
                }
                className="w-full accent-light-primary dark:accent-dark-primary cursor-pointer"
              />
            </label>

            {/* Transition Speed */}
            <div className="flex flex-col gap-1.5">
              <span className="text-label-md">{t.transitionSpeed}</span>
              <div className="grid grid-cols-3 gap-2">
                {speedOptions.map((opt) => {
                  const active = draft.transitionSpeed === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraft({ ...draft, transitionSpeed: opt.id })}
                      className={`py-2 rounded-[12px] text-label-md cursor-pointer ios-pressable ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                          : 'ios-glass-pill text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* TYPOGRAPHY SECTION */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.typographySection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-4">
            {/* Custom Font Uploader */}
            <div className="rounded-[16px] ios-glass-pill p-3.5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-col">
                  <span className="text-title-md">
                    {draft.customFontName ? draft.customFontName : t.uploadFontBtn}
                  </span>
                  <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                    {draft.customFontUrl
                      ? `${t.fontActiveLabel} · ${(draft.customFontFormat || 'TTF').toUpperCase()}`
                      : t.fontHint}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    onChange={handleFontFileSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingFont}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-60 ios-pressable"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      upload_file
                    </span>
                    <span>{uploadingFont ? t.uploadingFont : t.uploadFontBtn}</span>
                  </button>
                  {draft.customFontUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveCustomFont}
                      className="px-3 min-h-[36px] rounded-full ios-glass-pill text-label-sm text-light-error dark:text-dark-error cursor-pointer ios-pressable"
                    >
                      {t.removeFontBtn}
                    </button>
                  )}
                </div>
              </div>

              {/* Instant Custom Font Specimen */}
              <div
                style={{ fontFamily: activePreviewFont }}
                className="rounded-[12px] bg-white/35 dark:bg-black/20 px-3.5 py-2.5 border border-white/25 dark:border-white/10 flex flex-col gap-1"
              >
                <p className="text-body-md">{t.fontPreviewSample}</p>
                <p dir="rtl" className="text-body-md text-right archive-secondary">
                  {t.fontPreviewArabic}
                </p>
              </div>

              {fontNotice && (
                <p
                  className={`text-label-sm ${
                    fontNotice.kind === 'error'
                      ? 'text-light-error dark:text-dark-error'
                      : 'archive-secondary text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {fontNotice.text}
                </p>
              )}
            </div>

            {/* Built-in Fallbacks & Base Size */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-label-md">{t.englishFont}</span>
                <select
                  value={draft.englishFont}
                  onChange={(e) =>
                    setDraft({ ...draft, englishFont: e.target.value as 'Inter' | 'DM Sans' })
                  }
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="Inter">Inter</option>
                  <option value="DM Sans">DM Sans</option>
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-label-md">{t.arabicFont}</span>
                <select
                  value={draft.arabicFont}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      arabicFont: e.target.value as 'IBM Plex Sans Arabic' | 'Noto Sans Arabic',
                    })
                  }
                  className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
                >
                  <option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option>
                  <option value="Noto Sans Arabic">Noto Sans Arabic</option>
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.baseFontSize}</span>
              <select
                value={draft.baseFontSize}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    baseFontSize: e.target.value as '14px' | '16px' | '18px',
                  })
                }
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="14px">Compact (14px)</option>
                <option value="16px">Editorial (16px)</option>
                <option value="18px">Large (18px)</option>
              </select>
            </label>
          </div>
        </section>

        {/* Profile Picture Management */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.avatarSection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-full overflow-hidden shrink-0 border border-white/45 dark:border-white/15 bg-light-surface-container dark:bg-dark-surface-container-high">
                <ArchiveImage src={resolvedAvatarUrl} alt={draft.displayName} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="archive-heading text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                  {draft.displayName}
                </span>
                <span className="text-label-sm archive-secondary text-light-on-surface-variant dark:text-dark-outline">
                  {t.avatarSubtitle}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAvatarModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md shrink-0 cursor-pointer ios-pressable"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                photo_camera
              </span>
              <span>{t.changeAvatarBtn}</span>
            </button>
          </div>
        </section>

        {/* App & Profile Identity */}
        <section className="flex flex-col gap-2">
          <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
            {t.identitySection}
          </h2>
          <div className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.appTitleLabel}</span>
              <input
                type="text"
                value={draft.appTitle}
                onChange={(e) => setDraft({ ...draft, appTitle: e.target.value })}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.displayNameLabel}</span>
              <input
                type="text"
                value={draft.displayName}
                onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.usernameLabel}</span>
              <input
                type="text"
                value={draft.username}
                onChange={(e) => setDraft({ ...draft, username: e.target.value })}
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-label-md">{t.bioLabel}</span>
              <textarea
                rows={2}
                value={draft.shortBio}
                onChange={(e) =>
                  setDraft({ ...draft, shortBio: e.target.value, bio: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-[12px] ios-glass-input text-body-md text-light-on-surface dark:text-dark-on-surface"
              />
            </label>
          </div>
        </section>
        </div>
      </main>

      <ProfileAvatarModal
        open={avatarModalOpen}
        onClose={() => setAvatarModalOpen(false)}
        onSaved={(kind) => {
          setToastMsg(
            kind === 'reset'
              ? COPY[language].avatarModal.resetToast
              : COPY[language].avatarModal.savedToast
          );
          window.setTimeout(() => setToastMsg(null), 3600);
        }}
      />
    </div>
  );
};
