import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { COPY } from '../../data/i18n';
import { getPageTransition, getSpringTransition } from '../../motionConfig';
import { WALLPAPER_GRADIENT_PRESETS } from '../../services/chatFirestore';
import { ChatWallpaperMode, UserChatState } from '../../types';
import { validateImageUploadStrict } from '../../utils/fileValidation';
import { IosNavIconButton } from '../IosNavIcons';

interface WallpaperModalProps {
  open: boolean;
  convId: string;
  currentState?: UserChatState;
  onClose: () => void;
  onSaved?: (kind: 'applied' | 'reset') => void;
}

const SOLID_COLOR_SWATCHES = [
  '#ECECEF',
  '#E3E6EC',
  '#EAE4DE',
  '#DDE6E1',
  '#16171C',
  '#1F2430',
];

export const WallpaperModal: React.FC<WallpaperModalProps> = ({
  open,
  convId,
  currentState,
  onClose,
  onSaved,
}) => {
  const { language, activeAppearance, isOwnerAuthed, sitePolicy, updateMyChatWallpaper } =
    useApp();

  const t = COPY[language].messages;
  const spring = getSpringTransition(activeAppearance.transitionSpeed);
  const fade = getPageTransition(activeAppearance.transitionSpeed);

  const [mode, setMode] = useState<ChatWallpaperMode>('default');
  const [color, setColor] = useState('#E3E6EC');
  const [gradient, setGradient] = useState(WALLPAPER_GRADIENT_PRESETS[0].css);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
    setMode(currentState?.wallpaperMode || 'default');
    setColor(currentState?.wallpaperColor || '#E3E6EC');
    setGradient(currentState?.wallpaperGradient || WALLPAPER_GRADIENT_PRESETS[0].css);
    setImageFile(null);
    setImagePreviewUrl(currentState?.wallpaperImageUrl || '');
    setErrorMsg(null);
  }, [open, currentState]);

  useEffect(() => {
    return () => {
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = '';
      }
    };
  }, []);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setImageFile(file);
    setImagePreviewUrl(nextBlob);
    setMode('image');
    setErrorMsg(null);
  };

  const handleApply = async () => {
    if (mode === 'image' && !imageFile && !currentState?.wallpaperImageUrl) {
      setErrorMsg(language === 'ar' ? 'اختر صورة أولاً.' : 'Choose a wallpaper image first.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await updateMyChatWallpaper(convId, {
        mode,
        color,
        gradient,
        imageFile,
      });
      onSaved?.('applied');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save wallpaper.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await updateMyChatWallpaper(convId, { mode: 'default' });
      onSaved?.('reset');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reset wallpaper.');
    } finally {
      setSaving(false);
    }
  };

  const previewStyle: React.CSSProperties =
    mode === 'color'
      ? { backgroundColor: color }
      : mode === 'gradient'
      ? { backgroundImage: gradient }
      : mode === 'image' && imagePreviewUrl
      ? {
          backgroundImage: `url("${imagePreviewUrl}")`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : {};

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t.wallpaperTitle}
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
              <h2 className="text-title-lg">{t.wallpaperTitle}</h2>
              <IosNavIconButton onClick={onClose} ariaLabel="Close">
                <span className="material-symbols-outlined text-[20px] opacity-75" aria-hidden="true">
                  close
                </span>
              </IosNavIconButton>
            </header>

            <p className="text-label-sm archive-secondary leading-relaxed">{t.wallpaperSubtitle}</p>

            {/* Live Isolated Wallpaper Preview */}
            <div
              style={previewStyle}
              className="h-32 rounded-[20px] border border-white/40 dark:border-white/15 p-3.5 flex flex-col justify-between overflow-hidden relative ios-glass-card"
            >
              <div className="self-start max-w-[70%] rounded-[16px] ios-glass-card px-3 py-1.5 text-label-md">
                {language === 'ar' ? 'معاينة خلفية المحادثة' : 'Conversation backdrop'}
              </div>
              <div className="self-end max-w-[70%] rounded-[16px] bg-light-primary/90 dark:bg-dark-primary/90 text-light-on-primary dark:text-dark-on-primary px-3 py-1.5 text-label-md">
                {language === 'ar' ? 'مرئية في حسابك فقط' : 'Visible only to you'}
              </div>
            </div>

            {/* Mode Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'default', label: t.wallpaperDefault },
                  { id: 'color', label: t.wallpaperColor },
                  { id: 'gradient', label: t.wallpaperGradient },
                  { id: 'image', label: t.wallpaperImage },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`py-2 px-2 rounded-[12px] text-[11px] font-medium cursor-pointer transition-colors ${
                    mode === item.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'ios-glass-pill'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {mode === 'color' && (
              <div className="flex flex-wrap items-center gap-2.5">
                {SOLID_COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    aria-label={swatch}
                    onClick={() => setColor(swatch)}
                    style={{ backgroundColor: swatch }}
                    className={`w-9 h-9 rounded-full border-2 cursor-pointer ${
                      color.toUpperCase() === swatch
                        ? 'border-light-primary dark:border-dark-primary scale-110'
                        : 'border-white/50'
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value.toUpperCase())}
                  className="w-9 h-9 rounded-full border-0 bg-transparent cursor-pointer"
                />
              </div>
            )}

            {mode === 'gradient' && (
              <div className="grid grid-cols-5 gap-2">
                {WALLPAPER_GRADIENT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    title={language === 'ar' ? preset.labelAr : preset.labelEn}
                    onClick={() => setGradient(preset.css)}
                    style={{ backgroundImage: preset.css }}
                    className={`h-11 rounded-[12px] border-2 cursor-pointer ${
                      gradient === preset.css
                        ? 'border-light-primary dark:border-dark-primary scale-105'
                        : 'border-white/45'
                    }`}
                  />
                ))}
              </div>
            )}

            {mode === 'image' && (
              <div className="flex flex-col gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
                  onChange={handleFilePick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full py-2.5 rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable inline-flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    wallpaper
                  </span>
                  <span>{t.wallpaperUploadBtn}</span>
                </button>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-[12px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2 text-label-sm">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleApply}
                className="w-full py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-lg cursor-pointer disabled:opacity-55 ios-pressable"
              >
                {saving ? COPY[language].userSettings.saving : t.wallpaperApplyBtn}
              </button>
              {currentState && currentState.wallpaperMode !== 'default' && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleReset}
                  className="w-full py-2 rounded-full text-label-md text-light-error dark:text-dark-error cursor-pointer"
                >
                  {t.wallpaperResetBtn}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
