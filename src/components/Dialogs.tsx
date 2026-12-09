import React from 'react';
import { ExternalLink, File as FileIcon, Folder } from 'lucide-react';
import { useApp } from './AppContext';
import { XdvdfsListing } from '../engines/xdvdfs';
import { SwitchContainerEntry } from '../engines/switchTools';
import { formatBytes } from '../utils/format';

export const CreditsDialog: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { t } = useApp();
  if (!open) return null;

  const credits = [
    {
      title: 'MAME',
      subtitle: t('creditMame'),
      urls: ['https://mamedev.org'],
    },
    {
      title: 'UniPatcher (btimofeev)',
      subtitle: t('creditUniPatcher'),
      urls: ['https://github.com/btimofeev/UniPatcher'],
    },
    {
      title: 'NSZ (nicoboss)',
      subtitle: t('creditNsz'),
      urls: ['https://github.com/nicoboss/nsz'],
    },
    {
      title: 'xdelta (jmacd)',
      subtitle: t('creditXdelta'),
      urls: ['https://github.com/jmacd/xdelta'],
    },
    {
      title: 'zstd (Meta Platforms)',
      subtitle: t('creditZstd'),
      urls: ['https://github.com/facebook/zstd'],
    },
    {
      title: 'xdvdfs (antangelo)',
      subtitle: t('creditXdvdfs'),
      urls: ['https://github.com/antangelo/xdvdfs'],
    },
    {
      title: 'b3DS (b1k & DemonKingSwarn)',
      subtitle: t('creditB3ds'),
      urls: ['https://github.com/b1k/b3DS', 'https://github.com/DemonKingSwarn/b3DS'],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--glass-bg-elevated)',
          color: 'var(--md-on-surface)',
          borderColor: 'var(--glass-border)',
          boxShadow: 'inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)',
        }}
        className="tab-panel-animate flex max-h-[85vh] w-full max-w-lg flex-col rounded-3xl border backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b px-6 py-4" style={{ borderColor: 'var(--md-outline-variant)' }}>
          <h2 className="text-lg font-semibold">{t('creditsTitle')}</h2>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {credits.map((c) => (
            <div key={c.title} className="space-y-1">
              <div className="text-sm font-bold">{c.title}</div>
              <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs leading-relaxed">
                {c.subtitle}
              </p>
              <div className="flex flex-col gap-1 pt-0.5">
                {c.urls.map((u) => (
                  <a
                    key={u}
                    href={u}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--md-primary)' }}
                    className="inline-flex items-center gap-1 text-xs underline hover:opacity-80"
                  >
                    {u}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div
          className="flex justify-end border-t px-6 py-3"
          style={{ borderColor: 'var(--md-outline-variant)' }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{ color: 'var(--md-primary)' }}
            className="glass-press min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold hover:bg-white/10 cursor-pointer"
          >
            {t('btnClose')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const XboxContentsDialog: React.FC<{
  open: boolean;
  filename: string;
  listing: XdvdfsListing | null;
  onClose: () => void;
}> = ({ open, filename, listing, onClose }) => {
  const { t, locale } = useApp();
  if (!open || !listing) return null;

  const { info, entries } = listing;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--glass-bg-elevated)',
          color: 'var(--md-on-surface)',
          borderColor: 'var(--glass-border)',
          boxShadow: 'inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)',
        }}
        className="tab-panel-animate flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl border backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b px-6 py-4" style={{ borderColor: 'var(--md-outline-variant)' }}>
          <h2 className="truncate text-lg font-semibold">{filename}</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-1 text-xs tabular-nums">
            {t('xboxContentsSummary', {
              files: info.fileCount,
              dirs: info.dirCount,
              size: formatBytes(info.filesBytes, locale),
            })}
          </p>
        </div>
        <div className="flex-1 divide-y overflow-y-auto px-6 py-2" style={{ borderColor: 'var(--md-outline-variant)' }}>
          {entries.map((entry) => (
            <div
              key={entry.path}
              className="flex items-center justify-between gap-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                {entry.isDirectory ? (
                  <Folder className="h-4 w-4 shrink-0 opacity-75" />
                ) : (
                  <FileIcon className="h-4 w-4 shrink-0 opacity-75" />
                )}
                <span className="truncate font-mono-plex">{entry.path}</span>
              </div>
              {!entry.isDirectory && (
                <span
                  style={{ color: 'var(--md-on-surface-variant)' }}
                  className="shrink-0 font-mono-plex tabular-nums"
                >
                  {formatBytes(entry.size, locale)}
                </span>
              )}
            </div>
          ))}
        </div>
        <div
          className="flex justify-end border-t px-6 py-3"
          style={{ borderColor: 'var(--md-outline-variant)' }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{ color: 'var(--md-primary)' }}
            className="glass-press min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold hover:bg-white/10 cursor-pointer"
          >
            {t('btnClose')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const SwitchContentsDialog: React.FC<{
  open: boolean;
  filename: string;
  entries: SwitchContainerEntry[] | null;
  onClose: () => void;
}> = ({ open, filename, entries, onClose }) => {
  const { t, locale } = useApp();
  if (!open || !entries) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        style={{
          background: 'var(--glass-bg-elevated)',
          color: 'var(--md-on-surface)',
          borderColor: 'var(--glass-border)',
          boxShadow: 'inset 0 1px 0 0 var(--glass-specular), var(--glass-shadow)',
        }}
        className="tab-panel-animate flex max-h-[85vh] w-full max-w-xl flex-col rounded-3xl border backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b px-6 py-4" style={{ borderColor: 'var(--md-outline-variant)' }}>
          <h2 className="truncate text-lg font-semibold">{filename}</h2>
          <p style={{ color: 'var(--md-on-surface-variant)' }} className="mt-1 text-xs tabular-nums">
            {entries.length} entries
          </p>
        </div>
        <div className="flex-1 divide-y overflow-y-auto px-6 py-2" style={{ borderColor: 'var(--md-outline-variant)' }}>
          {entries.map((entry) => (
            <div
              key={`${entry.name}-${entry.offset}`}
              className="flex items-center justify-between gap-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <FileIcon className="h-4 w-4 shrink-0 opacity-75" />
                <span className="truncate font-mono-plex">{entry.name}</span>
              </div>
              <span
                style={{ color: 'var(--md-on-surface-variant)' }}
                className="shrink-0 font-mono-plex tabular-nums"
              >
                {formatBytes(entry.size, locale)}
              </span>
            </div>
          ))}
        </div>
        <div
          className="flex justify-end border-t px-6 py-3"
          style={{ borderColor: 'var(--md-outline-variant)' }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{ color: 'var(--md-primary)' }}
            className="glass-press min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold hover:bg-white/10 cursor-pointer"
          >
            {t('btnClose')}
          </button>
        </div>
      </div>
    </div>
  );
};
