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
  PatchReport,
  verifyPatchCompatibility,
} from '../engines/patcher';
import { downloadBlobAsync, getStem } from '../utils/format';

export const PatcherTab: React.FC = () => {
  const { settings, t, showError, showSaved } = useApp();

  const [romFile, setRomFile] = useState<File | null>(null);
  const [patchFile, setPatchFile] = useState<File | null>(null);
  const [compatibility, setCompatibility] = useState<CompatibilityResult>('unverifiable');
  const [checkingCompat, setCheckingCompat] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{
    report: PatchReport;
    blob: Blob;
    filename: string;
    durationSec: string;
  } | null>(null);

  const romInputRef = useRef<HTMLInputElement>(null);
  const patchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    if (!romFile || !patchFile) {
      setCompatibility('unverifiable');
      setCheckingCompat(false);
      return;
    }
    setCheckingCompat(true);
    verifyPatchCompatibility(patchFile, romFile).then((res) => {
      if (active) {
        setCompatibility(res);
        setCheckingCompat(false);
      }
    });
    return () => {
      active = false;
    };
  }, [romFile, patchFile]);

  const assignDropped = (files: File[]) => {
    for (const f of files) {
      if (isSupportedPatch(f.name)) {
        setPatchFile(f);
      } else {
        setRomFile(f);
      }
    }
    setResult(null);
  };

  const handleApplyPatch = async () => {
    if (!romFile || !patchFile || !isSupportedPatch(patchFile.name)) return;
    setRunning(true);
    setResult(null);
    const start = performance.now();
    try {
      const report = await applyRomPatch(romFile, patchFile, settings.ignoreChecksum);
      const durationSec = ((performance.now() - start) / 1000).toFixed(2);
      const ext = getExtension(romFile.name);
      const stem = getStem(romFile.name);
      const filename = ext ? `${stem}_patched.${ext}` : `${stem}_patched`;
      const blob = new Blob([report.output.buffer as ArrayBuffer], {
        type: 'application/octet-stream',
      });
      const saved = await downloadBlobAsync(blob, filename);
      setResult({ report, blob, filename, durationSec });
      showSaved(saved.savedPath || filename, blob, `${durationSec}s`);
    } catch (err) {
      showError(err instanceof Error ? err.message : String(err));
    } finally {
      setRunning(false);
    }
  };

  const patchFormat = patchFile ? getPatchFormatName(patchFile.name) : null;

  return (
    <div className="flex h-full flex-col justify-between gap-4 p-4">
      <div className="flex-1 space-y-4 overflow-y-auto">
        {/* Base ROM Card */}
        <DragDropZone
          hintText={t('dragDropHintRom')}
          compact
          onFilesDropped={(files) => {
            if (files.length === 1) {
              setRomFile(files[0]);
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
              {romFile ? romFile.name : t('errNoFileSelected')}
            </p>
            <input
              ref={romInputRef}
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setRomFile(f);
                  setResult(null);
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={running}
              onClick={() => romInputRef.current?.click()}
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
              setPatchFile(files[0]);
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
                {patchFile ? patchFile.name : t('errNoPatchSelected')}
              </p>
              {patchFile &&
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
                  setPatchFile(f);
                  setResult(null);
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={running}
              onClick={() => patchInputRef.current?.click()}
              className="m3-filled-btn mt-1"
            >
              <FileCode2 className="h-4 w-4" />
              {t('btnBrowsePatch')}
            </button>
          </div>
        </DragDropZone>

        {/* Pre-patch Compatibility Banner */}
        {romFile && patchFile && (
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
              <div className="m3-progress-indeterminate" />
            </div>
            <p className="text-center text-sm" style={{ color: 'var(--md-on-surface-variant)' }}>
              {t('statusPatching')}
            </p>
          </div>
        )}

        {/* Patch Result & Report */}
        {!running && result && (
          <div className="space-y-3">
            <p className="text-center text-sm font-medium tabular-nums" style={{ color: 'var(--md-success)' }}>
              {t('doneInSeconds', { seconds: result.durationSec })}
            </p>
            <div className="glass-card glass-refract-rim p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">
                  {t('patchReportFormat', { format: result.report.format })}
                </span>
                <button
                  type="button"
                  onClick={() => void downloadBlobAsync(result.blob, result.filename)}
                  className="m3-outlined-btn !min-h-[38px] !py-1 !px-3 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t('btnDownload')}
                </button>
              </div>
              {result.report.checks.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--md-on-surface-variant)' }}>
                  {t('patchReportNoChecksums')}
                </p>
              ) : (
                <div className="space-y-1.5 pt-1">
                  {result.report.checks.map((chk) => (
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
        <button
          type="button"
          disabled={running || !romFile || !patchFile || !patchFormat}
          onClick={handleApplyPatch}
          className="m3-filled-btn"
        >
          {t('btnPatch')}
        </button>
      </div>
    </div>
  );
};
