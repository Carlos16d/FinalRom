import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  File as FileIcon,
  Folder,
  FolderInput,
  FolderOutput,
  GitFork,
  GitMerge,
  KeyRound,
  List,
  Maximize2,
  Minimize2,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { useApp } from '../components/AppContext';
import { DragDropZone, DroppedFolder } from '../components/DragDropZone';
import { SwitchContentsDialog } from '../components/Dialogs';
import {
  extractSwitchExeFsRomFsZip,
  mergeSwitchPackages,
  packFolderToNsp,
  readPfs0Entries,
  readXciEntries,
  SwitchContainerEntry,
  validateProdKeys,
} from '../engines/switchTools';
import { downloadBlobAsync, formatBytes, getExtension } from '../utils/format';

type SwitchAction = 'merge' | 'toFolder' | 'fromFolder' | 'unmerge' | 'compress' | 'decompress';

interface QueuedSwitchFile {
  id: string;
  file: File;
  entries?: SwitchContainerEntry[];
  error?: string;
}

interface QueuedSwitchFolder {
  id: string;
  name: string;
  files: File[];
  totalBytes: number;
}

const STORAGE_SWITCH_KEYS_TEXT = 'finalrom_switch_keys_text_v1';
const STORAGE_SWITCH_KEYS_NAME = 'finalrom_switch_keys_name_v1';

export const SwitchTab: React.FC = () => {
  const { locale, t, showError, showInfo, showSaved } = useApp();

  const [action, setAction] = useState<SwitchAction>('merge');
  const [mergeFiles, setMergeFiles] = useState<QueuedSwitchFile[]>([]);
  const [toFolderFiles, setToFolderFiles] = useState<QueuedSwitchFile[]>([]);
  const [fromFolderQueue, setFromFolderQueue] = useState<QueuedSwitchFolder[]>([]);
  const [splitFiles, setSplitFiles] = useState<QueuedSwitchFile[]>([]);
  const [compressFiles, setCompressFiles] = useState<QueuedSwitchFile[]>([]);
  const [decompressFiles, setDecompressFiles] = useState<QueuedSwitchFile[]>([]);
  const [compressLevel, setCompressLevel] = useState(18);
  const [keysText, setKeysText] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_SWITCH_KEYS_TEXT),
  );
  const [keysName, setKeysName] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_SWITCH_KEYS_NAME),
  );
  const [keysValid, setKeysValid] = useState<boolean>(() => {
    const raw = localStorage.getItem(STORAGE_SWITCH_KEYS_TEXT);
    return raw ? validateProdKeys(raw).hasHeaderKey : false;
  });

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ message: string; fraction: number }>({
    message: '',
    fraction: 0,
  });
  const [inspectModal, setInspectModal] = useState<{
    filename: string;
    entries: SwitchContainerEntry[];
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const keysInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onCleared = () => {
      setKeysText(null);
      setKeysName(null);
      setKeysValid(false);
    };
    window.addEventListener('finalrom-cache-cleared', onCleared);
    return () => window.removeEventListener('finalrom-cache-cleared', onCleared);
  }, []);

  const currentList =
    action === 'merge'
      ? mergeFiles
      : action === 'toFolder'
        ? toFolderFiles
        : action === 'unmerge'
          ? splitFiles
          : action === 'compress'
            ? compressFiles
            : decompressFiles;

  const setCurrentList = (
    updater: (prev: QueuedSwitchFile[]) => QueuedSwitchFile[],
  ) => {
    if (action === 'merge') setMergeFiles(updater);
    else if (action === 'toFolder') setToFolderFiles(updater);
    else if (action === 'unmerge') setSplitFiles(updater);
    else if (action === 'compress') setCompressFiles(updater);
    else setDecompressFiles(updater);
  };

  const allowedExtsFor = (act: SwitchAction) => {
    switch (act) {
      case 'merge':
      case 'toFolder':
      case 'compress':
        return ['nsp', 'xci'];
      case 'unmerge':
        return ['nsp'];
      case 'decompress':
        return ['nsz', 'xcz'];
      case 'fromFolder':
        return [];
    }
  };

  const addFiles = (files: File[]) => {
    if (action === 'fromFolder') return;
    const allowed = allowedExtsFor(action);
    const valid = files.filter((f) => allowed.includes(getExtension(f.name)));
    if (valid.length === 0) {
      if (files.length > 0) showError(t('errInvalidFileType'));
      return;
    }

    const added: QueuedSwitchFile[] = [];
    setCurrentList((prev) => {
      const seen = new Set(prev.map((q) => `${q.file.name}:${q.file.size}`));
      for (const f of valid) {
        const key = `${f.name}:${f.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          added.push({ id: `${key}-${Math.random().toString(36).slice(2)}`, file: f });
        }
      }
      return [...prev, ...added];
    });

    for (const item of added) {
      const ext = getExtension(item.file.name);
      const reader =
        ext === 'xci' || ext === 'xcz'
          ? readXciEntries(item.file)
          : readPfs0Entries(item.file);
      reader
        .then((entries) => {
          setCurrentList((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, entries } : q)),
          );
        })
        .catch((err) => {
          setCurrentList((prev) =>
            prev.map((q) =>
              q.id === item.id
                ? { ...q, error: err instanceof Error ? err.message : String(err) }
                : q,
            ),
          );
        });
    }
  };

  const handleFolderDropped = (dropped: DroppedFolder) => {
    if (!dropped.name || dropped.files.length === 0) {
      showError(t('xboxNeedFolder'));
      return;
    }
    const totalBytes = dropped.files.reduce((s, f) => s + f.size, 0);
    setFromFolderQueue((prev) => [
      ...prev,
      {
        id: `${dropped.name}-${Math.random().toString(36).slice(2)}`,
        name: dropped.name,
        files: dropped.files,
        totalBytes,
      },
    ]);
  };

  const handleFolderInput = (fileList: FileList) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    const firstRel = files[0].webkitRelativePath || files[0].name;
    const folderName = firstRel.split('/')[0] || 'switch-game';
    const totalBytes = files.reduce((s, f) => s + f.size, 0);
    setFromFolderQueue((prev) => [
      ...prev,
      {
        id: `${folderName}-${Math.random().toString(36).slice(2)}`,
        name: folderName,
        files,
        totalBytes,
      },
    ]);
  };

  const handlePickKeys = async (file: File) => {
    try {
      const text = await file.text();
      const info = validateProdKeys(text);
      if (info.keyCount === 0) {
        throw new Error('No valid keys found in prod.keys');
      }
      localStorage.setItem(STORAGE_SWITCH_KEYS_TEXT, text);
      localStorage.setItem(STORAGE_SWITCH_KEYS_NAME, file.name);
      setKeysText(text);
      setKeysName(`${file.name} (${info.keyCount} keys)`);
      setKeysValid(info.hasHeaderKey);
    } catch (err) {
      showError(err instanceof Error ? err.message : String(err));
    }
  };

  const moveMergeItem = (idx: number, delta: number) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= mergeFiles.length) return;
    setMergeFiles((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleMerge = async () => {
    if (mergeFiles.length < 2) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    setProgress({ message: t('statusMerging'), fraction: 0 });
    const start = performance.now();
    try {
      const res = await mergeSwitchPackages(
        mergeFiles.map((m) => m.file),
        (message, fraction) => setProgress({ message, fraction }),
        ctrl.signal,
      );
      const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
      const dur = ((performance.now() - start) / 1000).toFixed(2);
      showSaved(saved.savedPath || res.outputName, res.outputBlob, `${dur}s · ${res.memberCount} files`);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const handleToFolder = async () => {
    if (toFolderFiles.length === 0) return;
    if (!keysText || !keysValid) {
      showError(t('switchKeysRequired'));
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    setProgress({ message: t('switchStatusUnpacking'), fraction: 0 });
    const start = performance.now();

    try {
      const res = await extractSwitchExeFsRomFsZip(
        toFolderFiles.map((q) => q.file),
        keysText,
        (msg, frac) =>
          setProgress({
            message: `${t('switchStatusUnpacking')} · ${msg}`,
            fraction: frac,
          }),
        ctrl.signal,
      );
      const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
      const dur = ((performance.now() - start) / 1000).toFixed(2);
      showSaved(
        saved.savedPath || res.outputName,
        res.outputBlob,
        `${dur}s · ${res.entryCount} files${res.appliedUpdate ? ' · Update applied' : ''}`,
      );
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const handleFromFolder = async () => {
    if (fromFolderQueue.length === 0) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    const total = fromFolderQueue.length;
    const start = performance.now();
    let ok = 0;
    let lastOut: { blob: Blob; name: string; count: number } | null = null;

    try {
      for (let i = 0; i < total; i++) {
        if (ctrl.signal.aborted) break;
        const folder = fromFolderQueue[i];
        setProgress({
          message: `${t('switchStatusPacking')} (${i + 1}/${total})`,
          fraction: i / total,
        });
        const res = await packFolderToNsp(
          folder.files,
          folder.name,
          (msg, frac) =>
            setProgress({
              message: `${t('switchStatusPacking')} · ${msg}`,
              fraction: (i + frac) / total,
            }),
          ctrl.signal,
          keysText ?? undefined,
        );
        const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
        lastOut = {
          blob: res.outputBlob,
          name: saved.savedPath || res.outputName,
          count: res.entryCount,
        };
        ok++;
      }
      if (!ctrl.signal.aborted && ok > 0) {
        const dur = ((performance.now() - start) / 1000).toFixed(2);
        if (total === 1 && lastOut) {
          showSaved(lastOut.name, lastOut.blob, `${dur}s · ${lastOut.count} files`);
        } else {
          showInfo(`${t('queueDoneSummary', { ok, total })} (${dur}s)`);
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  const hintText =
    action === 'merge'
      ? t('switchMergeHint')
      : action === 'toFolder'
        ? t('switchToFolderHint')
        : action === 'fromFolder'
          ? t('switchFromFolderHint')
          : action === 'unmerge'
            ? t('switchUnmergeHint')
            : action === 'compress'
              ? t('switchCompressHint')
              : t('switchDecompressHint');

  const isFolderMode = action === 'fromFolder';
  const queueEmpty = isFolderMode ? fromFolderQueue.length === 0 : currentList.length === 0;
  const showKeysCard =
    action === 'toFolder' || action === 'fromFolder' || action === 'unmerge' || action === 'compress';

  return (
    <DragDropZone
      hintText={hintText}
      onFilesDropped={isFolderMode ? undefined : addFiles}
      onFolderDropped={isFolderMode ? handleFolderDropped : undefined}
      className="flex h-full flex-col"
    >
      <div className="flex flex-1 flex-col gap-3.5 p-4">
        {/* Action Liquid Segmented Bar */}
        <div className="glass-segmented grid grid-cols-3 lg:grid-cols-6 gap-1 !rounded-3xl p-1.5">
          {(
            [
              { id: 'merge', label: t('switchMergeTab'), icon: GitMerge },
              { id: 'toFolder', label: t('switchToFolderTab'), icon: FolderOutput },
              { id: 'fromFolder', label: t('switchFromFolderTab'), icon: FolderInput },
              { id: 'unmerge', label: t('switchSplitTab'), icon: GitFork },
              { id: 'compress', label: t('switchCompressTab'), icon: Minimize2 },
              { id: 'decompress', label: t('switchDecompressTab'), icon: Maximize2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const selected = action === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={running}
                onClick={() => setAction(item.id)}
                data-active={selected}
                style={{
                  color: selected ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                }}
                className="glass-segment-btn flex min-h-[38px] items-center justify-center gap-1.5 px-2 py-1.5 text-xs font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Queue controls */}
        <div className="flex justify-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={allowedExtsFor(action).map((e) => `.${e}`).join(',')}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addFiles(Array.from(e.target.files));
              e.target.value = '';
            }}
          />
          <input
            ref={folderInputRef}
            type="file"
            multiple
            webkitdirectory=""
            className="hidden"
            onChange={(e) => {
              if (e.target.files) handleFolderInput(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={running}
            onClick={() =>
              isFolderMode ? folderInputRef.current?.click() : fileInputRef.current?.click()
            }
            className="m3-filled-btn"
          >
            <Plus className="h-4 w-4" />
            {isFolderMode ? t('xboxAddFolder') : t('btnBrowse')}
          </button>
          <button
            type="button"
            disabled={running || queueEmpty}
            onClick={() => (isFolderMode ? setFromFolderQueue([]) : setCurrentList(() => []))}
            className="m3-outlined-btn"
          >
            {t('btnClearQueue')}
          </button>
        </div>

        {/* Queue list */}
        <div className="m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[170px]">
          {queueEmpty ? (
            <div
              className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 p-4 text-center text-sm"
              style={{ color: 'var(--md-on-surface-variant)' }}
            >
              {action === 'toFolder' ? (
                <>
                  <FolderOutput className="h-10 w-10 opacity-55" />
                  <p className="max-w-md">{t('switchEmptyToFolder')}</p>
                </>
              ) : action === 'fromFolder' ? (
                <>
                  <FolderInput className="h-10 w-10 opacity-55" />
                  <p className="max-w-md">{t('switchEmptyFromFolder')}</p>
                </>
              ) : (
                <p>{t('errNoFileSelected')}</p>
              )}
            </div>
          ) : isFolderMode ? (
            <div className="divide-y" style={{ borderColor: 'var(--md-outline-variant)' }}>
              {fromFolderQueue.map((folder, idx) => (
                <div key={folder.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Folder className="h-4 w-4 shrink-0 opacity-80" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{folder.name}</p>
                      <p
                        className="text-xs tabular-nums"
                        style={{ color: 'var(--md-on-surface-variant)' }}
                      >
                        {t('xboxFilesSummary', {
                          files: folder.files.length,
                          size: formatBytes(folder.totalBytes, locale),
                        })}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() =>
                      setFromFolderQueue((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="glass-press flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-30 cursor-pointer"
                    aria-label={t('btnRemove')}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--md-outline-variant)' }}>
              {currentList.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {action === 'merge' && idx === 0 ? (
                      <Star
                        className="h-4 w-4 shrink-0"
                        style={{ color: 'var(--md-primary)' }}
                      />
                    ) : (
                      <FileIcon className="h-4 w-4 shrink-0 opacity-80" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.file.name}</p>
                      <p
                        className="text-xs tabular-nums"
                        style={{
                          color: item.error ? 'var(--md-error)' : 'var(--md-on-surface-variant)',
                        }}
                      >
                        {item.error
                          ? item.error
                          : [
                              formatBytes(item.file.size, locale),
                              item.entries ? `${item.entries.length} entries` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {item.entries && (
                      <button
                        type="button"
                        onClick={() =>
                          setInspectModal({ filename: item.file.name, entries: item.entries! })
                        }
                        className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-80 hover:bg-white/10 hover:opacity-100 cursor-pointer"
                        title={t('switchInspectTitle')}
                        aria-label={t('switchInspectTitle')}
                      >
                        <List className="h-4 w-4" />
                      </button>
                    )}
                    {action === 'merge' && (
                      <>
                        <button
                          type="button"
                          disabled={running || idx === 0}
                          onClick={() => moveMergeItem(idx, -1)}
                          className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={running || idx === mergeFiles.length - 1}
                          onClick={() => moveMergeItem(idx, 1)}
                          className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      disabled={running}
                      onClick={() =>
                        setCurrentList((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 disabled:opacity-30 cursor-pointer"
                      aria-label={t('btnRemove')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Keys & Compression Level */}
        {showKeysCard && (
          <div className="m3-card glass-refract-rim space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <KeyRound
                  className="h-4 w-4 shrink-0"
                  style={{
                    color: keysValid
                      ? 'var(--md-primary)'
                      : action === 'fromFolder'
                        ? 'var(--md-on-surface-variant)'
                        : 'var(--md-error)',
                  }}
                />
                <span
                  className="truncate text-sm font-medium"
                  style={{
                    color: keysValid
                      ? 'var(--md-on-surface)'
                      : action === 'fromFolder'
                        ? 'var(--md-on-surface-variant)'
                        : 'var(--md-error)',
                  }}
                >
                  {keysName ||
                    (action === 'fromFolder'
                      ? t('switchKeysOptionalPack')
                      : t('switchKeysRequired'))}
                </span>
              </div>
              <input
                ref={keysInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handlePickKeys(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={running}
                onClick={() => keysInputRef.current?.click()}
                className="m3-outlined-btn shrink-0 !min-h-[38px] !py-1.5 !px-3.5 text-xs"
              >
                {t('btnBrowseKeys')}
              </button>
            </div>

            {action === 'compress' && (
              <div className="border-t pt-3" style={{ borderColor: 'var(--md-outline-variant)' }}>
                <div className="mb-1 text-center text-xs font-medium tabular-nums">
                  {t('compressionLevel')}: {compressLevel}
                </div>
                <input
                  type="range"
                  min={1}
                  max={22}
                  value={compressLevel}
                  onChange={(e) => setCompressLevel(Number(e.target.value))}
                  className="w-full accent-[var(--md-primary)]"
                />
              </div>
            )}
          </div>
        )}

        {/* Progress */}
        {running && (
          <div className="space-y-1.5">
            <div className="m3-progress-track">
              <div
                className="m3-progress-bar"
                style={{ width: `${Math.round(progress.fraction * 100)}%` }}
              />
            </div>
            <p className="text-center text-sm tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
              {progress.message}
            </p>
          </div>
        )}

        {/* Primary Action */}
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
          ) : action === 'merge' ? (
            <button
              type="button"
              disabled={mergeFiles.length < 2}
              onClick={handleMerge}
              className="m3-filled-btn"
            >
              {t('btnMerge')}
            </button>
          ) : action === 'toFolder' ? (
            <button
              type="button"
              disabled={toFolderFiles.length === 0 || !keysValid}
              onClick={handleToFolder}
              className="m3-filled-btn"
            >
              {t('switchBtnToFolder')}
            </button>
          ) : action === 'fromFolder' ? (
            <button
              type="button"
              disabled={fromFolderQueue.length === 0}
              onClick={handleFromFolder}
              className="m3-filled-btn"
            >
              {t('switchBtnFromFolder')}
            </button>
          ) : (
            <button
              type="button"
              disabled={currentList.length === 0}
              onClick={() => showInfo(t('switchNativeRequired'))}
              className="m3-filled-btn"
            >
              {action === 'unmerge'
                ? t('btnUnmerge')
                : action === 'compress'
                  ? t('btnCompress')
                  : t('btnDecompress')}
            </button>
          )}
        </div>
      </div>

      <SwitchContentsDialog
        open={inspectModal !== null}
        filename={inspectModal?.filename ?? ''}
        entries={inspectModal?.entries ?? null}
        onClose={() => setInspectModal(null)}
      />
    </DragDropZone>
  );
};
