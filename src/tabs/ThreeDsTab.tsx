import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  File as FileIcon,
  FolderOpen,
  KeyRound,
  Library,
  Trash2,
} from 'lucide-react';
import { useApp } from '../components/AppContext';
import { DragDropZone } from '../components/DragDropZone';
import {
  convert3dsToCia,
  convertCiaTo3ds,
  parseThreeDsKeys,
  processThreeDsRom,
  ThreeDsKeys,
  ThreeDsResult,
} from '../engines/threeDs';
import {
  isNativeAndroid,
  pickNativeFiles,
  runNative3dsJob,
} from '../utils/androidNative';
import { downloadBlobAsync, formatBytes, getStem } from '../utils/format';

type ThreeDsMode = 'single' | 'batch';
type ThreeDsAction = 'decrypt' | 'encrypt' | 'toCia' | 'to3ds';
type BatchStatus = 'idle' | 'running' | 'success' | 'failure';

type ThreeDsSource =
  | { kind: 'web'; id: string; name: string; size: number; file: File }
  | { kind: 'native'; id: string; name: string; size: number; uri: string };

function isThreeDsOrCia(filename: string): boolean {
  const lower = filename.toLowerCase();
  return lower.endsWith('.3ds') || lower.endsWith('.cia');
}

function isCiaFile(filename: string): boolean {
  return filename.toLowerCase().endsWith('.cia');
}

function is3dsFile(filename: string): boolean {
  return filename.toLowerCase().endsWith('.3ds');
}

function outputNameForAction(inputName: string, action: ThreeDsAction): string {
  const stem = getStem(inputName);
  switch (action) {
    case 'toCia':
      return `${stem}.cia`;
    case 'to3ds':
      return `${stem}.3ds`;
    case 'decrypt':
      return `${stem}_decrypted.3ds`;
    case 'encrypt':
      return `${stem}_encrypted.3ds`;
  }
}

interface BatchItem {
  id: string;
  source: ThreeDsSource;
  status: BatchStatus;
  fraction: number;
  message: string;
  alreadyDecrypted?: boolean;
  trimmedBytes?: number;
  durationSec?: string;
  error?: string;
  resultBlob?: Blob;
  resultName?: string;
  savedPath?: string;
}

interface UnifiedSingleResult {
  alreadyDecrypted: boolean;
  outputBlob?: Blob;
  outputName?: string;
  savedPath?: string;
  trimmedBytes?: number;
  durationSec: string;
}

const STORAGE_3DS_KEYS_TEXT = 'finalrom_3ds_keys_text_v1';
const STORAGE_3DS_KEYS_NAME = 'finalrom_3ds_keys_name_v1';

export const ThreeDsTab: React.FC = () => {
  const { settings, locale, t, showError, showInfo, showSaved } = useApp();

  const [nativeAndroid] = useState(() => isNativeAndroid());
  const [mode, setMode] = useState<ThreeDsMode>('single');
  const [keysText, setKeysText] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_3DS_KEYS_TEXT),
  );
  const [keysName, setKeysName] = useState<string | null>(() =>
    localStorage.getItem(STORAGE_3DS_KEYS_NAME),
  );
  const [parsedKeys, setParsedKeys] = useState<ThreeDsKeys | null>(() => {
    const raw = localStorage.getItem(STORAGE_3DS_KEYS_TEXT);
    if (!raw) return null;
    try {
      return parseThreeDsKeys(raw);
    } catch {
      return null;
    }
  });

  // Single state
  const [selectedSource, setSelectedSource] = useState<ThreeDsSource | null>(null);
  const [singleRunning, setSingleRunning] = useState(false);
  const [singleProgress, setSingleProgress] = useState<{ fraction: number; message: string }>({
    fraction: 0,
    message: '',
  });
  const [singleResult, setSingleResult] = useState<UnifiedSingleResult | null>(null);

  // Batch state
  const [batchItems, setBatchItems] = useState<BatchItem[]>([]);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchStartTime, setBatchStartTime] = useState<number | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const keysInputRef = useRef<HTMLInputElement>(null);
  const singleInputRef = useRef<HTMLInputElement>(null);
  const batchInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onCleared = () => {
      setKeysText(null);
      setKeysName(null);
      setParsedKeys(null);
    };
    window.addEventListener('finalrom-cache-cleared', onCleared);
    return () => window.removeEventListener('finalrom-cache-cleared', onCleared);
  }, []);

  const isRunning = singleRunning || batchRunning;

  const handlePickKeys = async (file: File) => {
    try {
      const text = await file.text();
      const keys = parseThreeDsKeys(text);
      localStorage.setItem(STORAGE_3DS_KEYS_TEXT, text);
      localStorage.setItem(STORAGE_3DS_KEYS_NAME, file.name);
      setKeysText(text);
      setKeysName(file.name);
      setParsedKeys(keys);
    } catch (err) {
      showError(err instanceof Error ? err.message : String(err));
    }
  };

  const toWebSource = (file: File): ThreeDsSource => ({
    kind: 'web',
    id: `${file.name}:${file.size}-${Math.random().toString(36).slice(2)}`,
    name: file.name,
    size: file.size,
    file,
  });

  const addBatchSources = (sources: ThreeDsSource[]) => {
    const valid = sources.filter((s) => isThreeDsOrCia(s.name));
    if (valid.length === 0) {
      if (sources.length > 0) showError(t('dragDropOnly3ds'));
      return;
    }
    setBatchItems((prev) => {
      const existingKeys = new Set(prev.map((i) => `${i.source.name}:${i.source.size}`));
      const added: BatchItem[] = [];
      for (const source of valid) {
        const key = `${source.name}:${source.size}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          added.push({
            id: source.id,
            source,
            status: 'idle',
            fraction: 0,
            message: '',
          });
        }
      }
      return [...prev, ...added];
    });
  };

  const handleFilesDropped = (files: File[]) => {
    if (mode === 'single') {
      const found = files.find((f) => isThreeDsOrCia(f.name));
      if (found) {
        setSelectedSource(toWebSource(found));
        setSingleResult(null);
      } else {
        showError(t('dragDropOnly3ds'));
      }
    } else {
      addBatchSources(files.map(toWebSource));
    }
  };

  const handleNativeBrowseSingle = async () => {
    const picked = await pickNativeFiles(false);
    if (picked.length === 0) return;
    const f = picked[0];
    if (!isThreeDsOrCia(f.name)) {
      showError(t('dragDropOnly3ds'));
      return;
    }
    setSelectedSource({
      kind: 'native',
      id: `${f.uri}-${Date.now()}`,
      name: f.name,
      size: f.size,
      uri: f.uri,
    });
    setSingleResult(null);
  };

  const handleNativeBrowseBatch = async () => {
    const picked = await pickNativeFiles(true);
    if (picked.length === 0) return;
    addBatchSources(
      picked.map((f) => ({
        kind: 'native' as const,
        id: `${f.uri}-${Math.random().toString(36).slice(2)}`,
        name: f.name,
        size: f.size,
        uri: f.uri,
      })),
    );
  };

  const executeSourceAction = async (
    source: ThreeDsSource,
    action: ThreeDsAction,
    signal: AbortSignal,
    onProgress: (p: { fraction: number; message: string }) => void,
  ): Promise<{
    alreadyDecrypted: boolean;
    outputBlob?: Blob;
    outputName?: string;
    savedPath?: string;
    trimmedBytes?: number;
  }> => {
    if (action === 'toCia' && !is3dsFile(source.name)) {
      throw new Error(t('errInvalidFileType'));
    }
    if (action === 'to3ds' && !isCiaFile(source.name)) {
      throw new Error(t('errInvalidFileType'));
    }
    if ((action === 'decrypt' || action === 'encrypt') && !parsedKeys) {
      throw new Error(t('keysRequired3ds'));
    }
    if ((action === 'decrypt' || action === 'encrypt') && !is3dsFile(source.name)) {
      throw new Error(t('errInvalidFileType'));
    }

    if (source.kind === 'native') {
      const outputName = outputNameForAction(source.name, action);
      const res = await runNative3dsJob({
        action,
        uri: source.uri,
        outputName,
        keysText: keysText ?? '',
        trim: settings.trimPadding,
        signal,
        onProgress: (fraction, message) => onProgress({ fraction, message }),
      });
      return {
        alreadyDecrypted: res.alreadyDecrypted,
        savedPath: res.savedPath,
        outputName: res.outputName || outputName,
      };
    }

    let webRes: ThreeDsResult;
    if (action === 'toCia') {
      webRes = await convert3dsToCia(source.file, parsedKeys, { signal, onProgress });
    } else if (action === 'to3ds') {
      webRes = await convertCiaTo3ds(source.file, parsedKeys, {
        trim: settings.trimPadding,
        signal,
        onProgress,
      });
    } else {
      webRes = await processThreeDsRom(source.file, action, parsedKeys!, {
        trim: settings.trimPadding,
        signal,
        onProgress,
      });
    }
    return webRes;
  };

  const runSingle = async (action: ThreeDsAction) => {
    if (!selectedSource) return;
    if ((action === 'decrypt' || action === 'encrypt') && !parsedKeys) {
      showError(t('keysRequired3ds'));
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setSingleRunning(true);
    setSingleResult(null);
    setSingleProgress({ fraction: 0, message: t('statusIdle') });
    const started = performance.now();
    try {
      const res = await executeSourceAction(selectedSource, action, ctrl.signal, (p) =>
        setSingleProgress(p),
      );
      let savedPath = res.savedPath;
      if (!res.alreadyDecrypted && res.outputBlob && res.outputName) {
        const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
        savedPath = saved.savedPath || savedPath;
      }
      const durationSec = ((performance.now() - started) / 1000).toFixed(2);
      setSingleResult({ ...res, savedPath, durationSec });

      if (res.alreadyDecrypted) {
        showInfo(t('alreadyDecryptedMessage'));
      } else if (savedPath || (res.outputBlob && res.outputName)) {
        showSaved(savedPath || res.outputName || selectedSource.name, res.outputBlob, `${durationSec}s`);
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        showError(err instanceof Error ? err.message : String(err));
      }
    } finally {
      setSingleRunning(false);
      abortRef.current = null;
    }
  };

  const runBatch = async (action: ThreeDsAction) => {
    if (batchItems.length === 0) return;
    if ((action === 'decrypt' || action === 'encrypt') && !parsedKeys) {
      showError(t('keysRequired3ds'));
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBatchRunning(true);
    const startMs = Date.now();
    setBatchStartTime(startMs);

    setBatchItems((prev) =>
      prev.map((item) => ({
        ...item,
        status: 'idle',
        fraction: 0,
        message: '',
        error: undefined,
        resultBlob: undefined,
        resultName: undefined,
        savedPath: undefined,
      })),
    );

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < batchItems.length; i++) {
      if (ctrl.signal.aborted) break;
      const item = batchItems[i];
      const itemStart = performance.now();
      setBatchItems((prev) =>
        prev.map((x, idx) => (idx === i ? { ...x, status: 'running', fraction: 0 } : x)),
      );
      try {
        const res = await executeSourceAction(item.source, action, ctrl.signal, (p) => {
          setBatchItems((prev) =>
            prev.map((x, idx) =>
              idx === i ? { ...x, fraction: p.fraction, message: p.message } : x,
            ),
          );
        });
        let savedPath = res.savedPath;
        if (res.outputBlob && res.outputName && !res.alreadyDecrypted) {
          const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
          savedPath = saved.savedPath || savedPath;
        }
        const dur = ((performance.now() - itemStart) / 1000).toFixed(2);
        successCount++;
        setBatchItems((prev) =>
          prev.map((x, idx) =>
            idx === i
              ? {
                  ...x,
                  status: 'success',
                  fraction: 1,
                  alreadyDecrypted: res.alreadyDecrypted,
                  trimmedBytes: res.trimmedBytes,
                  durationSec: dur,
                  resultBlob: res.outputBlob,
                  resultName: res.outputName,
                  savedPath,
                }
              : x,
          ),
        );
      } catch (err) {
        if ((err as Error).name === 'AbortError') break;
        failCount++;
        setBatchItems((prev) =>
          prev.map((x, idx) =>
            idx === i
              ? {
                  ...x,
                  status: 'failure',
                  error: err instanceof Error ? err.message : String(err),
                }
              : x,
          ),
        );
      }
    }

    const totalSec = ((Date.now() - startMs) / 1000).toFixed(2);
    setBatchRunning(false);
    setBatchStartTime(null);
    abortRef.current = null;
    if (!ctrl.signal.aborted) {
      showInfo(t('batchSummary', { success: successCount, failed: failCount, time: totalSec }));
    }
  };

  // Batch cumulative metrics
  const completedCount = batchItems.filter(
    (i) => i.status === 'success' || i.status === 'failure',
  ).length;
  const overallFraction =
    batchItems.length === 0
      ? 0
      : batchItems.reduce(
          (sum, it) =>
            sum +
            (it.status === 'success' || it.status === 'failure'
              ? 1
              : it.status === 'running'
                ? it.fraction
                : 0),
          0,
        ) / batchItems.length;
  let etaText = '';
  if (batchStartTime && overallFraction > 0.01) {
    const elapsedSec = (Date.now() - batchStartTime) / 1000;
    if (elapsedSec > 0.5) {
      const remainingSec = elapsedSec / overallFraction - elapsedSec;
      if (remainingSec > 0.5) {
        etaText = ` • ${t('etaSecondsLeft', { seconds: remainingSec.toFixed(0) })}`;
      }
    }
  }

  return (
    <DragDropZone
      hintText={mode === 'single' ? t('dragDropHintSingle') : t('dragDropHintBatch')}
      onFilesDropped={handleFilesDropped}
      className="flex h-full flex-col"
    >
      <div className="flex flex-1 flex-col gap-4 p-4">
        {/* Mode Liquid Segmented Control */}
        <div className="glass-segmented grid grid-cols-2">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => setMode('single')}
            data-active={mode === 'single'}
            style={{
              color: mode === 'single' ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
            }}
            className="glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <FileIcon className="h-4 w-4" />
            {t('tabSingleFile')}
          </button>
          <button
            type="button"
            disabled={isRunning}
            onClick={() => setMode('batch')}
            data-active={mode === 'batch'}
            style={{
              color: mode === 'batch' ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
            }}
            className="glass-segment-btn flex min-h-[40px] items-center justify-center gap-2 py-2 text-sm font-medium cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            <Library className="h-4 w-4" />
            {t('tabBatchMode')}
          </button>
        </div>

        {/* 3dskeys.txt Selector Card */}
        <div className="m3-card glass-refract-rim flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <KeyRound
              className="h-5 w-5 shrink-0"
              style={{ color: parsedKeys ? 'var(--md-primary)' : 'var(--md-on-surface-variant)' }}
            />
            <span
              className="truncate text-sm font-medium"
              style={{ color: parsedKeys ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)' }}
            >
              {keysName && parsedKeys ? keysName : t('keysOptionalConvert')}
            </span>
          </div>
          <input
            ref={keysInputRef}
            type="file"
            accept=".txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handlePickKeys(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            disabled={isRunning}
            onClick={() => keysInputRef.current?.click()}
            className="m3-outlined-btn shrink-0 !min-h-[38px] !py-1.5 !px-3.5 text-xs"
          >
            {t('btnBrowseKeys')}
          </button>
        </div>

        {mode === 'single' ? (
          <div className="flex flex-1 flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="m3-card glass-refract-rim flex flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="max-w-full truncate text-base font-medium">
                  {selectedSource ? selectedSource.name : t('errNoFileSelected')}
                </p>
                {selectedSource && (
                  <p style={{ color: 'var(--md-on-surface-variant)' }} className="text-xs tabular-nums">
                    {formatBytes(selectedSource.size, locale)}
                  </p>
                )}
                <input
                  ref={singleInputRef}
                  type="file"
                  accept=".3ds,.cia"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setSelectedSource(toWebSource(f));
                      setSingleResult(null);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() =>
                    nativeAndroid ? void handleNativeBrowseSingle() : singleInputRef.current?.click()
                  }
                  className="m3-outlined-btn"
                >
                  <FolderOpen className="h-4 w-4" />
                  {t('btnBrowse')}
                </button>
              </div>

              {singleRunning && (
                <div className="space-y-2 px-1">
                  <div className="m3-progress-track">
                    <div
                      className="m3-progress-bar"
                      style={{ width: `${Math.round(singleProgress.fraction * 100)}%` }}
                    />
                  </div>
                  <p className="text-center text-sm tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
                    {singleProgress.message || t('statusIdle')}
                  </p>
                </div>
              )}

              {!singleRunning && singleResult && (
                <div className="space-y-2 text-center">
                  {singleResult.alreadyDecrypted ? (
                    <p className="text-sm font-medium" style={{ color: 'var(--md-success)' }}>
                      {t('alreadyDecryptedMessage')}
                    </p>
                  ) : (
                    <>
                      <p className="text-sm font-medium tabular-nums" style={{ color: 'var(--md-success)' }}>
                        {t('doneInSeconds', { seconds: singleResult.durationSec })}
                      </p>
                      {singleResult.savedPath && (
                        <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                          {t('chdSavedNative', { path: singleResult.savedPath })}
                        </p>
                      )}
                      {(singleResult.trimmedBytes ?? 0) > 0 && (
                        <p className="text-xs tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
                          {t('trimMessage', {
                            saved: singleResult.trimmedBytes!.toLocaleString(locale),
                          })}
                        </p>
                      )}
                      {singleResult.outputBlob && singleResult.outputName && (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadBlobAsync(singleResult.outputBlob!, singleResult.outputName!)
                          }
                          className="m3-outlined-btn mt-1"
                        >
                          <Download className="h-4 w-4" />
                          {t('btnDownload')} ({singleResult.outputName})
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3 pb-2">
              {singleRunning ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="m3-filled-btn"
                  style={{ background: 'var(--md-error)', color: 'var(--md-on-error)' }}
                >
                  {t('btnCancel')}
                </button>
              ) : selectedSource && isCiaFile(selectedSource.name) ? (
                <button
                  type="button"
                  onClick={() => runSingle('to3ds')}
                  className="m3-filled-btn whitespace-nowrap"
                >
                  {t('btnConvertTo3ds')}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={!selectedSource || !parsedKeys}
                    onClick={() => runSingle('decrypt')}
                    className="m3-filled-btn whitespace-nowrap"
                  >
                    {t('btnDecrypt')}
                  </button>
                  <button
                    type="button"
                    disabled={!selectedSource || !parsedKeys}
                    onClick={() => runSingle('encrypt')}
                    className="m3-filled-btn whitespace-nowrap"
                  >
                    {t('btnEncrypt')}
                  </button>
                  <button
                    type="button"
                    disabled={!selectedSource || !is3dsFile(selectedSource.name)}
                    onClick={() => runSingle('toCia')}
                    className="m3-outlined-btn whitespace-nowrap"
                  >
                    {t('btnConvertToCia')}
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-3">
            <div className="flex flex-wrap justify-center gap-2">
              <input
                ref={batchInputRef}
                type="file"
                accept=".3ds,.cia"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addBatchSources(Array.from(e.target.files).map(toWebSource));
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
                  if (e.target.files) addBatchSources(Array.from(e.target.files).map(toWebSource));
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={isRunning}
                onClick={() =>
                  nativeAndroid ? void handleNativeBrowseBatch() : batchInputRef.current?.click()
                }
                className="m3-filled-btn"
              >
                <FolderOpen className="h-4 w-4" />
                {t('btnBrowse')}
              </button>
              {!nativeAndroid && (
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => folderInputRef.current?.click()}
                  className="m3-filled-btn"
                >
                  <Library className="h-4 w-4" />
                  {t('btnBrowseFolder')}
                </button>
              )}
              <button
                type="button"
                disabled={isRunning || batchItems.length === 0}
                onClick={() => setBatchItems([])}
                className="m3-outlined-btn"
              >
                {t('btnClearQueue')}
              </button>
            </div>

            {batchRunning && batchItems.length > 0 && (
              <div
                className="glass-card glass-refract-rim p-4"
                style={{
                  backgroundColor: 'color-mix(in srgb, var(--md-primary-container) 35%, transparent)',
                  borderColor: 'color-mix(in srgb, var(--md-primary) 30%, transparent)',
                }}
              >
                <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                  <span>{t('batchOverallTitle')}</span>
                  <span className="tabular-nums" style={{ color: 'var(--md-primary)' }}>
                    {t('queueFileProgress', {
                      current: completedCount,
                      total: batchItems.length,
                    })}
                    {etaText}
                  </span>
                </div>
                <div className="m3-progress-track">
                  <div
                    className="m3-progress-bar"
                    style={{ width: `${Math.round(overallFraction * 100)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {t('overallProgress', { percent: (overallFraction * 100).toFixed(1) })}
                </p>
              </div>
            )}

            <div className="m3-card glass-refract-rim flex-1 overflow-y-auto p-2 min-h-[200px]">
              {batchItems.length === 0 ? (
                <div
                  className="flex h-full min-h-[180px] items-center justify-center text-sm"
                  style={{ color: 'var(--md-on-surface-variant)' }}
                >
                  {t('dragDropHintBatch')}
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--md-outline-variant)' }}>
                  {batchItems.map((item, idx) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.source.name}</p>
                        {item.status === 'failure' && (
                          <p className="text-xs" style={{ color: 'var(--md-error)' }}>
                            {item.error || t('statusError')}
                          </p>
                        )}
                        {item.status === 'running' && (
                          <p className="text-xs tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
                            {item.message}
                          </p>
                        )}
                        {item.status === 'success' && (
                          <p className="text-xs tabular-nums" style={{ color: 'var(--md-success)' }}>
                            {item.alreadyDecrypted
                              ? t('alreadyDecryptedMessage')
                              : [
                                  item.trimmedBytes && item.trimmedBytes > 0
                                    ? t('trimMessage', {
                                        saved: item.trimmedBytes.toLocaleString(locale),
                                      })
                                    : null,
                                  item.durationSec
                                    ? t('doneInSeconds', { seconds: item.durationSec })
                                    : null,
                                  item.savedPath ? item.savedPath : null,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')}
                          </p>
                        )}
                      </div>

                      {item.status === 'success' && (
                        <div className="flex items-center gap-1.5">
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
                      {item.status === 'running' && (
                        <div className="w-24">
                          <div className="m3-progress-track">
                            <div
                              className="m3-progress-bar"
                              style={{ width: `${Math.round(item.fraction * 100)}%` }}
                            />
                          </div>
                        </div>
                      )}
                      {item.status === 'idle' && (
                        <button
                          type="button"
                          disabled={isRunning}
                          onClick={() =>
                            setBatchItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="glass-press flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full opacity-75 hover:bg-white/10 hover:opacity-100 cursor-pointer disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3 pb-2">
              {batchRunning ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="m3-filled-btn"
                  style={{ background: 'var(--md-error)', color: 'var(--md-on-error)' }}
                >
                  {t('btnCancel')}
                </button>
              ) : (
                <>
                  {(!batchItems.some((i) => isCiaFile(i.source.name)) ||
                    batchItems.some((i) => is3dsFile(i.source.name))) && (
                    <>
                      <button
                        type="button"
                        disabled={batchItems.length === 0 || !parsedKeys}
                        onClick={() => runBatch('decrypt')}
                        className="m3-filled-btn whitespace-nowrap"
                      >
                        {t('btnDecrypt')}
                      </button>
                      <button
                        type="button"
                        disabled={batchItems.length === 0 || !parsedKeys}
                        onClick={() => runBatch('encrypt')}
                        className="m3-filled-btn whitespace-nowrap"
                      >
                        {t('btnEncrypt')}
                      </button>
                      <button
                        type="button"
                        disabled={batchItems.length === 0}
                        onClick={() => runBatch('toCia')}
                        className="m3-outlined-btn whitespace-nowrap"
                      >
                        {t('btnConvertToCia')}
                      </button>
                    </>
                  )}
                  {batchItems.some((i) => isCiaFile(i.source.name)) && (
                    <button
                      type="button"
                      disabled={batchItems.length === 0}
                      onClick={() => runBatch('to3ds')}
                      className="m3-filled-btn whitespace-nowrap"
                    >
                      {t('btnConvertTo3ds')}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </DragDropZone>
  );
};
