import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  HardDrive,
  Info,
  Minus,
  Moon,
  Plus,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  hasAllFilesAccess,
  isNativeAndroid,
  onStoragePermissionChange,
  requestAllFilesAccess,
} from '../utils/androidNative';
import { useApp } from '../components/AppContext';
import { CreditsDialog } from '../components/Dialogs';
import {
  PerformancePreset,
  resolveEffectiveTuning,
  SUPPORTED_LANGUAGES,
  ThemeFlavor,
} from '../theme/theme';

declare const __APP_VERSION__: string | undefined;

const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.0';

const THEME_CARDS: Array<{
  id: ThemeFlavor;
  labelKey: 'themeBlack' | 'themeWhite' | 'themeColorful';
  icon: React.ComponentType<{ className?: string }>;
  previewBg: string;
  previewText: string;
}> = [
  {
    id: 'black',
    labelKey: 'themeBlack',
    icon: Moon,
    previewBg: 'linear-gradient(135deg, #06070b 0%, #141724 100%)',
    previewText: '#f4f6fb',
  },
  {
    id: 'white',
    labelKey: 'themeWhite',
    icon: Sun,
    previewBg: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f5 100%)',
    previewText: '#0e1320',
  },
  {
    id: 'colorful',
    labelKey: 'themeColorful',
    icon: Sparkles,
    previewBg: 'linear-gradient(135deg, #1d2b64 0%, #7c3aed 52%, #ec4899 100%)',
    previewText: '#ffffff',
  },
];

export const SettingsView: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { settings, updateSettings, t, showInfo } = useApp();
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [nativeAndroid] = useState(() => isNativeAndroid());
  const [storageGranted, setStorageGranted] = useState(() => hasAllFilesAccess());

  useEffect(() => {
    if (!nativeAndroid) return;
    setStorageGranted(hasAllFilesAccess());
    const unsub = onStoragePermissionChange((ok) => setStorageGranted(ok));
    const onFocus = () => setStorageGranted(hasAllFilesAccess());
    window.addEventListener('focus', onFocus);
    return () => {
      unsub();
      window.removeEventListener('focus', onFocus);
    };
  }, [nativeAndroid]);

  const effective = resolveEffectiveTuning(settings);
  const tuningLocked = settings.performancePreset !== 'custom';
  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 16;

  const presetDesc = (p: PerformancePreset) => {
    switch (p) {
      case 'weak':
        return t('presetWeakDesc');
      case 'mid':
        return t('presetMidDesc');
      case 'high':
        return t('presetHighDesc');
      case 'custom':
        return t('presetCustomDesc');
    }
  };

  const handleClearCache = () => {
    localStorage.removeItem('finalrom_3ds_keys_text_v1');
    localStorage.removeItem('finalrom_3ds_keys_name_v1');
    localStorage.removeItem('finalrom_switch_keys_text_v1');
    localStorage.removeItem('finalrom_switch_keys_name_v1');
    window.dispatchEvent(new Event('finalrom-cache-cleared'));
    showInfo(t('cacheCleared'));
  };

  return (
    <div className="flex h-full flex-col">
      <header className="glass-floating-dock safe-top-header mx-3 flex h-14 shrink-0 items-center gap-3 rounded-full px-3">
        <button
          type="button"
          onClick={onBack}
          className="glass-press flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-transparent hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg)] cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-semibold tracking-tight">{t('settingsTitle')}</h1>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-5 p-4 pb-[calc(var(--safe-bottom,0px)+40px)]">
          {/* Appearance & Language (3 themes only, no accent color picker) */}
          <section className="glass-card glass-refract-rim space-y-4 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide opacity-80">
              {t('settingsGroupAppearance')}
            </h2>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{t('language')}</span>
              <select
                value={settings.languageCode ?? ''}
                onChange={(e) =>
                  updateSettings({
                    languageCode: e.target.value === '' ? null : e.target.value,
                  })
                }
                style={{
                  background: 'var(--glass-bg-elevated)',
                  color: 'var(--md-on-surface)',
                  borderColor: 'var(--glass-border)',
                }}
                className="min-h-[40px] w-52 rounded-full border px-4 py-2 text-sm outline-none cursor-pointer"
              >
                <option value="">{t('languageSystem')}</option>
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 3 Curated Glass Themes */}
            <div className="space-y-2">
              <span className="text-sm font-medium">{t('themeMode')}</span>
              <div className="grid grid-cols-3 gap-3 pt-1">
                {THEME_CARDS.map((card) => {
                  const Icon = card.icon;
                  const active = settings.themeFlavor === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => updateSettings({ themeFlavor: card.id })}
                      className="glass-press flex flex-col items-center gap-2 rounded-3xl border p-3.5 text-xs font-semibold cursor-pointer"
                      style={{
                        background: card.previewBg,
                        color: card.previewText,
                        borderColor: active ? 'var(--md-primary)' : 'var(--glass-border)',
                        boxShadow: active
                          ? '0 0 0 2px var(--md-primary), 0 10px 24px -8px rgba(var(--accent-rgb), 0.45)'
                          : 'inset 0 1px 0 0 rgba(255,255,255,0.22)',
                      }}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="whitespace-nowrap">{t(card.labelKey)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Performance */}
          <section className="glass-card glass-refract-rim space-y-3 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide opacity-80">
              {t('settingsGroupPerformance')}
            </h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1">
                <div className="text-sm font-medium">{t('performancePresetTitle')}</div>
                <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {settings.performancePreset === 'custom'
                    ? t('performanceCustomNote')
                    : `${presetDesc(settings.performancePreset)} ${t('performanceAutoNote')}`}
                </p>
              </div>
              <select
                value={settings.performancePreset}
                onChange={(e) =>
                  updateSettings({ performancePreset: e.target.value as PerformancePreset })
                }
                style={{
                  background: 'var(--glass-bg-elevated)',
                  color: 'var(--md-on-surface)',
                  borderColor: 'var(--glass-border)',
                }}
                className="min-h-[40px] w-52 shrink-0 rounded-full border px-4 py-2 text-sm outline-none cursor-pointer"
              >
                <option value="weak">{t('presetWeak')}</option>
                <option value="mid">{t('presetMid')}</option>
                <option value="high">{t('presetHigh')}</option>
                <option value="custom">{t('presetCustom')}</option>
              </select>
            </div>
          </section>

          {/* 3DS Options */}
          <section className="glass-card glass-refract-rim space-y-4 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide opacity-80">
              {t('settingsGroup3ds')}
            </h2>

            <div
              className={`flex items-center justify-between gap-4 ${
                tuningLocked ? 'pointer-events-none opacity-45' : ''
              }`}
            >
              <div>
                <div className="text-sm font-medium">{t('parallelism')}</div>
                <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {effective.parallelism} {t('parallelismDesc').toLowerCase()}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={settings.parallelism <= 1}
                  onClick={() => updateSettings({ parallelism: settings.parallelism - 1 })}
                  className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-6 text-center text-sm font-semibold tabular-nums">
                  {effective.parallelism}
                </span>
                <button
                  type="button"
                  disabled={settings.parallelism >= 16}
                  onClick={() => updateSettings({ parallelism: settings.parallelism + 1 })}
                  className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium">{t('trimPadding')}</div>
                <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {t('trimPaddingDesc')}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.trimPadding}
                onChange={(e) => updateSettings({ trimPadding: e.target.checked })}
                className="h-5 w-5 accent-[var(--md-primary)] cursor-pointer"
              />
            </label>
          </section>

          {/* Patcher Options */}
          <section className="glass-card glass-refract-rim space-y-3 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide opacity-80">
              {t('settingsGroupPatcher')}
            </h2>
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium">{t('ignoreChecksum')}</div>
                <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {t('ignoreChecksumSubtitle')}
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.ignoreChecksum}
                onChange={(e) => updateSettings({ ignoreChecksum: e.target.checked })}
                className="h-5 w-5 accent-[var(--md-primary)] cursor-pointer"
              />
            </label>
          </section>

          {/* CHD Options (Fixed Profile 2 + CPU threads) */}
          <section className="glass-card glass-refract-rim space-y-3 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide opacity-80">
              {t('settingsGroupChd')}
            </h2>

            <div
              className={`flex items-center justify-between gap-4 pt-1 ${
                tuningLocked ? 'pointer-events-none opacity-45' : ''
              }`}
            >
              <div>
                <div className="text-sm font-medium">{t('chdThreadsTitle')}</div>
                <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {effective.chdNumProcessors === 0
                    ? t('chdThreadsAll')
                    : t('chdThreadsCount', { count: effective.chdNumProcessors })}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={settings.chdNumProcessors <= 0}
                  onClick={() =>
                    updateSettings({ chdNumProcessors: settings.chdNumProcessors - 1 })
                  }
                  className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                  {effective.chdNumProcessors === 0 ? t('settingsAll') : effective.chdNumProcessors}
                </span>
                <button
                  type="button"
                  disabled={settings.chdNumProcessors >= cores}
                  onClick={() =>
                    updateSettings({ chdNumProcessors: settings.chdNumProcessors + 1 })
                  }
                  className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] disabled:opacity-30 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>

          {/* System & About */}
          <section className="glass-card glass-refract-rim space-y-2 p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide opacity-80">
              {t('settingsGroupSystem')}
            </h2>

            {nativeAndroid && (
              <div className="flex min-h-[52px] items-center justify-between gap-3 rounded-2xl px-3 py-2">
                <div className="flex min-w-0 items-center gap-3">
                  <HardDrive
                    className="h-5 w-5 shrink-0"
                    style={{ color: storageGranted ? 'var(--md-success)' : 'var(--md-primary)' }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-medium">{t('androidStorageTitle')}</div>
                    <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                      {storageGranted ? t('androidStorageGranted') : t('androidStorageDesc')}
                    </div>
                  </div>
                </div>
                {storageGranted ? (
                  <CheckCircle2 className="h-5 w-5 shrink-0" style={{ color: 'var(--md-success)' }} />
                ) : (
                  <button
                    type="button"
                    onClick={() => requestAllFilesAccess()}
                    className="m3-filled-btn shrink-0 !min-h-[36px] !py-1.5 !px-3.5 text-xs whitespace-nowrap"
                  >
                    {t('androidStorageGrantBtn')}
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleClearCache}
              className="glass-press flex min-h-[48px] w-full items-center justify-between rounded-2xl px-3 py-2 text-left hover:bg-[var(--glass-bg-elevated)] cursor-pointer"
            >
              <div>
                <div className="text-sm font-medium">{t('clearCache')}</div>
                <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {t('clearCacheSubtitle')}
                </div>
              </div>
              <Sparkles className="h-5 w-5 opacity-75" />
            </button>

            <button
              type="button"
              onClick={() => setCreditsOpen(true)}
              className="glass-press flex min-h-[48px] w-full items-center justify-between rounded-2xl px-3 py-2 text-left hover:bg-[var(--glass-bg-elevated)] cursor-pointer"
            >
              <div>
                <div className="text-sm font-medium">{t('creditsTitle')}</div>
                <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {t('creditsSubtitle')}
                </div>
              </div>
              <Info className="h-5 w-5 opacity-75" />
            </button>

            <div className="flex flex-col items-center gap-1 pt-4 text-center">
              <div className="text-base font-bold">Yasome</div>
              <div className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                {t('versionLabel', { version: APP_VERSION })}
              </div>
              <a
                href="https://github.com/Yasome/FinalRom"
                target="_blank"
                rel="noreferrer"
                className="glass-press mt-1 inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium hover:bg-[var(--glass-bg-elevated)]"
                style={{ color: 'var(--md-primary)' }}
              >
                GitHub
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>
        </div>
      </div>

      <CreditsDialog open={creditsOpen} onClose={() => setCreditsOpen(false)} />
    </div>
  );
};
