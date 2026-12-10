import React, { useState } from 'react';
import {
  Disc,
  Gamepad2,
  Layers,
  Lock,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import { AppProvider, useApp } from './components/AppContext';
import { AndroidStorageBanner } from './components/AndroidStorageBanner';
import { ThreeDsTab } from './tabs/ThreeDsTab';
import { PatcherTab } from './tabs/PatcherTab';
import { ChdTab } from './tabs/ChdTab';
import { XboxTab } from './tabs/XboxTab';
import { SwitchTab } from './tabs/SwitchTab';
import { SettingsView } from './tabs/SettingsView';
import { ThemeFlavor } from './theme/theme';
import { syncSafeAreaFromNative, syncSystemBarsTheme } from './utils/androidNative';

type TabId = '3ds' | 'patcher' | 'chd' | 'xbox' | 'switch';

const THEME_OPTIONS: Array<{
  id: ThemeFlavor;
  labelKey: 'themeBlack' | 'themeWhite' | 'themeColorful';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'black', labelKey: 'themeBlack', icon: Moon },
  { id: 'white', labelKey: 'themeWhite', icon: Sun },
  { id: 'colorful', labelKey: 'themeColorful', icon: Sparkles },
];

const FinalRomShell: React.FC = () => {
  const { settings, updateSettings, themeFlavor, t } = useApp();
  const [activeTab, setActiveTab] = useState<TabId>('3ds');
  const [showSettings, setShowSettings] = useState(false);

  React.useEffect(() => {
    syncSafeAreaFromNative();
  }, []);

  React.useEffect(() => {
    syncSystemBarsTheme(themeFlavor === 'white');
  }, [themeFlavor]);

  const navItems: Array<{
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
  }> = [
    { id: '3ds', label: t('tabThreeDs'), icon: Lock },
    { id: 'patcher', label: t('tabPatcher'), icon: Wrench },
    { id: 'chd', label: t('tabChd'), icon: Disc },
    { id: 'xbox', label: t('tabXbox'), icon: Gamepad2 },
    { id: 'switch', label: t('tabSwitch'), icon: Layers },
  ];

  const shellContent = showSettings ? (
    <div className="relative z-10 flex h-full flex-col tab-panel-animate">
      <SettingsView onBack={() => setShowSettings(false)} />
    </div>
  ) : (
    <div className="relative z-10 flex h-full flex-col">
      {/* Floating Liquid Glass Header */}
      <header className="glass-floating-dock safe-top-header mx-3 flex h-14 shrink-0 items-center justify-between gap-2 rounded-full px-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 shadow-sm"
            style={{
              background:
                'linear-gradient(135deg, color-mix(in srgb, var(--md-primary) 90%, #fff 20%), var(--md-primary))',
              color: 'var(--md-on-primary)',
            }}
          >
            <Disc className="h-4 w-4" />
          </div>
          <h1 className="truncate text-base sm:text-lg font-semibold tracking-tight">
            {t('appTitle')}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Quick 3-Theme Switcher (Preto / Branco / Colorido) */}
          <div
            role="radiogroup"
            aria-label={t('themeMode')}
            className="glass-segmented flex items-center gap-0.5"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = themeFlavor === opt.id && settings.themeFlavor === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateSettings({ themeFlavor: opt.id })}
                  title={t(opt.labelKey)}
                  data-active={active}
                  className="glass-segment-btn inline-flex min-h-[34px] items-center gap-1.5 px-2.5 sm:px-3 py-1 text-xs font-medium cursor-pointer whitespace-nowrap"
                  style={{
                    color: active ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden md:inline">{t(opt.labelKey)}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowSettings(true)}
            title={t('settingsTitle')}
            aria-label={t('settingsTitle')}
            className="glass-press flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-transparent hover:border-[var(--glass-border)] hover:bg-[var(--glass-bg-elevated)] cursor-pointer"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Layout: Floating Desktop Glass Dock + Centered Content */}
      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="Primary"
          className="glass-floating-dock my-3 ml-3 hidden sm:flex w-[88px] shrink-0 flex-col items-center justify-center gap-2 rounded-[30px] p-2"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const selected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="glass-press flex min-h-[56px] w-full flex-col items-center justify-center gap-1 rounded-full px-1 py-2 text-[11px] font-medium cursor-pointer whitespace-nowrap"
                style={
                  selected
                    ? {
                        background: 'var(--glass-bg)',
                        border: '1px solid var(--glass-border)',
                        boxShadow:
                          'inset 0 1px 0 0 var(--glass-specular), 0 6px 18px -6px rgba(var(--accent-rgb), 0.38)',
                        color: 'var(--md-on-surface)',
                      }
                    : {
                        border: '1px solid transparent',
                        color: 'var(--md-on-surface-variant)',
                      }
                }
              >
                <Icon
                  className="h-5 w-5 transition-transform"
                  style={selected ? { color: 'var(--md-primary)' } : undefined}
                />
                <span className={selected ? 'font-semibold' : 'font-medium'}>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Centered Workspace Column (kept mounted to preserve ROM queues) */}
        <main className="flex min-h-0 flex-1 justify-center overflow-y-auto">
          <div className="h-full w-full max-w-4xl flex flex-col">
            <div className="px-4 pt-3 empty:hidden">
              <AndroidStorageBanner />
            </div>
            <div className={activeTab === '3ds' ? 'flex-1 min-h-0 tab-panel-animate' : 'hidden'}>
              <ThreeDsTab />
            </div>
            <div className={activeTab === 'patcher' ? 'flex-1 min-h-0 tab-panel-animate' : 'hidden'}>
              <PatcherTab />
            </div>
            <div className={activeTab === 'chd' ? 'flex-1 min-h-0 tab-panel-animate' : 'hidden'}>
              <ChdTab />
            </div>
            <div className={activeTab === 'xbox' ? 'flex-1 min-h-0 tab-panel-animate' : 'hidden'}>
              <XboxTab />
            </div>
            <div className={activeTab === 'switch' ? 'flex-1 min-h-0 tab-panel-animate' : 'hidden'}>
              <SwitchTab />
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Floating Pill Navigation Dock (larger icons + text without increasing bar height) */}
      <nav
        aria-label="Mobile Navigation"
        className="glass-floating-dock safe-bottom-dock mx-3 flex h-[58px] sm:hidden shrink-0 items-center justify-around gap-0.5 rounded-full px-1.5 py-1"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const selected = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className="glass-press flex h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-0.5 font-semibold cursor-pointer whitespace-nowrap"
              style={
                selected
                  ? {
                      background: 'var(--glass-bg)',
                      border: '1px solid var(--glass-border)',
                      boxShadow: 'inset 0 1px 0 0 var(--glass-specular)',
                      color: 'var(--md-on-surface)',
                    }
                  : {
                      border: '1px solid transparent',
                      color: 'var(--md-on-surface-variant)',
                    }
              }
            >
              <Icon
                className="h-[22px] w-[22px] shrink-0"
                style={selected ? { color: 'var(--md-primary)' } : undefined}
              />
              <span className="truncate max-w-full px-0.5 text-[12px] font-semibold leading-none tracking-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="liquid-canvas flex h-full flex-col" style={{ color: 'var(--md-on-surface)' }}>
      {/* SVG Refraction Filter for iOS Liquid Glass Specular Rims */}
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed h-0 w-0 opacity-0"
      >
        <defs>
          <filter id="liquid-glass-refract" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.012 0.018"
              numOctaves="2"
              seed="7"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="4"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* Ambient Drifting Depth Orbs (visible through frosted glass blur) */}
      <div className="liquid-orb liquid-orb-1" aria-hidden="true" />
      <div className="liquid-orb liquid-orb-2" aria-hidden="true" />
      <div className="liquid-orb liquid-orb-3" aria-hidden="true" />

      {shellContent}
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <FinalRomShell />
  </AppProvider>
);

export default App;
