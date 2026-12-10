import React, { useEffect, useState } from 'react';
import { HardDrive } from 'lucide-react';
import { useApp } from './AppContext';
import {
  hasAllFilesAccess,
  isNativeAndroid,
  onStoragePermissionChange,
  requestAllFilesAccess,
} from '../utils/androidNative';

export const AndroidStorageBanner: React.FC = () => {
  const { t } = useApp();
  const [native] = useState(() => isNativeAndroid());
  const [granted, setGranted] = useState(() => hasAllFilesAccess());

  useEffect(() => {
    if (!native) return;
    setGranted(hasAllFilesAccess());
    const unsub = onStoragePermissionChange((ok) => setGranted(ok));
    const onFocus = () => setGranted(hasAllFilesAccess());
    window.addEventListener('focus', onFocus);
    return () => {
      unsub();
      window.removeEventListener('focus', onFocus);
    };
  }, [native]);

  if (!native || granted) return null;

  return (
    <div
      className="glass-card glass-refract-rim flex items-center justify-between gap-3 px-4 py-3"
      style={{
        borderColor: 'color-mix(in srgb, var(--md-primary) 42%, var(--glass-border))',
      }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <HardDrive className="h-4 w-4 shrink-0" style={{ color: 'var(--md-primary)' }} />
        <span className="text-xs font-medium leading-snug">
          {t('androidStorageBanner')}
        </span>
      </div>
      <button
        type="button"
        onClick={() => requestAllFilesAccess()}
        className="m3-filled-btn shrink-0 !min-h-[36px] !py-1.5 !px-3.5 text-xs whitespace-nowrap"
      >
        {t('androidStorageGrantBtn')}
      </button>
    </div>
  );
};
