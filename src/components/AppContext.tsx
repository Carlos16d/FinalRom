import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Download, X } from 'lucide-react';
import {
  AppSettings,
  applyThemeToDocument,
  loadSettings,
  saveSettings,
  ThemeFlavor,
} from '../theme/theme';
import { resolveLocale, translate, TranslationKey } from '../i18n/translations';
import { downloadBlob } from '../utils/format';

export type SnackbarKind = 'info' | 'saved' | 'warning' | 'error';

export interface SnackbarItem {
  id: number;
  kind: SnackbarKind;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface AppContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  locale: string;
  themeFlavor: ThemeFlavor;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  showInfo: (message: string) => void;
  showWarning: (message: string) => void;
  showError: (message: string) => void;
  showSaved: (filename: string, blob?: Blob, trailing?: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

let snackId = 1;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [themeFlavor, setThemeFlavor] = useState<ThemeFlavor>(() =>
    applyThemeToDocument(loadSettings()),
  );
  const [snacks, setSnacks] = useState<SnackbarItem[]>([]);

  const locale = useMemo(() => resolveLocale(settings.languageCode), [settings.languageCode]);

  useEffect(() => {
    saveSettings(settings);
    setThemeFlavor(applyThemeToDocument(settings));
  }, [settings]);

  useEffect(() => {
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = locale;
  }, [locale]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale],
  );

  const pushSnack = useCallback((item: Omit<SnackbarItem, 'id'>, durationMs = 5000) => {
    const id = snackId++;
    setSnacks((prev) => [...prev.slice(-2), { ...item, id }]);
    setTimeout(() => {
      setSnacks((prev) => prev.filter((s) => s.id !== id));
    }, durationMs);
  }, []);

  const showInfo = useCallback(
    (message: string) => pushSnack({ kind: 'info', message }, 5000),
    [pushSnack],
  );

  const showWarning = useCallback(
    (message: string) => pushSnack({ kind: 'warning', message }, 5500),
    [pushSnack],
  );

  const showError = useCallback(
    (message: string) => pushSnack({ kind: 'error', message }, 9000),
    [pushSnack],
  );

  const showSaved = useCallback(
    (filename: string, blob?: Blob, trailing?: string) => {
      const base = t('savedToFile', { name: filename });
      const msg = trailing ? `${base} (${trailing})` : base;
      pushSnack(
        {
          kind: 'saved',
          message: msg,
          actionLabel: blob ? t('btnDownload') : undefined,
          onAction: blob ? () => downloadBlob(blob, filename) : undefined,
        },
        6500,
      );
    },
    [pushSnack, t],
  );

  const dismissSnack = (id: number) => {
    setSnacks((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        settings,
        updateSettings,
        locale,
        themeFlavor,
        t,
        showInfo,
        showWarning,
        showError,
        showSaved,
      }}
    >
      {children}

      {/* Floating iOS Liquid Glass Snackbars */}
      <div className="safe-snackbar-container pointer-events-none fixed left-0 right-0 z-50 flex flex-col items-center gap-2 px-4">
        {snacks.map((s) => {
          const isAlert = s.kind === 'error' || s.kind === 'warning';
          const style: React.CSSProperties = isAlert
            ? {
                background:
                  s.kind === 'error'
                    ? 'color-mix(in srgb, var(--md-error) 88%, rgba(16,18,28,0.6))'
                    : 'color-mix(in srgb, var(--md-warning) 90%, rgba(16,18,28,0.4))',
                color: s.kind === 'error' ? 'var(--md-on-error)' : 'var(--md-on-warning)',
                borderColor: 'rgba(255, 255, 255, 0.25)',
              }
            : {
                background: 'var(--glass-bg-elevated)',
                color: 'var(--md-on-surface)',
                borderColor: 'var(--glass-border)',
                boxShadow:
                  'inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)',
              };

          return (
            <div
              key={s.id}
              style={style}
              className="tab-panel-animate pointer-events-auto flex max-w-xl items-center gap-3 rounded-2xl border px-4 py-3 text-sm font-medium backdrop-blur-2xl"
            >
              <span className="flex-1 select-text break-words">{s.message}</span>
              {s.actionLabel && s.onAction && (
                <button
                  type="button"
                  onClick={s.onAction}
                  className="glass-press inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3 py-1 text-xs font-semibold hover:bg-white/25 cursor-pointer whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  {s.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissSnack(s.id)}
                className="glass-press flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full opacity-80 hover:opacity-100 cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
