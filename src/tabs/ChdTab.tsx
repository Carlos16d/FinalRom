import React, { useRef, useState } from 'react';
import { Archive, Disc, Film, Gamepad2, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../components/AppContext';
import { DragDropZone } from '../components/DragDropZone';
import { ChdInspection, inspectChdFile } from '../engines/chdInspect';
import { formatBytes, getExtension } from '../utils/format';

type ChdAction = 'create' | 'extract';
type DiscChoice = 'auto' | 'cd' | 'dvd';

interface QueuedChdFile {
  id: string;
  file: File;
  info?: ChdInspection;
}

export const ChdTab: React.FC = () => {
  const { locale, t, showError, showWarning } = useApp();

  const [action, setAction] = useState<ChdAction>('create');
  const [discChoice, setDiscChoice] = useState<DiscChoice>('auto');
  const [queue, setQueue] = useState<QueuedChdFile[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isValidForAction = (name: string) => {
    const ext = getExtension(name);
    if (action === 'create') return ext === 'cue' || ext === 'gdi' || ext === 'iso';
    return ext === 'chd';
  };

  const addFiles = (files: File[]) => {
    const valid = files.filter((f) => isValidForAction(f.name));
    if (valid.length === 0) {
      if (action === 'create' && files.some((f) => getExtension(f.name) === 'bin')) {
        showWarning(t('chdBinNeedsCue'));
      } else if (files.length > 0) {
        showError(t('errInvalidFileType'));
      }
      return;
    }

    const newItems: QueuedChdFile[] = [];
    setQueue((prev) => {
      const existing = new Set(prev.map((q) => `${q.file.name}:${q.file.size}`));
      for (const f of valid) {
        const key = `${f.name}:${f.size}`;
        if (!existing.has(key)) {
          existing.add(key);
          newItems.push({ id: `${key}-${Math.random().toString(36).slice(2)}`, file: f });
        }
      }
      return [...prev, ...newItems];
    });

    for (const item of newItems) {
      inspectChdFile(item.file).then((info) => {
        setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, info } : q)));
      });
    }
  };

  const effectiveDvd = (item: QueuedChdFile) => {
    if (getExtension(item.file.name) !== 'iso') return false;
    if (discChoice === 'cd') return false;
    if (discChoice === 'dvd') return true;
    return item.info?.isDvd ?? false;
  };

  const subtitleFor = (item: QueuedChdFile): string => {
    const info = item.info;
    if (!info) return formatBytes(item.file.size, locale);
    const parts: string[] = [];
    if (action === 'create') {
      if (info.isXbox) parts.push(t('chdDiscTypeXbox'));
      else parts.push(effectiveDvd(item) ? t('chdDiscTypeDvd') : t('chdDiscTypeCd'));
      if (info.trackCount && info.trackCount > 0) parts.push(`${info.trackCount} track(s)`);
    } else {
      if (info.chdVersion) parts.push(`CHD v${info.chdVersion}`);
      parts.push(info.isDvd ? t('chdDiscTypeDvd') : t('chdDiscTypeCd'));
      if (info.codecs && info.codecs.length > 0) parts.push(info.codecs.join(', '));
      if (info.logicalBytes) parts.push(`Uncompressed: ${formatBytes(info.logicalBytes, locale)}`);
    }
    if (info.bytes > 0) parts.push(formatBytes(info.bytes, locale));
    return parts.join(' · ');
  };

  return (
    <DragDropZone
      hintText={action === 'create' ? t('chdCreateHint') : t('chdExtractHint')}
      onFilesDropped={addFiles}
      className="flex h-full flex-col"
    >
      <div className="flex flex-1 flex-col gap-3.5 p-4">
        {/* Create / Extract Liquid Segmented Control */}
        <div className="glass-segmented grid grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setAction('create');
              setQueue([]);
            }}
            data-active={action === 'create'}
            style={{
              color: action === 'create' ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
            }}
            className="glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            {t('chdCreate')}
          </button>
          <button
            type="button"
            onClick={() => {
              setAction('extract');
              setQueue([]);
            }}
            data-active={action === 'extract'}
            style={{
              color: action === 'extract' ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
            }}
            className="glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            {t('chdExtract')}
          </button>
        </div>

        {/* Create options — Disc Type + Fixed Profile 2 note (no profile picker) */}
        {action === 'create' && (
          <div className="glass-card glass-refract-rim space-y-2.5 p-4">
            <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
              {t('chdDiscType')}
            </div>
            <div className="glass-segmented grid grid-cols-3">
              {(['auto', 'cd', 'dvd'] as DiscChoice[]).map((choice) => (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setDiscChoice(choice)}
                  data-active={discChoice === choice}
                  style={{
                    color:
                      discChoice === choice
                        ? 'var(--md-on-surface)'
                        : 'var(--md-on-surface-variant)',
                  }}
                  className="glass-segment-btn min-h-[36px] py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  {choice === 'auto'
                    ? t('chdDiscTypeAuto')
                    : choice === 'cd'
                      ? t('chdDiscTypeCd')
                      : t('chdDiscTypeDvd')}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Queue controls */}
        <div className="flex justify-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={action === 'create' ? '.cue,.gdi,.iso,.bin' : '.chd'}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(Array.from(e.target.files));
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="m3-filled-btn"
          >
            <Plus className="h-4 w-4" />
            {t('btnBrowse')}
          </button>
          <button
            type="button"
            disabled={queue.length === 0}
            onClick={() => setQueue([])}
            className="m3-outlined-btn"
          >
            {t('btnClearQueue')}
          </button>
        </div>

        {/* Queue list */}
        <div className="m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[160px]">
          {queue.length === 0 ? (
            <div
              className="flex h-full min-h-[150px] flex-col items-center justify-center gap-2 p-4 text-center"
              style={{ color: 'var(--md-on-surface-variant)' }}
            >
              {action === 'create' ? (
                <Disc className="h-11 w-11 opacity-55" />
              ) : (
                <Archive className="h-11 w-11 opacity-55" />
              )}
              <p className="text-sm">
                {action === 'create' ? t('chdEmptyCreate') : t('chdEmptyExtract')}
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--md-outline-variant)' }}>
              {queue.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    {item.info?.isXbox ? (
                      <Gamepad2 className="h-5 w-5 shrink-0 opacity-80" />
                    ) : action === 'extract' ? (
                      <Archive className="h-5 w-5 shrink-0 opacity-80" />
                    ) : effectiveDvd(item) ? (
                      <Film className="h-5 w-5 shrink-0 opacity-80" />
                    ) : (
                      <Disc className="h-5 w-5 shrink-0 opacity-80" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.file.name}</p>
                      <p
                        className="text-xs tabular-nums"
                        style={{ color: 'var(--md-on-surface-variant)' }}
                      >
                        {subtitleFor(item)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQueue((prev) => prev.filter((_, i) => i !== idx))}
                    className="glass-press flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer"
                    title={t('btnRemove')}
                    aria-label={t('btnRemove')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex justify-center pb-2">
          <button
            type="button"
            disabled={queue.length === 0}
            onClick={() => showError(t('chdErrLibUnavailable'))}
            className="m3-filled-btn"
          >
            {action === 'create' ? t('btnCreate') : t('btnExtract')}
          </button>
        </div>
      </div>
    </DragDropZone>
  );
};
