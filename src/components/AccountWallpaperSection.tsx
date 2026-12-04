import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { COPY } from '../data/i18n';
import { WALLPAPER_GRADIENT_PRESETS } from '../services/chatFirestore';
import { ChatWallpaperMode } from '../types';
import { validateImageUploadStrict } from '../utils/fileValidation';

const SOLID_COLOR_SWATCHES = [
  '#ECECEF',
  '#E3E6EC',
  '#EAE4DE',
  '#DDE6E1',
  '#16171C',
  '#1F2430',
];

export const AccountWallpaperSection: React.FC = () => {
  const {
    language,
    isOwnerAuthed,
    isUserAuthed,
    isUserBanned,
    sitePolicy,
    accountWallpaper,
    updateMyAccountWallpaper,
  } = useApp();

  const t = COPY[language].accountWallpaper;
  const maxMb = isOwnerAuthed ? 15 : sitePolicy.maxUploadSizeMb;

  const [mode, setMode] = useState<ChatWallpaperMode>('default');
  const [color, setColor] = useState('#E3E6EC');
  const [gradient, setGradient] = useState(WALLPAPER_GRADIENT_PRESETS[0].css);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewBlobRef = useRef<string>('');
  const toastTimerRef = useRef<number | null>(null);

  // Sync saved Firestore account wallpaper state
  useEffect(() => {
    setMode(accountWallpaper?.mode || 'default');
    setColor(accountWallpaper?.color || '#E3E6EC');
    setGradient(accountWallpaper?.gradient || WALLPAPER_GRADIENT_PRESETS[0].css);
    if (!imageFile) {
      setImagePreviewUrl(accountWallpaper?.imageUrl || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    accountWallpaper?.mode,
    accountWallpaper?.color,
    accountWallpaper?.gradient,
    accountWallpaper?.imageUrl,
  ]);

  // Clean up ephemeral blob URLs and timers on unmount
  useEffect(() => {
    return () => {
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
      }
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  if ((!isOwnerAuthed && !isUserAuthed) || isUserBanned) {
    return null;
  }

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setSuccessMsg(null), 4000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const maxBytes = maxMb * 1024 * 1024;
    const check = await validateImageUploadStrict(file, maxBytes, { language });
    if (!check.ok) {
      setErrorMsg(check.message);
      setSuccessMsg(null);
      return;
    }

    if (previewBlobRef.current) {
      URL.revokeObjectURL(previewBlobRef.current);
    }
    const blobUrl = URL.createObjectURL(file);
    previewBlobRef.current = blobUrl;
    setImageFile(file);
    setImagePreviewUrl(blobUrl);
    setMode('image');
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSave = async () => {
    if (mode === 'image' && !imageFile && !accountWallpaper?.imageUrl) {
      setErrorMsg(t.pickImageError);
      return;
    }

    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await updateMyAccountWallpaper({
        mode,
        color,
        gradient,
        imageFile,
      });

      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = '';
      }
      setImageFile(null);
      showSuccess(mode === 'default' ? t.resetToast : t.savedToast);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : language === 'ar'
          ? 'تعذّر حفظ خلفية الحساب.'
          : 'Unable to save personal background.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await updateMyAccountWallpaper({ mode: 'default' });
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = '';
      }
      setImageFile(null);
      setImagePreviewUrl('');
      setMode('default');
      showSuccess(t.resetToast);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : language === 'ar'
          ? 'تعذّر إعادة الخلفية للافتراضية.'
          : 'Unable to reset background.'
      );
    } finally {
      setSaving(false);
    }
  };

  const previewBackdropStyle: React.CSSProperties | undefined =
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
      : undefined;

  const hasSavedCustomWallpaper =
    Boolean(accountWallpaper && accountWallpaper.mode !== 'default') || Boolean(imageFile);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-label-md text-light-on-surface-variant dark:text-dark-outline px-1">
        {t.sectionTitle}
      </h2>

      <div className="rounded-[22px] ios-glass-card p-4 flex flex-col gap-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-title-md text-light-on-surface dark:text-dark-on-surface">
            {t.cardTitle}
          </h3>
          <p className="text-label-sm archive-secondary leading-relaxed">{t.subtitle}</p>
        </div>

        {/* Live Isolated Personal Backdrop Preview */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] archive-secondary px-0.5">{t.previewLabel}</span>
          <div
            style={previewBackdropStyle}
            className="relative h-32 rounded-[18px] border border-white/40 dark:border-white/15 p-3.5 flex items-center justify-center overflow-hidden bg-light-surface-container dark:bg-dark-surface-container-high"
          >
            {mode === 'image' && imagePreviewUrl && (
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-white/30 dark:bg-black/40 pointer-events-none"
              />
            )}
            <div className="relative z-10 w-full max-w-xs rounded-[16px] ios-glass-card px-3.5 py-2.5 flex flex-col gap-0.5 shadow-sm">
              <span className="text-label-lg font-medium">{t.previewSampleTitle}</span>
              <span className="text-[11px] archive-secondary line-clamp-1">
                {t.previewSampleSub}
              </span>
            </div>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(
            [
              { id: 'default', label: t.modeDefault },
              { id: 'color', label: t.modeColor },
              { id: 'gradient', label: t.modeGradient },
              { id: 'image', label: t.modeImage },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={saving}
              onClick={() => {
                setMode(item.id);
                setErrorMsg(null);
              }}
              className={`py-2 px-2 rounded-[12px] text-label-sm font-medium cursor-pointer transition-colors disabled:opacity-55 ${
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
                className={`w-9 h-9 rounded-full border-2 cursor-pointer transition-transform ${
                  color.toUpperCase() === swatch
                    ? 'border-light-primary dark:border-dark-primary scale-110'
                    : 'border-white/55'
                }`}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value.toUpperCase())}
              aria-label={t.modeColor}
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
                className={`h-11 rounded-[12px] border-2 cursor-pointer transition-transform ${
                  gradient === preset.css
                    ? 'border-light-primary dark:border-dark-primary scale-105'
                    : 'border-white/45'
                }`}
              />
            ))}
          </div>
        )}

        {mode === 'image' && (
          <div className="flex flex-col gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp,.jfif"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={saving}
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-full ios-glass-pill text-label-md cursor-pointer ios-pressable inline-flex items-center justify-center gap-2 disabled:opacity-55"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                wallpaper
              </span>
              <span>{imagePreviewUrl ? t.changeImageBtn : t.chooseImageBtn}</span>
            </button>
            <span className="text-[11px] archive-secondary text-center">
              {t.imageHint} · {maxMb} MB
            </span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="rounded-[14px] bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 border border-emerald-500/30 px-3.5 py-2.5 text-label-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-[17px] shrink-0" aria-hidden="true">
              check_circle
            </span>
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-[14px] bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-3.5 py-2.5 text-label-sm">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="flex-1 py-2.5 px-4 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md cursor-pointer disabled:opacity-55 ios-pressable"
          >
            {saving ? t.savingBtn : t.applyBtn}
          </button>
          {hasSavedCustomWallpaper && (
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="py-2.5 px-4 rounded-full ios-glass-pill text-label-md text-light-error dark:text-dark-error cursor-pointer disabled:opacity-55 ios-pressable"
            >
              {t.resetBtn}
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
