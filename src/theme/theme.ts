export type ThemeFlavor = 'black' | 'white' | 'colorful';
export type PerformancePreset = 'weak' | 'mid' | 'high' | 'custom';
export type ChdProfile = 'fast';

export const SUPPORTED_LANGUAGES: Array<{ code: string; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'ja', label: '日本語' },
  { code: 'pt', label: 'Português (Brasil)' },
];

export interface AppSettings {
  languageCode: string | null;
  themeFlavor: ThemeFlavor;
  trimPadding: boolean;
  ignoreChecksum: boolean;
  performancePreset: PerformancePreset;
  parallelism: number;
  chdProfile: ChdProfile;
  chdCodecs: string;
  chdNumProcessors: number;
  chdHunkBytes: number;
  nszThreadCount: number;
  nszChunkSizeMB: number;
  nszParallel: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  languageCode: null,
  themeFlavor: 'colorful',
  trimPadding: true,
  ignoreChecksum: false,
  performancePreset: 'mid',
  parallelism: 2,
  chdProfile: 'fast',
  chdCodecs: 'cdlz,cdzl,cdfl',
  chdNumProcessors: 0,
  chdHunkBytes: 19584,
  nszThreadCount: 0,
  nszChunkSizeMB: 4,
  nszParallel: true,
};

const SETTINGS_STORAGE_KEY = 'finalrom_settings_v3';

export function loadSettings(): AppSettings {
  try {
    const raw =
      localStorage.getItem(SETTINGS_STORAGE_KEY) ??
      localStorage.getItem('finalrom_settings_v2');
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    const validFlavor: ThemeFlavor =
      parsed.themeFlavor === 'black' ||
      parsed.themeFlavor === 'white' ||
      parsed.themeFlavor === 'colorful'
        ? parsed.themeFlavor
        : DEFAULT_SETTINGS.themeFlavor;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      themeFlavor: validFlavor,
      chdProfile: 'fast',
      chdCodecs: 'cdlz,cdzl,cdfl',
      chdHunkBytes: 19584,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function resolveEffectiveTuning(settings: AppSettings) {
  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  const chdCodecs = 'cdlz,cdzl,cdfl';
  const chdHunkBytes = 19584;

  if (settings.performancePreset === 'weak') {
    return {
      parallelism: 1,
      chdCodecs,
      chdHunkBytes,
      chdNumProcessors: Math.max(1, Math.min(2, cores)),
      nszThreadCount: 2,
      nszChunkSizeMB: 2,
      nszParallel: false,
    };
  }
  if (settings.performancePreset === 'mid') {
    return {
      parallelism: Math.max(1, Math.min(4, Math.floor(cores / 2))),
      chdCodecs,
      chdHunkBytes,
      chdNumProcessors: 0,
      nszThreadCount: 0,
      nszChunkSizeMB: 4,
      nszParallel: true,
    };
  }
  if (settings.performancePreset === 'high') {
    return {
      parallelism: Math.max(2, Math.min(8, cores)),
      chdCodecs,
      chdHunkBytes,
      chdNumProcessors: 0,
      nszThreadCount: cores,
      nszChunkSizeMB: 8,
      nszParallel: true,
    };
  }
  return {
    parallelism: settings.parallelism,
    chdCodecs,
    chdHunkBytes,
    chdNumProcessors: settings.chdNumProcessors,
    nszThreadCount: settings.nszThreadCount,
    nszChunkSizeMB: settings.nszChunkSizeMB,
    nszParallel: settings.nszParallel,
  };
}

// ---------------------------------------------------------------------------
// 3 Curated iOS Liquid Glass Themes (Black, White, Colorful)
// ---------------------------------------------------------------------------

export function applyThemeToDocument(settings: AppSettings): ThemeFlavor {
  const flavor = settings.themeFlavor || 'colorful';
  const root = document.documentElement;

  root.setAttribute('data-theme', flavor);
  root.classList.toggle('dark', flavor !== 'white');

  if (flavor === 'black') {
    root.style.setProperty('--accent-rgb', '96, 165, 250');
    root.style.setProperty('--md-primary', '#60a5fa');
    root.style.setProperty('--md-on-primary', '#061124');
    root.style.setProperty('--md-primary-container', 'rgba(96, 165, 250, 0.22)');
    root.style.setProperty('--md-on-primary-container', '#dbeafe');
    root.style.setProperty('--md-secondary-container', 'rgba(255, 255, 255, 0.14)');
    root.style.setProperty('--md-on-secondary-container', '#f5f7fc');

    root.style.setProperty('--md-surface', '#040508');
    root.style.setProperty('--md-surface-container-low', 'rgba(18, 20, 27, 0.62)');
    root.style.setProperty('--md-surface-container', 'rgba(24, 27, 36, 0.70)');
    root.style.setProperty('--md-surface-container-high', 'rgba(33, 37, 48, 0.78)');
    root.style.setProperty('--md-surface-container-highest', 'rgba(44, 49, 63, 0.85)');

    root.style.setProperty('--glass-bg', 'rgba(16, 18, 25, 0.60)');
    root.style.setProperty('--glass-bg-elevated', 'rgba(28, 32, 43, 0.78)');
    root.style.setProperty('--glass-border', 'rgba(255, 255, 255, 0.15)');
    root.style.setProperty('--glass-specular', 'rgba(255, 255, 255, 0.25)');
    root.style.setProperty('--glass-shadow', '0 18px 44px -14px rgba(0, 0, 0, 0.82)');

    root.style.setProperty('--md-on-surface', '#f4f6fb');
    root.style.setProperty('--md-on-surface-variant', '#a4adc2');
    root.style.setProperty('--md-outline', 'rgba(255, 255, 255, 0.22)');
    root.style.setProperty('--md-outline-variant', 'rgba(255, 255, 255, 0.11)');
    root.style.setProperty('--md-error', '#ff6b6b');
    root.style.setProperty('--md-on-error', '#220202');
    root.style.setProperty('--md-success', '#4ade80');
    root.style.setProperty('--md-on-success', '#021e0c');
    root.style.setProperty('--md-warning', '#fbbf24');
    root.style.setProperty('--md-on-warning', '#1f1500');
  } else if (flavor === 'white') {
    root.style.setProperty('--accent-rgb', '10, 132, 255');
    root.style.setProperty('--md-primary', '#0a84ff');
    root.style.setProperty('--md-on-primary', '#ffffff');
    root.style.setProperty('--md-primary-container', 'rgba(10, 132, 255, 0.14)');
    root.style.setProperty('--md-on-primary-container', '#003875');
    root.style.setProperty('--md-secondary-container', 'rgba(255, 255, 255, 0.88)');
    root.style.setProperty('--md-on-secondary-container', '#0d1321');

    root.style.setProperty('--md-surface', '#eef2f9');
    root.style.setProperty('--md-surface-container-low', 'rgba(255, 255, 255, 0.65)');
    root.style.setProperty('--md-surface-container', 'rgba(255, 255, 255, 0.76)');
    root.style.setProperty('--md-surface-container-high', 'rgba(255, 255, 255, 0.88)');
    root.style.setProperty('--md-surface-container-highest', 'rgba(241, 245, 251, 0.94)');

    root.style.setProperty('--glass-bg', 'rgba(255, 255, 255, 0.62)');
    root.style.setProperty('--glass-bg-elevated', 'rgba(255, 255, 255, 0.86)');
    root.style.setProperty('--glass-border', 'rgba(255, 255, 255, 0.85)');
    root.style.setProperty('--glass-specular', 'rgba(255, 255, 255, 0.98)');
    root.style.setProperty('--glass-shadow', '0 16px 40px -14px rgba(15, 27, 60, 0.16)');

    root.style.setProperty('--md-on-surface', '#0e1320');
    root.style.setProperty('--md-on-surface-variant', '#4e5970');
    root.style.setProperty('--md-outline', 'rgba(15, 23, 42, 0.16)');
    root.style.setProperty('--md-outline-variant', 'rgba(15, 23, 42, 0.08)');
    root.style.setProperty('--md-error', '#d92d20');
    root.style.setProperty('--md-on-error', '#ffffff');
    root.style.setProperty('--md-success', '#15803d');
    root.style.setProperty('--md-on-success', '#ffffff');
    root.style.setProperty('--md-warning', '#d97706');
    root.style.setProperty('--md-on-warning', '#ffffff');
  } else {
    // Colorful: Vivid Aurora Chromatic Liquid Glass
    root.style.setProperty('--accent-rgb', '56, 189, 248');
    root.style.setProperty('--md-primary', '#38bdf8');
    root.style.setProperty('--md-on-primary', '#061527');
    root.style.setProperty('--md-primary-container', 'rgba(56, 189, 248, 0.24)');
    root.style.setProperty('--md-on-primary-container', '#ffffff');
    root.style.setProperty('--md-secondary-container', 'rgba(255, 255, 255, 0.22)');
    root.style.setProperty('--md-on-secondary-container', '#ffffff');

    root.style.setProperty('--md-surface', '#0d1026');
    root.style.setProperty('--md-surface-container-low', 'rgba(26, 30, 62, 0.44)');
    root.style.setProperty('--md-surface-container', 'rgba(32, 37, 74, 0.52)');
    root.style.setProperty('--md-surface-container-high', 'rgba(42, 48, 92, 0.64)');
    root.style.setProperty('--md-surface-container-highest', 'rgba(54, 61, 112, 0.74)');

    root.style.setProperty('--glass-bg', 'rgba(20, 24, 52, 0.46)');
    root.style.setProperty('--glass-bg-elevated', 'rgba(34, 40, 82, 0.66)');
    root.style.setProperty('--glass-border', 'rgba(255, 255, 255, 0.24)');
    root.style.setProperty('--glass-specular', 'rgba(255, 255, 255, 0.44)');
    root.style.setProperty('--glass-shadow', '0 20px 50px -12px rgba(7, 8, 28, 0.68)');

    root.style.setProperty('--md-on-surface', '#f8faff');
    root.style.setProperty('--md-on-surface-variant', '#cad4f5');
    root.style.setProperty('--md-outline', 'rgba(255, 255, 255, 0.28)');
    root.style.setProperty('--md-outline-variant', 'rgba(255, 255, 255, 0.16)');
    root.style.setProperty('--md-error', '#ff7b89');
    root.style.setProperty('--md-on-error', '#2a0207');
    root.style.setProperty('--md-success', '#4ade80');
    root.style.setProperty('--md-on-success', '#02200e');
    root.style.setProperty('--md-warning', '#fbbf24');
    root.style.setProperty('--md-on-warning', '#211400');
  }

  return flavor;
}
