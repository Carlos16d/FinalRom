import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  FolderOpen,
  Info,
  MinusCircle,
} from 'lucide-react';
import { useApp } from '../components/AppContext';
import { DragDropZone } from '../components/DragDropZone';
import {
  applyRomPatch,
  CompatibilityResult,
  getExtension,
  getPatchFormatName,
  isSupportedPatch,
  PatchCheck,
  verifyPatchCompatibility,
} from '../engines/patcher';
import {
  isNativeAndroid,
  pickNativeFiles,
  runNativePatchJob,
  verifyNativePatch,
} from '../utils/androidNative';
import { downloadBlobAsync, formatBytes, getStem } from '../utils/format';

type PatchSource =
  | { kind: 'web'; name: string; size: number; file: File }
  | { kind: 'native'; name: string; size: number; uri: string };

interface PatchUiResult {
  format: string;
  checks: PatchCheck[];
  blob?: Blob;
  filename: string;
  savedPath?: string;
  durationSec: string;
}

export const PatcherTab: React.FC = () => {
  const { settings, locale, t, showError, showSaved } = useApp();
  const [nativeAndroid] = useState(() => isNativeAndroid());

  const [romSource, setRomSource] = useState<PatchSource | null>(null);
  const [patchSource, setPatchSource] = useState<PatchSource | null>(null);
  const [compatibility, setCompatibility] = useState<CompatibilityResult>('unverifiable');
  const [checkingCompat, setCheckingCompat] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ fraction: number; message: string }>({
    fraction: 0,
    message: '',
  });
  const [result, setResult] = useState<PatchUiResult | null>(null);

  const romInputRef = useRef<HTMLInputElement>(null);
  const patchInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    if (!romSource || !patchSource) {
      setCompatibility('unverifiable');
      setCheckingCompat(false);
      return;
    }
    setCheckingCompat(true);
    if (romSource.kind === 'native' && patchSource.kind === 'native') {
      const res = verifyNativePatch(patchSource.uri, patchSource.name, romSource.uri);
      if (active) {
        setCompatibility(res);
        setCheckingCompat(false);
      }
      return;
    }
    if (romSource.kind === 'web' && patchSource.kind === 'web') {
      verifyPatchCompatibility(patchSource.file, romSource.file).then((res) => {
        if (active) {
          setCompatibility(res);
          setCheckingCompat(false);
        }
      });
      return () => {
        active = false;
      };
    }
    setCompatibility('unverifiable');
    setCheckingCompat(false);
    return () => {
      active = false;
    };
  }, [romSource, patchSource]);

  const toWebSource = (file: File): PatchSource => ({
    kind: 'web',
    name: file.name,
    size: file.size,
    file,
  });

  const assignDropped = (files: File[]) => {
    for (const f of files) {
      if (isSupportedPatch(f.name)) {
        setPatchSource(toWebSource(f));
      } else {
        setRomSource(toWebSource(f));
      }
    }
    setResult(null);
  };

  const handleBrowseRom = async () => {
    if (!nativeAndroid) {
      romInputRef.current?.click();
      return;
    }
    const picked = await pickNativeFiles(false);
    if (picked.length === 0) return;
    const f = picked[0];
    setRomSource({ kind: 'native', name: f.name, size: f.size, uri: f.uri });
    setResult(null);
  };

  const handleBrowsePatch = async () => {
    if (!nativeAndroid) {
      patchInputRef.current?.click();
      return;
    }
    const picked = await pickNativeFiles(false);
    if (picked.length === 0) return;
    const f = picked[0];
    setPatchSource({ kind: 'native', name: f.name, size: f.size, uri: f.uri });
    setResult(null);
  };

  const handleApplyPatch = async () => {
    if (!romSource || !patchSource || !isSupportedPatch(patchSource.name)) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    setProgress({ fraction: 0, message: t('statusPatching') });
    setResult(null);

    const start = performance.now();
    const ext = getExtension(romSource.name);
    const stem = getStem(romSource.name);
    const filename = ext ? `${stem}_patched.${ext}` : `${stem}_patched`;

    try {
      if (romSource.kind === 'native' && patchSource.kind === 'native') {
        const res = await runNativePatchJob({
          romUri: romSource.uri,
          patchUri: patchSource.uri,
          patchName: patchSource.name,
          outputName: filename,
          ignoreChecksum: settings.ignoreChecksum,
          signal: ctrl.signal,
          onProgress: (fraction, message) => setProgress({ fraction, message }),
        });
        const durationSec = ((performance.now() - start) / 1000).toFixed(2);
        const uiRes: PatchUiResult = {
          format: res.format || getPatchFormatName(patchSource.name) || '',
          checks: res.checks,
          filename: res.outputName || filename,
          savedPath: res.savedPath,
          durationSec,
        };
        setResult(uiRes);
        showSaved(res.savedPath || uiRes.filename, undefined, `${durationSec}s`);
      } else if (romSource.kind === 'web' && patchSource.kind === 'web') {
        const report = await applyRomPatch(
          romSource.file,
          patchSource.file,
          settings.ignoreChecksum,
        );
        const durationSec = ((performance.now() - start) / 1000).toFixed(2);
        const blob = new Blob([report.output.buffer as ArrayBuffer], {
          type: 'application/octet-stream',
        });
        const saved = await downloadBlobAsync(blob, filename);
        setResult({
          format: report.format,
          checks: report.checks,
          blob,
          filename,
          savedPath: saved.savedPath,
          durationSec,
        });
        showSaved(saved.savedPath || filename, blob, `${durationSec}s`);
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

  const patchFormat = patchSource ? getPatchFormatName(patchSource.name) : null;

  return (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div className="flex-1 space-y-4 overflow-y-auto">
        {/* Base ROM Card */}
        <DragDropZone
          hintText={t('dragDropHintRom')}
          compact
          onFilesDropped={(files) => {
            if (files.length === 1) {
              setRomSource(toWebSource(files[0]));
              setResult(null);
            } else {
              assignDropped(files);
            }
          }}
        >
          <div className="m3-card glass-refract-rim flex flex-col items-center gap-2.5 p-5 text-center">
            <span className="text-xs font-semibold uppercase tracking-wide opacity-75">
              {t('romFile')}
            </span>
            <p className="max-w-full truncate text-base font-medium">
              {romSource ? romSource.name : t('errNoFileSelected')}
            </p>
            {romSource && (
              <p className="text-xs tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
                {formatBytes(romSource.size, locale)}
              </p>
            )}
            <input
              ref={romInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setRomSource(toWebSource(f));
                  setResult(null);
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={running}
              onClick={() => void handleBrowseRom()}
              className="m3-filled-btn mt-1"
            >
              <FolderOpen className="h-4 w-4" />
              {t('btnBrowseRom')}
            </button>
          </div>
        </DragDropZone>

        {/* Patch File Card */}
        <DragDropZone
          hintText={t('dragDropHintPatch')}
          compact
          onFilesDropped={(files) => {
            if (files.length === 1) {
              setPatchSource(toWebSource(files[0]));
              setResult(null);
            } else {
              assignDropped(files);
            }
          }}
        >
          <div className="m3-card glass-refract-rim flex flex-col items-center gap-2.5 p-5 text-center">
            <span className="text-xs font-semibold uppercase tracking-wide opacity-75">
              {t('patchFile')}
            </span>
            <div className="flex max-w-full flex-wrap items-center justify-center gap-2">
              <p className="max-w-full truncate text-base font-medium">
                {patchSource ? patchSource.name : t('errNoPatchSelected')}
              </p>
              {patchSource &&
                (patchFormat ? (
                  <span
                    className="font-mono-plex text-xs font-semibold"
                    style={{ color: 'var(--md-primary)' }}
                  >
                    · {patchFormat}
                  </span>
                ) : (
                  <span className="text-xs font-medium" style={{ color: 'var(--md-error)' }}>
                    · {t('errUnsupportedPatch')}
                  </span>
                ))}
            </div>
            <input
              ref={patchInputRef}
              type="file"
              accept=".ips,.ips32,.ups,.bps,.ppf,.aps,.ebp,.dps,.jmp,.xdelta,.xdelta3,.xd,.vcdiff"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setPatchSource(toWebSource(f));
                  setResult(null);
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={running}
              onClick={() => void handleBrowsePatch()}
              className="m3-filled-btn mt-1"
            >
              <FileCode2 className="h-4 w-4" />
              {t('btnBrowsePatch')}
            </button>
          </div>
        </DragDropZone>

        {/* Pre-patch Compatibility Banner */}
        {romSource && patchSource && (
          <div>
            {checkingCompat ? (
              <div className="flex items-center justify-center gap-2 py-2 text-sm">
                <div
                  className="h-4 w-4 animate-spin rounded-full border-2 border-t-transparent"
                  style={{ borderColor: 'var(--md-primary)', borderTopColor: 'transparent' }}
                />
                <span>{t('patchCompatibilityChecking')}</span>
              </div>
            ) : (
              <div
                className="flex items-center gap-3 rounded-2xl border p-3.5 text-sm backdrop-blur-xl"
                style={
                  compatibility === 'compatible'
                    ? {
                        backgroundColor: 'color-mix(in srgb, var(--md-success) 14%, transparent)',
                        borderColor: 'color-mix(in srgb, var(--md-success) 40%, transparent)',
                        color: 'var(--md-success)',
                      }
                    : compatibility === 'incompatible'
                      ? {
                          backgroundColor: 'color-mix(in srgb, var(--md-warning) 14%, transparent)',
                          borderColor: 'color-mix(in srgb, var(--md-warning) 40%, transparent)',
                          color: 'var(--md-warning)',
                        }
                      : {
                          background: 'var(--glass-bg)',
                          borderColor: 'var(--glass-border)',
                          color: 'var(--md-on-surface-variant)',
                        }
                }
              >
                {compatibility === 'compatible' && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                {compatibility === 'incompatible' && <AlertTriangle className="h-5 w-5 shrink-0" />}
                {compatibility === 'unverifiable' && <Info className="h-5 w-5 shrink-0" />}
                <span className="font-medium">
                  {compatibility === 'compatible'
                    ? t('patchCompatibilityCompatible')
                    : compatibility === 'incompatible'
                      ? t('patchCompatibilityIncompatible')
                      : t('patchCompatibilityUnverifiable')}
                </span>
              </div>
            )}
          </div>
        )}

        {running && (
          <div className="space-y-2">
            <div className="m3-progress-track">
              {nativeAndroid ? (
                <div
                  className="m3-progress-bar"
                  style={{ width: `${Math.round(progress.fraction * 100)}%` }}
                />
              ) : (
                <div className="m3-progress-indeterminate" />
              )}
            </div>
            <p className="text-center text-sm tabular-nums" style={{ color: 'var(--md-on-surface-variant)' }}>
              {progress.message || t('statusPatching')}
            </p>
          </div>
        )}

        {/* Patch Result & Report */}
        {!running && result && (
          <div className="space-y-3">
            <p className="text-center text-sm font-medium tabular-nums" style={{ color: 'var(--md-success)' }}>
              {t('doneInSeconds', { seconds: result.durationSec })}
            </p>
            {result.savedPath && (
              <p className="text-center text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                {t('chdSavedNative', { path: result.savedPath })}
              </p>
            )}
            <div className="glass-card glass-refract-rim p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  {t('patchReportFormat', { format: result.format })}
                </span>
                {result.blob && (
                  <button
                    type="button"
                    onClick={() => void downloadBlobAsync(result.blob!, result.filename)}
                    className="m3-outlined-btn !min-h-[38px] !py-1 !px-3 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t('btnDownload')}
                  </button>
                )}
              </div>
              {result.checks.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {t('patchReportNoChecksums')}
                </p>
              ) : (
                <div className="space-y-1.5 pt-1">
                  {result.checks.map((chk) => (
                    <div key={chk.label} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        {chk.outcome === 'passed' ? (
                          <CheckCircle2
                            className="h-4 w-4"
                            style={{ color: 'var(--md-success)' }}
                          />
                        ) : (
                          <MinusCircle
                            className="h-4 w-4"
                            style={{ color: 'var(--md-on-surface-variant)' }}
                          />
                        )}
                        <span>{chk.label}</span>
                      </div>
                      <span
                        style={{
                          color:
                            chk.outcome === 'passed'
                              ? 'var(--md-success)'
                              : 'var(--md-on-surface-variant)',
                        }}
                      >
                        {chk.outcome === 'passed'
                          ? t('checkOutcomePassed')
                          : t('checkOutcomeSkipped')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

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
            disabled={!romSource || !patchSource || !patchFormat}
            onClick={() => void handleApplyPatch()}
            className="m3-filled-btn"
          >
            {t('btnPatch')}
          </button>
        )}
      </div>
    </div>
  );
};
