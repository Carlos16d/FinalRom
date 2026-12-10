import React, { useRef, useState } from 'react';
import {
  Folder,
  FolderOpen,
  Gamepad2,
  List,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../components/AppContext';
import { DragDropZone, DroppedFolder } from '../components/DragDropZone';
import { XboxContentsDialog } from '../components/Dialogs';
import {
  extractXdvdfsToZip,
  listXdvdfs,
  packFolderToXiso,
  XdvdfsListing,
} from '../engines/xdvdfs';
import {
  inspectNativeXbox,
  isNativeAndroid,
  pickNativeFiles,
  pickNativeFolder,
  runNativeXboxJob,
} from '../utils/androidNative';
import {
  downloadBlobAsync,
  formatBytes,
  formatDuration,
  getExtension,
  getStem,
} from '../utils/format';

type XboxMode = 'unpack' | 'pack';

type XboxImageSource =
  | { kind: 'web'; name: string; size: number; file: File }
  | { kind: 'native'; name: string; size: number; uri: string };

interface QueuedXboxImage {
  id: string;
  source: XboxImageSource;
  listing?: XdvdfsListing;
  error?: string;
}

interface QueuedXboxFolder {
  id: string;
  name: string;
  totalBytes: number;
  fileCount: number;
  files?: File[];
  nativeUri?: string;
}

export const XboxTab: React.FC = () => {
  const { locale, t, showError, showInfo, showSaved } = useApp();
  const [nativeAndroid] = useState(() => isNativeAndroid());

  const [mode, setMode] = useState<XboxMode>('unpack');
  const [images, setImages] = useState<QueuedXboxImage[]>([]);
  const [folders, setFolders] = useState<QueuedXboxFolder[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{
    index: number;
    total: number;
    fraction: number;
    message?: string;
    eta: string | null;
  } | null>(null);
  const [contentsModal, setContentsModal] = useState<{
    filename: string;
    listing: XdvdfsListing;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const isPack = mode === 'pack';

  const addWebImages = (files: File[]) => {
    const valid = files.filter((f) => {
      const ext = getExtension(f.name);
      return ext === 'iso' || ext === 'xiso';
    });
    if (valid.length === 0) {
      if (files.length > 0) showError(t('errInvalidFileType'));
      return;
    }

    const added: Array<{ id: string; file: File }> = [];
    setImages((prev) => {
      const seen = new Set(prev.map((q) => `${q.source.name}:${q.source.size}`));
      const next: QueuedXboxImage[] = [...prev];
      for (const f of valid) {
        const key = `${f.name}:${f.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          const id = `${key}-${Math.random().toString(36).slice(2)}`;
          added.push({ id, file: f });
          next.push({
            id,
            source: { kind: 'web', name: f.name, size: f.size, file: f },
          });
        }
      }
      return next;
    });

    for (const item of added) {
      listXdvdfs(item.file)
        .then((listing) => {
          setImages((prev) => prev.map((q) => (q.id === item.id ? { ...q, listing } : q)));
        })
        .catch(() => {
          setImages((prev) =>
            prev.map((q) => (q.id === item.id ? { ...q, error: t('xboxNotXboxImage') } : q)),
          );
        });
    }
  };

  const handleNativeBrowseImages = async () => {
    const picked = await pickNativeFiles(true);
    if (picked.length === 0) return;
    const valid = picked.filter((f) => {
      const ext = getExtension(f.name);
      return ext === 'iso' || ext === 'xiso';
    });
    if (valid.length === 0) {
      showError(t('errInvalidFileType'));
      return;
    }

    const newItems: QueuedXboxImage[] = [];
    setImages((prev) => {
      const seen = new Set(prev.map((q) => `${q.source.name}:${q.source.size}`));
      for (const f of valid) {
        const key = `${f.name}:${f.size}`;
        if (!seen.has(key)) {
          seen.add(key);
          const insp = inspectNativeXbox(f.uri);
          const listing: XdvdfsListing | undefined =
            insp.info && insp.entries
              ? {
                  info: insp.info,
                  entries: insp.entries.map((e) => ({ ...e, dataOffset: 0 })),
                }
              : undefined;
          newItems.push({
            id: `${key}-${Math.random().toString(36).slice(2)}`,
            source: { kind: 'native', name: f.name, size: f.size, uri: f.uri },
            listing,
            error: insp.error ? t('xboxNotXboxImage') : undefined,
          });
        }
      }
      return [...prev, ...newItems];
    });
  };

  const handleFolderDropped = (dropped: DroppedFolder) => {
    if (!dropped.name || dropped.files.length === 0) {
      showError(t('xboxNeedFolder'));
      return;
    }
    const totalBytes = dropped.files.reduce((s, f) => s + f.size, 0);
    setFolders((prev) => [
      ...prev,
      {
        id: `${dropped.name}-${Math.random().toString(36).slice(2)}`,
        name: dropped.name,
        files: dropped.files,
        fileCount: dropped.files.length,
        totalBytes,
      },
    ]);
  };

  const handleFolderInput = (fileList: FileList) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    const firstRel = files[0].webkitRelativePath || files[0].name;
    const folderName = firstRel.split('/')[0] || 'xbox-game';
    const totalBytes = files.reduce((s, f) => s + f.size, 0);
    setFolders((prev) => [
      ...prev,
      {
        id: `${folderName}-${Math.random().toString(36).slice(2)}`,
        name: folderName,
        files,
        fileCount: files.length,
        totalBytes,
      },
    ]);
  };

  const handleNativeBrowseFolder = async () => {
    const folder = await pickNativeFolder();
    if (!folder) return;
    setFolders((prev) => [
      ...prev,
      {
        id: `${folder.uri}-${Date.now()}`,
        name: folder.name,
        fileCount: folder.fileCount,
        totalBytes: folder.totalBytes,
        nativeUri: folder.uri,
      },
    ]);
  };

  const runAction = async () => {
    if (isPack && folders.length === 0) return;
    if (!isPack && images.length === 0) return;

    if (!isPack) {
      const invalid = images.find((i) => !i.listing);
      if (invalid) {
        showError(t('xboxInvalidSelection', { name: invalid.source.name }));
        return;
      }
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    const total = isPack ? folders.length : images.length;
    const runStart = Date.now();
    let ok = 0;
    let failed = 0;
    let firstErr: string | null = null;
    let lastBlob: Blob | undefined;
    let lastOutName = '';

    for (let i = 0; i < total; i++) {
      if (ctrl.signal.aborted) break;
      const updateEta = (fraction: number, message?: string) => {
        const overall = (i + fraction) / total;
        const elapsedMs = Date.now() - runStart;
        let eta: string | null = null;
        if (overall > 0.03 && elapsedMs > 3000) {
          const remMs = (elapsedMs * (1 - overall)) / overall;
          eta = t('etaRemaining', { time: formatDuration(remMs) });
        }
        setProgress({ index: i + 1, total, fraction, message, eta });
      };
      updateEta(0);

      try {
        if (mode === 'unpack') {
          const item = images[i];
          if (item.source.kind === 'native') {
            const res = await runNativeXboxJob({
              action: 'unpack',
              uri: item.source.uri,
              name: item.source.name,
              signal: ctrl.signal,
              onProgress: (frac, msg) => updateEta(frac, msg),
            });
            lastOutName = res.savedPath || res.outputName;
            ok++;
          } else {
            const { zipBlob } = await extractXdvdfsToZip(item.source.file, updateEta, ctrl.signal);
            const outName = `${getStem(item.source.name)}.zip`;
            const saved = await downloadBlobAsync(zipBlob, outName);
            lastBlob = zipBlob;
            lastOutName = saved.savedPath || outName;
            ok++;
          }
        } else {
          const folder = folders[i];
          if (folder.nativeUri) {
            const res = await runNativeXboxJob({
              action: 'pack',
              uri: folder.nativeUri,
              name: folder.name,
              signal: ctrl.signal,
              onProgress: (frac, msg) => updateEta(frac, msg),
            });
            lastOutName = res.savedPath || res.outputName;
            ok++;
          } else if (folder.files) {
            const blob = await packFolderToXiso(folder.files, updateEta, ctrl.signal);
            const outName = `${folder.name}.iso`;
            const saved = await downloadBlobAsync(blob, outName);
            lastBlob = blob;
            lastOutName = saved.savedPath || outName;
            ok++;
          }
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') break;
        failed++;
        firstErr ??= err instanceof Error ? err.message : String(err);
      }
    }

    const totalMs = Math.max(1000, Date.now() - runStart);
    setRunning(false);
    setProgress(null);
    abortRef.current = null;

    if (ctrl.signal.aborted) return;

    if (failed > 0) {
      showError(
        `${t('queueFailuresSummary', { failed, total })}${firstErr ? `: ${firstErr}` : ''}`,
      );
    }
    if (ok > 0) {
      const timeStr = formatDuration(totalMs);
      if (total === 1 && lastOutName) {
        showSaved(lastOutName, lastBlob, timeStr);
      } else {
        showInfo(`${t('queueDoneSummary', { ok, total })} (${timeStr})`);
      }
    }
  };

  const subtitleForImage = (item: QueuedXboxImage) => {
    if (item.error) return item.error;
    if (!item.listing) return formatBytes(item.source.size, locale);
    const info = item.listing.info;
    return [
      info.hasVideoPartition ? t('xboxKindDump') : 'XISO',
      formatBytes(info.imageBytes, locale),
      t('xboxFilesSummary', {
        files: info.fileCount,
        size: formatBytes(info.filesBytes, locale),
      }),
    ].join(' · ');
  };

  return (
    <DragDropZone
      hintText={isPack ? t('xboxHintFolder') : t('xboxHintImages')}
      onFilesDropped={isPack ? undefined : addWebImages}
      onFolderDropped={isPack ? handleFolderDropped : undefined}
      className="flex h-full flex-col"
    >
      <div className="flex flex-1 flex-col gap-3.5 p-4">
        {/* 2-mode Liquid Segmented Toggle */}
        <div className="glass-segmented grid grid-cols-2">
          {(['unpack', 'pack'] as XboxMode[]).map((m) => (
            <button
              key={m}
              type="button"
              disabled={running}
              onClick={() => {
                setMode(m);
                setImages([]);
                setFolders([]);
              }}
              data-active={mode === m}
              style={{
                color: mode === m ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
              }}
              className="glass-segment-btn min-h-[40px] py-2 text-xs sm:text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {m === 'unpack' ? t('xboxModeUnpack') : t('xboxModePack')}
            </button>
          ))}
        </div>

        <p className="text-xs leading-relaxed" style={{ color: 'var(--md-on-surface-variant)' }}>
          {mode === 'unpack' ? t('xboxModeUnpackDesc') : t('xboxModePackDesc')}
        </p>

        {/* Controls */}
        <div className="flex justify-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".iso,.xiso"
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addWebImages(Array.from(e.target.files));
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
            onClick={() => {
              if (isPack) {
                if (nativeAndroid) void handleNativeBrowseFolder();
                else folderInputRef.current?.click();
              } else {
                if (nativeAndroid) void handleNativeBrowseImages();
                else fileInputRef.current?.click();
              }
            }}
            className="m3-filled-btn"
          >
            <Plus className="h-4 w-4" />
            {isPack ? t('xboxAddFolder') : t('btnBrowse')}
          </button>
          <button
            type="button"
            disabled={running || (isPack ? folders.length === 0 : images.length === 0)}
            onClick={() => (isPack ? setFolders([]) : setImages([]))}
            className="m3-outlined-btn"
          >
            {t('btnClearQueue')}
          </button>
        </div>

        {/* Queue */}
        <div className="m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[180px]">
          {(isPack ? folders.length === 0 : images.length === 0) ? (
            <div
              className="flex h-full min-h-[170px] flex-col items-center justify-center gap-2 p-4 text-center"
              style={{ color: 'var(--md-on-surface-variant)' }}
            >
              {isPack ? (
                <FolderOpen className="h-11 w-11 opacity-55" />
              ) : (
                <Gamepad2 className="h-11 w-11 opacity-55" />
              )}
              <p className="text-sm">
                {isPack ? t('xboxEmptyFolders') : t('xboxEmptyImages')}
              </p>
            </div>
          ) : isPack ? (
            <div className="divide-y" style={{ borderColor: 'var(--md-outline-variant)' }}>
              {folders.map((folder, idx) => (
                <div key={folder.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Folder className="h-5 w-5 shrink-0 opacity-75" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{folder.name}</p>
                      <p className="text-xs tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
                        {t('xboxFilesSummary', {
                          files: folder.fileCount,
                          size: formatBytes(folder.totalBytes, locale),
                        })}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() => setFolders((prev) => prev.filter((_, i) => i !== idx))}
                    className="glass-press flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--md-outline-variant)' }}>
              {images.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Gamepad2 className="h-5 w-5 shrink-0 opacity-75" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.source.name}</p>
                      <p
                        className="text-xs tabular-nums"
                        style={{
                          color: item.error ? 'var(--md-error)' : 'var(--md-on-surface-variant)',
                        }}
                      >
                        {subtitleForImage(item)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {item.listing && (
                      <button
                        type="button"
                        onClick={() =>
                          setContentsModal({
                            filename: item.source.name,
                            listing: item.listing!,
                          })
                        }
                        className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-80 hover:bg-white/10 hover:opacity-100 cursor-pointer"
                        title={t('xboxViewContents')}
                      >
                        <List className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={running}
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30"
                      title={t('btnRemove')}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Running Progress */}
        {running && progress && (
          <div className="space-y-1.5">
            <div className="m3-progress-track">
              <div
                className="m3-progress-bar"
                style={{ width: `${Math.round(progress.fraction * 100)}%` }}
              />
            </div>
            <p className="text-center text-sm tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
              {progress.total > 1
                ? `${t('queueFileProgress', { current: progress.index, total: progress.total })} · `
                : ''}
              {progress.message ||
                `${mode === 'unpack' ? t('xboxStatusUnpacking') : t('xboxStatusPacking')} ${Math.round(progress.fraction * 100)}%`}
            </p>
            {progress.eta && (
              <p className="text-center text-xs tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
                {progress.eta}
              </p>
            )}
          </div>
        )}

        {/* Run / Cancel */}
        <div className="flex justify-center pb-2">
          {running ? (
            <button
              type="button"
              onClick={() => {
                abortRef.current?.abort();
                showInfo(t('statusCancelling'));
              }}
              className="m3-filled-btn"
              style={{ background: 'var(--md-error)', color: 'var(--md-on-error)' }}
            >
              {t('btnCancel')}
            </button>
          ) : (
            <button
              type="button"
              disabled={isPack ? folders.length === 0 : images.length === 0}
              onClick={() => void runAction()}
              className="m3-filled-btn"
            >
              {mode === 'unpack' ? t('xboxBtnUnpack') : t('xboxBtnPack')}
            </button>
          )}
        </div>
      </div>

      <XboxContentsDialog
        open={contentsModal !== null}
        filename={contentsModal?.filename ?? ''}
        listing={contentsModal?.listing ?? null}
        onClose={() => setContentsModal(null)}
      />
    </DragDropZone>
  );
};
