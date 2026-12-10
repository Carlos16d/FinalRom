import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Disc,
  Download,
  Film,
  Gamepad2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../components/AppContext';
import { DragDropZone } from '../components/DragDropZone';
import { createChd, extractChd } from '../engines/chd';
import { ChdInspection, inspectChdFile } from '../engines/chdInspect';
import { resolveEffectiveTuning } from '../theme/theme';
import {
  inspectNativeFile,
  isNativeAndroid,
  pickNativeFiles,
  runNativeChdJob,
} from '../utils/androidNative';
import { downloadBlobAsync, formatBytes, getExtension, getStem } from '../utils/format';

type ChdAction = 'create' | 'extract';
type DiscChoice = 'auto' | 'cd' | 'dvd';
type QueueStatus = 'idle' | 'running' | 'success' | 'failure';

type ChdSource =
  | { kind: 'web'; file: File; companionBins?: File[] }
  | { kind: 'native'; uri: string };

interface QueuedChdItem {
  id: string;
  name: string;
  size: number;
  source: ChdSource;
  info?: ChdInspection;
  status: QueueStatus;
  fraction: number;
  message: string;
  error?: string;
  resultBlob?: Blob;
  resultName?: string;
  savedPath?: string;
  durationSec?: string;
}

export const ChdTab: React.FC = () => {
  const { settings, locale, t, showError, showInfo, showSaved } = useApp();
  const [nativeAndroid] = useState(() => isNativeAndroid());

  const [action, setAction] = useState<ChdAction>('create');
  const [discChoice, setDiscChoice] = useState<DiscChoice>('auto');
  const [queue, setQueue] = useState<QueuedChdItem[]>([]);
  const [running, setRunning] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const effective = resolveEffectiveTuning(settings);

  const isValidForAction = (name: string) => {
    const ext = getExtension(name);
    if (action === 'create') return ext === 'cue' || ext === 'gdi' || ext === 'iso' || ext === 'bin';
    return ext === 'chd';
  };

  const addWebFiles = (files: File[]) => {
    const valid = files.filter((f) => isValidForAction(f.name));
    if (valid.length === 0) {
      if (files.length > 0) showError(t('errInvalidFileType'));
      return;
    }

    // If both .cue and .bin files are added together, attach companion .bins to their .cue sheet
    const cueFiles = valid.filter((f) => getExtension(f.name) === 'cue');
    const binFiles = valid.filter((f) => getExtension(f.name) === 'bin');
    const consumedBins = new Set<File>();

    const entriesToAdd: Array<{ file: File; companionBins?: File[] }> = [];
    for (const cue of cueFiles) {
      consumedBins.clear();
      entriesToAdd.push({ file: cue, companionBins: binFiles });
    }
    const skipBins = cueFiles.length > 0;
    for (const f of valid) {
      const ext = getExtension(f.name);
      if (ext === 'cue') continue;
      if (ext === 'bin' && skipBins) continue;
      entriesToAdd.push({ file: f });
    }

    const newItems: QueuedChdItem[] = [];
    setQueue((prev) => {
      const existing = new Set(prev.map((q) => `${q.name}:${q.size}`));
      for (const entry of entriesToAdd) {
        const key = `${entry.file.name}:${entry.file.size}`;
        if (!existing.has(key)) {
          existing.add(key);
          newItems.push({
            id: `${key}-${Math.random().toString(36).slice(2)}`,
            name: entry.file.name,
            size: entry.file.size,
            source: { kind: 'web', file: entry.file, companionBins: entry.companionBins },
            status: 'idle',
            fraction: 0,
            message: '',
          });
        }
      }
      return [...prev, ...newItems];
    });

    for (const item of newItems) {
      if (item.source.kind === 'web') {
        inspectChdFile(item.source.file).then((info) => {
          setQueue((prev) => prev.map((q) => (q.id === item.id ? { ...q, info } : q)));
        });
      }
    }
  };

  const handleNativeBrowse = async () => {
    const picked = await pickNativeFiles(true);
    if (picked.length === 0) return;

    const valid = picked.filter((f) => isValidForAction(f.name));
    if (valid.length === 0) {
      showError(t('errInvalidFileType'));
      return;
    }

    const newItems: QueuedChdItem[] = [];
    setQueue((prev) => {
      const existing = new Set(prev.map((q) => `${q.name}:${q.size}`));
      for (const f of valid) {
        const key = `${f.name}:${f.size}`;
        if (!existing.has(key)) {
          existing.add(key);
          const insp = inspectNativeFile(f.uri);
          newItems.push({
            id: `${key}-${Math.random().toString(36).slice(2)}`,
            name: f.name,
            size: f.size,
            source: { kind: 'native', uri: f.uri },
            info: {
              bytes: insp.bytes ?? f.size,
              isDvd: insp.isDvd ?? f.size > 800 * 1024 * 1024,
              isXbox: insp.isXbox ?? false,
              chdVersion: insp.chdVersion,
              logicalBytes: insp.logicalBytes,
              hunkBytes: insp.hunkBytes,
              codecs: insp.codecs,
            },
            status: 'idle',
            fraction: 0,
            message: '',
          });
        }
      }
      return [...prev, ...newItems];
    });
  };

  const effectiveDvd = (item: QueuedChdItem) => {
    const ext = getExtension(item.name);
    if (ext === 'bin' || ext === 'cue') return false;
    if (discChoice === 'cd') return false;
    if (discChoice === 'dvd') return true;
    return item.info?.isDvd ?? item.size > 800 * 1024 * 1024;
  };

  const subtitleFor = (item: QueuedChdItem): string => {
    const info = item.info;
    if (!info) return formatBytes(item.size, locale);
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

  const runQueue = async () => {
    if (queue.length === 0) return;

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    setQueue((prev) =>
      prev.map((q) => ({
        ...q,
        status: 'idle',
        fraction: 0,
        message: '',
        error: undefined,
        resultBlob: undefined,
        resultName: undefined,
        savedPath: undefined,
      })),
    );

    const runStart = performance.now();
    let ok = 0;
    let fail = 0;
    let lastBlob: Blob | undefined;
    let lastLabel = '';

    for (let i = 0; i < queue.length; i++) {
      if (ctrl.signal.aborted) break;
      const item = queue[i];
      const itemStart = performance.now();
      const isDvd = effectiveDvd(item);
      setQueue((prev) =>
        prev.map((x, idx) =>
          idx === i
            ? {
                ...x,
                status: 'running',
                fraction: 0,
                message: action === 'create' ? t('chdStatusCreating') : t('chdStatusExtracting'),
              }
            : x,
        ),
      );

      try {
        let resultBlob: Blob | undefined;
        let resultName: string | undefined;
        let savedPath: string | undefined;

        if (item.source.kind === 'native') {
          if (action === 'create' && getExtension(item.name) === 'cue') {
            throw new Error(t('chdCueMissingBin'));
          }
          const outName =
            action === 'create'
              ? `${getStem(item.name)}.chd`
              : `${getStem(item.name)}.${isDvd ? 'iso' : 'bin'}`;
          const res = await runNativeChdJob({
            action,
            uri: item.source.uri,
            outputName: outName,
            isDvd,
            signal: ctrl.signal,
            onProgress: (fraction, message) => {
              setQueue((prev) =>
                prev.map((x, idx) => (idx === i ? { ...x, fraction, message } : x)),
              );
            },
          });
          savedPath = res.savedPath || `Downloads/FinalROM/${res.outputName || outName}`;
          resultName = res.outputName || outName;
        } else {
          const threads = effective.chdNumProcessors;
          const res =
            action === 'create'
              ? await createChd(item.source.file, {
                  isDvd,
                  threads,
                  companionFiles: item.source.companionBins,
                  signal: ctrl.signal,
                  onProgress: (p) =>
                    setQueue((prev) =>
                      prev.map((x, idx) =>
                        idx === i ? { ...x, fraction: p.fraction, message: p.message } : x,
                      ),
                    ),
                })
              : await extractChd(item.source.file, {
                  threads,
                  signal: ctrl.signal,
                  onProgress: (p) =>
                    setQueue((prev) =>
                      prev.map((x, idx) =>
                        idx === i ? { ...x, fraction: p.fraction, message: p.message } : x,
                      ),
                    ),
                });

          resultBlob = res.outputBlob;
          resultName = res.outputName;
          const saved = await downloadBlobAsync(resultBlob, resultName);
          savedPath = saved.savedPath;
        }

        const dur = ((performance.now() - itemStart) / 1000).toFixed(2);
        ok++;
        lastBlob = resultBlob;
        lastLabel = savedPath || resultName || item.name;
        setQueue((prev) =>
          prev.map((x, idx) =>
            idx === i
              ? {
                  ...x,
                  status: 'success',
                  fraction: 1,
                  durationSec: dur,
                  resultBlob,
                  resultName,
                  savedPath,
                }
              : x,
          ),
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') break;
        fail++;
        const msg = err instanceof Error ? err.message : String(err);
        setQueue((prev) =>
          prev.map((x, idx) =>
            idx === i ? { ...x, status: 'failure', error: msg } : x,
          ),
        );
        if (queue.length === 1) {
          showError(msg);
        }
      }
    }

    const totalSec = ((performance.now() - runStart) / 1000).toFixed(2);
    setRunning(false);
    abortRef.current = null;

    if (!ctrl.signal.aborted) {
      if (queue.length === 1 && ok === 1) {
        showSaved(lastLabel, lastBlob, `${totalSec}s`);
      } else if (queue.length > 1) {
        showInfo(t('batchSummary', { success: ok, failed: fail, time: totalSec }));
      }
    }
  };

  return (
    <DragDropZone
      hintText={action === 'create' ? t('chdCreateHint') : t('chdExtractHint')}
      onFilesDropped={addWebFiles}
      className="flex h-full flex-col"
    >
      <div className="flex flex-1 flex-col gap-3.5 p-4">
        {/* Create / Extract Liquid Segmented Control */}
        <div className="glass-segmented grid grid-cols-2">
          <button
            type="button"
            disabled={running}
            onClick={() => {
              setAction('create');
              setQueue([]);
            }}
            data-active={action === 'create'}
            style={{
              color: action === 'create' ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
            }}
            className="glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {t('chdCreate')}
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => {
              setAction('extract');
              setQueue([]);
            }}
            data-active={action === 'extract'}
            style={{
              color: action === 'extract' ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
            }}
            className="glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {t('chdExtract')}
          </button>
        </div>

        {/* Create options — Disc Type + Fixed Profile 2 */}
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
                  disabled={running}
                  onClick={() => setDiscChoice(choice)}
                  data-active={discChoice === choice}
                  style={{
                    color:
                      discChoice === choice
                        ? 'var(--md-on-surface)'
                        : 'var(--md-on-surface-variant)',
                  }}
                  className="glass-segment-btn min-h-[36px] py-1.5 text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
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
            accept={action === 'create' ? '.iso,.bin,.cue,.gdi' : '.chd'}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addWebFiles(Array.from(e.target.files));
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={running}
            onClick={() => (nativeAndroid ? void handleNativeBrowse() : fileInputRef.current?.click())}
            className="m3-filled-btn"
          >
            <Plus className="h-4 w-4" />
            {t('btnBrowse')}
          </button>
          <button
            type="button"
            disabled={running || queue.length === 0}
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
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {item.info?.isXbox ? (
                      <Gamepad2 className="h-5 w-5 shrink-0 opacity-80" />
                    ) : action === 'extract' ? (
                      <Archive className="h-5 w-5 shrink-0 opacity-80" />
                    ) : effectiveDvd(item) ? (
                      <Film className="h-5 w-5 shrink-0 opacity-80" />
                    ) : (
                      <Disc className="h-5 w-5 shrink-0 opacity-80" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p
                        className="text-xs tabular-nums"
                        style={{
                          color:
                            item.status === 'failure'
                              ? 'var(--md-error)'
                              : item.status === 'success'
                                ? 'var(--md-success)'
                                : 'var(--md-on-surface-variant)',
                        }}
                      >
                        {item.status === 'failure'
                          ? item.error || t('statusError')
                          : item.status === 'running'
                            ? item.message
                            : item.status === 'success'
                              ? [
                                  item.durationSec
                                    ? t('doneInSeconds', { seconds: item.durationSec })
                                    : null,
                                  item.savedPath || item.resultName,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')
                              : subtitleFor(item)}
                      </p>
                    </div>
                  </div>

                  {item.status === 'running' && (
                    <div className="w-24 shrink-0">
                      <div className="m3-progress-track">
                        <div
                          className="m3-progress-bar"
                          style={{ width: `${Math.round(item.fraction * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {item.status === 'success' && (
                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.resultBlob && item.resultName && (
                        <button
                          type="button"
                          onClick={() => void downloadBlobAsync(item.resultBlob!, item.resultName!)}
                          className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full hover:bg-white/10 cursor-pointer"
                          title={t('btnDownload')}
                        >
                          <Download className="h-4 w-4" style={{ color: 'var(--md-primary)' }} />
                        </button>
                      )}
                      <CheckCircle2 className="h-5 w-5" style={{ color: 'var(--md-success)' }} />
                    </div>
                  )}
                  {item.status === 'failure' && (
                    <AlertCircle className="h-5 w-5 shrink-0" style={{ color: 'var(--md-error)' }} />
                  )}
                  {item.status === 'idle' && (
                    <button
                      type="button"
                      disabled={running}
                      onClick={() => setQueue((prev) => prev.filter((_, i) => i !== idx))}
                      className="glass-press flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30"
                      title={t('btnRemove')}
                      aria-label={t('btnRemove')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="flex justify-center pb-2">
          {running ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="m3-filled-btn"
              style={{ background: 'var(--md-error)', color: 'var(--md-on-error)' }}
            >
              {t('btnCancel')}
            </button>
          ) : (
            <button
              type="button"
              disabled={queue.length === 0}
              onClick={() => void runQueue()}
              className="m3-filled-btn"
            >
              {action === 'create' ? t('btnCreate') : t('btnExtract')}
            </button>
          )}
        </div>
      </div>
    </DragDropZone>
  );
};
