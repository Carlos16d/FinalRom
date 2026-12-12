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
  inspectSwitchPackages,
  mergeSwitchPackages,
  packFolderToNsp,
  readPfs0Entries,
  readXciEntries,
  splitSwitchPackage,
  SwitchContainerEntry,
  SwitchSplitPackageInfo,
  validateProdKeys,
} from '../engines/switchTools';
import {
  inspectNativeSwitch,
  inspectNativeSwitchPackages,
  isNativeAndroid,
  pickNativeFiles,
  pickNativeFolder,
  readNativeTextFile,
  runNativeSwitchJob,
} from '../utils/androidNative';
import { downloadBlobAsync, formatBytes, getExtension, getStem } from '../utils/format';

type SwitchAction = 'merge' | 'toFolder' | 'fromFolder' | 'unmerge' | 'compress' | 'decompress';

type SwitchFileSource =
  | { kind: 'web'; name: string; size: number; file: File }
  | { kind: 'native'; name: string; size: number; uri: string };

interface QueuedSwitchFile {
  id: string;
  source: SwitchFileSource;
  entries?: SwitchContainerEntry[];
  error?: string;
  splitPackages?: SwitchSplitPackageInfo[];
  selectedSplitIds?: string[];
  splitScanning?: boolean;
  splitError?: string;
  splitNeedsKeys?: boolean;
}

interface QueuedSwitchFolder {
  id: string;
  name: string;
  fileCount: number;
  totalBytes: number;
  files?: File[];
  nativeUri?: string;
}

const STORAGE_SWITCH_KEYS_TEXT = 'finalrom_switch_keys_text_v1';
const STORAGE_SWITCH_KEYS_NAME = 'finalrom_switch_keys_name_v1';

export const SwitchTab: React.FC = () => {
  const { locale, t, showError, showInfo, showSaved } = useApp();
  const [nativeAndroid] = useState(() => isNativeAndroid());

  const [action, setAction] = useState<SwitchAction>('merge');
  const [folderTarget, setFolderTarget] = useState<'both' | 'exefs' | 'romfs' | 'nca'>('both');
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

  const scanSplitItem = async (
    itemId: string,
    source: SwitchFileSource,
    activeKeysText: string | null,
  ) => {
    setSplitFiles((prev) =>
      prev.map((q) =>
        q.id === itemId
          ? { ...q, splitScanning: true, splitError: undefined, splitNeedsKeys: false }
          : q,
      ),
    );
    try {
      let pkgs: SwitchSplitPackageInfo[];
      if (source.kind === 'native') {
        await Promise.resolve();
        const res = inspectNativeSwitchPackages(source.uri, source.name, activeKeysText ?? '');
        if (res.error) {
          setSplitFiles((prev) =>
            prev.map((q) =>
              q.id === itemId
                ? {
                    ...q,
                    splitScanning: false,
                    splitPackages: undefined,
                    splitError: res.needsKeys ? undefined : res.error,
                    splitNeedsKeys: Boolean(res.needsKeys),
                  }
                : q,
            ),
          );
          return;
        }
        pkgs = res.packages ?? [];
      } else {
        pkgs = await inspectSwitchPackages(source.file, activeKeysText ?? '');
      }

      setSplitFiles((prev) =>
        prev.map((q) => {
          if (q.id !== itemId) return q;
          const prevSel = q.selectedSplitIds;
          const validIds = new Set(pkgs.map((p) => p.id));
          const nextSel =
            prevSel !== undefined
              ? prevSel.filter((id) => validIds.has(id))
              : pkgs.map((p) => p.id);
          return {
            ...q,
            splitScanning: false,
            splitPackages: pkgs,
            selectedSplitIds: nextSel,
            splitError: pkgs.length === 0 ? t('switchSplitNoPackages') : undefined,
            splitNeedsKeys: false,
          };
        }),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const needsKeys = /prod\.keys|header_key|titlekek|key_area_key/i.test(msg);
      setSplitFiles((prev) =>
        prev.map((q) =>
          q.id === itemId
            ? {
                ...q,
                splitScanning: false,
                splitPackages: undefined,
                splitError: needsKeys ? undefined : msg,
                splitNeedsKeys: needsKeys,
              }
            : q,
        ),
      );
    }
  };

  const splitFilesRef = useRef(splitFiles);
  splitFilesRef.current = splitFiles;

  useEffect(() => {
    for (const item of splitFilesRef.current) {
      void scanSplitItem(item.id, item.source, keysText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keysText]);

  const toggleSplitPackage = (itemId: string, pkgId: string) => {
    setSplitFiles((prev) =>
      prev.map((q) => {
        if (q.id !== itemId) return q;
        const cur = q.selectedSplitIds ?? [];
        const next = cur.includes(pkgId) ? cur.filter((id) => id !== pkgId) : [...cur, pkgId];
        return { ...q, selectedSplitIds: next };
      }),
    );
  };

  const setAllSplitPackages = (itemId: string, selectAll: boolean) => {
    setSplitFiles((prev) =>
      prev.map((q) => {
        if (q.id !== itemId) return q;
        return {
          ...q,
          selectedSplitIds: selectAll ? (q.splitPackages ?? []).map((p) => p.id) : [],
        };
      }),
    );
  };

  const addWebFiles = (files: File[]) => {
    if (action === 'fromFolder') return;
    const allowed = allowedExtsFor(action);
    const valid = files.filter((f) => allowed.includes(getExtension(f.name)));
    if (valid.length === 0) {
      if (files.length > 0) showError(t('errInvalidFileType'));
      return;
    }

    const existingKeys = new Set(currentList.map((q) => `${q.source.name}:${q.source.size}`));
    const added: Array<{ id: string; source: SwitchFileSource; file: File; queueItem: QueuedSwitchFile }> = [];
    for (const f of valid) {
      const key = `${f.name}:${f.size}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      const id = `${key}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const source: SwitchFileSource = { kind: 'web', name: f.name, size: f.size, file: f };
      added.push({
        id,
        source,
        file: f,
        queueItem: { id, source, splitScanning: action === 'unmerge' },
      });
    }
    if (added.length === 0) return;

    setCurrentList((prev) => {
      const seen = new Set(prev.map((q) => `${q.source.name}:${q.source.size}`));
      const toAppend = added
        .filter((a) => !seen.has(`${a.file.name}:${a.file.size}`))
        .map((a) => a.queueItem);
      return toAppend.length > 0 ? [...prev, ...toAppend] : prev;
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
      if (action === 'unmerge') {
        void scanSplitItem(item.id, item.source, keysText);
      }
    }
  };

  const handleNativeBrowseFiles = async () => {
    if (action === 'fromFolder') return;
    const picked = await pickNativeFiles(true);
    if (picked.length === 0) return;

    const allowed = allowedExtsFor(action);
    const valid = picked.filter((f) => allowed.includes(getExtension(f.name)));
    if (valid.length === 0) {
      showError(t('errInvalidFileType'));
      return;
    }

    const existingKeys = new Set(currentList.map((q) => `${q.source.name}:${q.source.size}`));
    const added: QueuedSwitchFile[] = [];
    for (const f of valid) {
      const key = `${f.name}:${f.size}`;
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      const insp = inspectNativeSwitch(f.uri, f.name);
      added.push({
        id: `${key}-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        source: { kind: 'native', name: f.name, size: f.size, uri: f.uri },
        entries: insp.entries,
        error: insp.error,
        splitScanning: action === 'unmerge',
      });
    }
    if (added.length === 0) return;

    setCurrentList((prev) => {
      const seen = new Set(prev.map((q) => `${q.source.name}:${q.source.size}`));
      const toAppend = added.filter((a) => !seen.has(`${a.source.name}:${a.source.size}`));
      return toAppend.length > 0 ? [...prev, ...toAppend] : prev;
    });

    if (action === 'unmerge') {
      for (const item of added) {
        void scanSplitItem(item.id, item.source, keysText);
      }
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
        fileCount: dropped.files.length,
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
        fileCount: files.length,
        totalBytes,
      },
    ]);
  };

  const handleNativeBrowseFolder = async () => {
    const folder = await pickNativeFolder();
    if (!folder) return;
    setFromFolderQueue((prev) => [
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

  const applyKeysText = (name: string, text: string) => {
    const info = validateProdKeys(text);
    if (info.keyCount === 0) {
      throw new Error('No valid keys found in prod.keys');
    }
    localStorage.setItem(STORAGE_SWITCH_KEYS_TEXT, text);
    localStorage.setItem(STORAGE_SWITCH_KEYS_NAME, name);
    setKeysText(text);
    setKeysName(`${name} (${info.keyCount} keys)`);
    setKeysValid(info.hasHeaderKey);
  };

  const handlePickKeys = async (file: File) => {
    try {
      const text = await file.text();
      applyKeysText(file.name, text);
    } catch (err) {
      showError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleBrowseKeys = async () => {
    if (!nativeAndroid) {
      keysInputRef.current?.click();
      return;
    }
    const picked = await pickNativeFiles(false);
    if (picked.length === 0) return;
    const f = picked[0];
    try {
      const text = readNativeTextFile(f.uri);
      applyKeysText(f.name, text);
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
      const allNative = mergeFiles.every((m) => m.source.kind === 'native');
      if (allNative) {
        const first = mergeFiles[0].source as { kind: 'native'; name: string; uri: string };
        const outputName = `${getStem(first.name)}_merged.nsp`;
        const res = await runNativeSwitchJob({
          action: 'merge',
          uris: mergeFiles.map((m) => (m.source as { uri: string }).uri),
          names: mergeFiles.map((m) => m.source.name),
          outputName,
          signal: ctrl.signal,
          onProgress: (fraction, message) => setProgress({ message, fraction }),
        });
        const dur = ((performance.now() - start) / 1000).toFixed(2);
        const count = res.memberCount ?? 0;
        showSaved(
          res.savedPath || res.outputName,
          undefined,
          `${dur}s${count ? ` · ${count} files` : ''}`,
        );
      } else {
        const res = await mergeSwitchPackages(
          mergeFiles.map((m) => (m.source as { file: File }).file),
          (message, fraction) => setProgress({ message, fraction }),
          ctrl.signal,
        );
        const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
        const dur = ((performance.now() - start) / 1000).toFixed(2);
        showSaved(
          saved.savedPath || res.outputName,
          res.outputBlob,
          `${dur}s · ${res.memberCount} files`,
        );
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

  const handleToFolder = async () => {
    if (toFolderFiles.length === 0) return;
    const isNcaMode = folderTarget === 'nca';
    if (!isNcaMode && (!keysText || !keysValid)) {
      showError(t('switchKeysRequired'));
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    setProgress({
      message: isNcaMode ? t('switchStatusUnpackingNca') : t('switchStatusUnpacking'),
      fraction: 0,
    });
    const start = performance.now();

    try {
      const allNative = toFolderFiles.every((q) => q.source.kind === 'native');
      if (allNative) {
        const first = toFolderFiles[0].source;
        const res = await runNativeSwitchJob({
          action: 'toFolder',
          uris: toFolderFiles.map((q) => (q.source as { uri: string }).uri),
          names: toFolderFiles.map((q) => q.source.name),
          outputName: `${getStem(first.name)}_folder`,
          keysText: keysText ?? '',
          extractTarget: folderTarget,
          signal: ctrl.signal,
          onProgress: (fraction, message) => setProgress({ message, fraction }),
        });
        const dur = ((performance.now() - start) / 1000).toFixed(2);
        const verLabel = res.displayVersion
          ? res.updateVersion
            ? `${res.displayVersion} (v${res.updateVersion})`
            : res.displayVersion
          : res.updateVersion
            ? `v${res.updateVersion}`
            : '';
        const updBadge = res.appliedUpdate
          ? verLabel
            ? ` · ${t('switchUpdateAppliedBadge', { version: verLabel })}`
            : ` · ${t('switchUpdateAppliedSimple')}`
          : '';
        showSaved(
          res.savedPath || res.outputName,
          undefined,
          `${dur}s${res.entryCount ? ` · ${res.entryCount} files` : ''}${updBadge}`,
        );
      } else {
        const res = await extractSwitchExeFsRomFsZip(
          toFolderFiles.map((q) => (q.source as { file: File }).file),
          keysText ?? '',
          (msg, frac) =>
            setProgress({
              message: `${isNcaMode ? t('switchStatusUnpackingNca') : t('switchStatusUnpacking')} · ${msg}`,
              fraction: frac,
            }),
          ctrl.signal,
          folderTarget,
        );
        const saved = await downloadBlobAsync(res.outputBlob, res.outputName);
        const dur = ((performance.now() - start) / 1000).toFixed(2);
        const verLabel = res.displayVersion
          ? res.updateVersion
            ? `${res.displayVersion} (v${res.updateVersion})`
            : res.displayVersion
          : res.updateVersion
            ? `v${res.updateVersion}`
            : '';
        const updBadge = res.appliedUpdate
          ? verLabel
            ? ` · ${t('switchUpdateAppliedBadge', { version: verLabel })}`
            : ` · ${t('switchUpdateAppliedSimple')}`
          : '';
        showSaved(
          saved.savedPath || res.outputName,
          res.outputBlob,
          `${dur}s · ${res.entryCount} files${updBadge}`,
        );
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

  const handleFromFolder = async () => {
    if (fromFolderQueue.length === 0) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    const total = fromFolderQueue.length;
    const start = performance.now();
    let ok = 0;
    let lastOut: { blob?: Blob; name: string; count?: number } | null = null;

    try {
      for (let i = 0; i < total; i++) {
        if (ctrl.signal.aborted) break;
        const folder = fromFolderQueue[i];
        setProgress({
          message: `${t('switchStatusPacking')} (${i + 1}/${total})`,
          fraction: i / total,
        });
        if (folder.nativeUri) {
          const res = await runNativeSwitchJob({
            action: 'fromFolder',
            uris: [folder.nativeUri],
            names: [folder.name],
            outputName: `${folder.name}.nsp`,
            keysText: keysText ?? '',
            signal: ctrl.signal,
            onProgress: (frac, msg) =>
              setProgress({
                message: msg || t('switchStatusPacking'),
                fraction: (i + frac) / total,
              }),
          });
          lastOut = {
            name: res.savedPath || res.outputName,
            count: res.entryCount,
          };
          ok++;
        } else if (folder.files) {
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
      }
      if (!ctrl.signal.aborted && ok > 0) {
        const dur = ((performance.now() - start) / 1000).toFixed(2);
        if (total === 1 && lastOut) {
          showSaved(
            lastOut.name,
            lastOut.blob,
            `${dur}s${lastOut.count ? ` · ${lastOut.count} files` : ''}`,
          );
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

  const handleSplit = async () => {
    const activeItems = splitFiles.filter((q) => (q.selectedSplitIds?.length ?? 0) > 0);
    if (activeItems.length === 0) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    const total = activeItems.length;
    const start = performance.now();
    let ok = 0;
    let totalPkgs = 0;
    let lastOut = '';
    let lastBlob: Blob | undefined;
    let lastCount = 0;
    try {
      for (let i = 0; i < total; i++) {
        if (ctrl.signal.aborted) break;
        const item = activeItems[i];
        const src = item.source;
        const selectedIds = item.selectedSplitIds ?? [];
        if (src.kind === 'native') {
          const res = await runNativeSwitchJob({
            action: 'split',
            uris: [src.uri],
            names: [src.name],
            outputName: src.name,
            keysText: keysText ?? '',
            extractTarget: JSON.stringify(selectedIds),
            signal: ctrl.signal,
            onProgress: (frac, msg) =>
              setProgress({ message: msg || t('statusUnmerging'), fraction: (i + frac) / total }),
          });
          lastOut = res.savedPath || res.outputName;
          lastBlob = undefined;
          lastCount = res.memberCount ?? 0;
          totalPkgs += res.packageCount ?? 1;
          ok++;
        } else {
          const res = await splitSwitchPackage(
            src.file,
            keysText ?? '',
            selectedIds,
            (msg, frac) =>
              setProgress({
                message: `${t('statusUnmerging')} · ${msg}`,
                fraction: (i + frac) / total,
              }),
            ctrl.signal,
          );
          for (const pkg of res.outputs) {
            if (ctrl.signal.aborted) break;
            const saved = await downloadBlobAsync(pkg.outputBlob, pkg.outputName);
            lastOut = saved.savedPath || pkg.outputName;
            lastBlob = res.outputs.length === 1 && total === 1 ? pkg.outputBlob : undefined;
            totalPkgs++;
          }
          lastCount = res.totalMembers;
          ok++;
        }
      }
      if (!ctrl.signal.aborted && ok > 0) {
        const dur = ((performance.now() - start) / 1000).toFixed(2);
        if (total === 1) {
          showSaved(
            lastOut,
            totalPkgs === 1 ? lastBlob : undefined,
            `${dur}s · ${totalPkgs} .nsp${lastCount ? ` · ${lastCount} files` : ''}`,
          );
        } else {
          showInfo(`${t('queueDoneSummary', { ok, total })} · ${totalPkgs} .nsp (${dur}s)`);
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
    (action === 'toFolder' && folderTarget !== 'nca') ||
    action === 'fromFolder' ||
    action === 'unmerge' ||
    action === 'compress';
  const selectedSplitCount = splitFiles.reduce(
    (sum, item) => sum + (item.selectedSplitIds?.length ?? 0),
    0,
  );
  const splitBusyScanning = splitFiles.some((item) => item.splitScanning);

  return (
    <DragDropZone
      hintText={hintText}
      onFilesDropped={isFolderMode ? undefined : addWebFiles}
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
                aria-pressed={selected}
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

        {action === 'toFolder' && (
          <div
            role="radiogroup"
            aria-label="ExeFS / RomFS"
            className="glass-segmented grid grid-cols-2 sm:grid-cols-4 gap-1 !rounded-3xl sm:!rounded-full p-1.5"
          >
            {(
              [
                { id: 'both', label: t('switchTargetBoth') },
                { id: 'exefs', label: t('switchTargetExefs') },
                { id: 'romfs', label: t('switchTargetRomfs') },
                { id: 'nca', label: t('switchTargetNca') },
              ] as const
            ).map((opt) => {
              const active = folderTarget === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={running}
                  data-active={active}
                  onClick={() => setFolderTarget(opt.id)}
                  style={{
                    color: active ? 'var(--md-on-surface)' : 'var(--md-on-surface-variant)',
                  }}
                  className="glass-segment-btn min-h-[36px] px-2 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Queue controls */}
        <div className="flex justify-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={allowedExtsFor(action).map((e) => `.${e}`).join(',')}
            className="hidden"
            onChange={(e) => {
              if (e.target.files) addWebFiles(Array.from(e.target.files));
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
              if (isFolderMode) {
                if (nativeAndroid) void handleNativeBrowseFolder();
                else folderInputRef.current?.click();
              } else {
                if (nativeAndroid) void handleNativeBrowseFiles();
                else fileInputRef.current?.click();
              }
            }}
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
                  <p className="max-w-md">
                    {folderTarget === 'nca'
                      ? t('switchEmptyToFolderNca')
                      : t('switchEmptyToFolder')}
                  </p>
                </>
              ) : action === 'fromFolder' ? (
                <>
                  <FolderInput className="h-10 w-10 opacity-55" />
                  <p className="max-w-md">{t('switchEmptyFromFolder')}</p>
                </>
              ) : action === 'unmerge' ? (
                <>
                  <GitFork className="h-10 w-10 opacity-55" />
                  <p className="max-w-md">{t('switchEmptySplit')}</p>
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
                          files: folder.fileCount,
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
                <div key={item.id} className="px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2">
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
                        <p className="truncate text-sm font-medium">{item.source.name}</p>
                        <p
                          className="text-xs tabular-nums"
                          style={{
                            color: item.error ? 'var(--md-error)' : 'var(--md-on-surface-variant)',
                          }}
                        >
                          {item.error
                            ? item.error
                            : [
                                formatBytes(item.source.size, locale),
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
                            setInspectModal({ filename: item.source.name, entries: item.entries! })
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

                  {action === 'unmerge' && (
                    <div
                      className="mt-2.5 border-t pt-2.5 space-y-2"
                      style={{ borderColor: 'var(--md-outline-variant)' }}
                    >
                      {item.splitScanning ? (
                        <p
                          className="text-xs px-1"
                          style={{ color: 'var(--md-on-surface-variant)' }}
                        >
                          {t('switchSplitScanning')}
                        </p>
                      ) : item.splitNeedsKeys ? (
                        <p
                          className="text-xs px-1 font-medium"
                          style={{ color: 'var(--md-primary)' }}
                        >
                          {t('switchSplitNeedsKeys')}
                        </p>
                      ) : item.splitError ? (
                        <p
                          className="text-xs px-1"
                          style={{ color: 'var(--md-error)' }}
                        >
                          {item.splitError}
                        </p>
                      ) : item.splitPackages && item.splitPackages.length > 0 ? (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                            <span
                              className="text-xs font-semibold"
                              style={{ color: 'var(--md-on-surface-variant)' }}
                            >
                              {t('switchSplitPackagesTitle', { count: item.splitPackages.length })}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={running}
                                onClick={() => setAllSplitPackages(item.id, true)}
                                className="min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-medium hover:bg-white/10 cursor-pointer disabled:opacity-40"
                                style={{ color: 'var(--md-primary)' }}
                              >
                                {t('switchSplitSelectAll')}
                              </button>
                              <button
                                type="button"
                                disabled={running}
                                onClick={() => setAllSplitPackages(item.id, false)}
                                className="min-h-[32px] rounded-lg px-2.5 py-1 text-xs font-medium hover:bg-white/10 cursor-pointer disabled:opacity-40"
                                style={{ color: 'var(--md-on-surface-variant)' }}
                              >
                                {t('switchSplitClearAll')}
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {item.splitPackages.map((pkg) => {
                              const checked = (item.selectedSplitIds ?? []).includes(pkg.id);
                              const kindLabel =
                                pkg.kind === 'base'
                                  ? t('switchSplitKindBase')
                                  : pkg.kind === 'update'
                                    ? t('switchSplitKindUpdate')
                                    : t('switchSplitKindDlc');
                              return (
                                <label
                                  key={pkg.id}
                                  className="flex items-start gap-2.5 rounded-xl border px-3 py-2 cursor-pointer transition-colors"
                                  style={{
                                    borderColor: checked
                                      ? 'var(--md-primary)'
                                      : 'var(--md-outline-variant)',
                                    background: checked ? 'rgba(130, 177, 255, 0.08)' : 'transparent',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={running}
                                    checked={checked}
                                    onChange={() => toggleSplitPackage(item.id, pkg.id)}
                                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--md-primary)] cursor-pointer"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                                      <span className="text-xs font-semibold">
                                        {kindLabel}
                                        {pkg.kind !== 'base' || pkg.version > 0 ? ` v${pkg.version}` : ''}
                                        {' · '}
                                        <span className="font-mono text-[11px] opacity-80">
                                          {pkg.titleIdHex.toUpperCase()}
                                        </span>
                                      </span>
                                      <span
                                        className="text-xs tabular-nums"
                                        style={{ color: 'var(--md-on-surface-variant)' }}
                                      >
                                        {formatBytes(pkg.totalBytes, locale)} · {pkg.memberCount} files
                                      </span>
                                    </div>
                                    <p
                                      className="truncate text-xs mt-0.5"
                                      style={{ color: 'var(--md-on-surface-variant)' }}
                                    >
                                      {pkg.outputName}
                                    </p>
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </>
                      ) : null}
                    </div>
                  )}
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
                      : action === 'fromFolder' || action === 'unmerge'
                        ? 'var(--md-on-surface-variant)'
                        : 'var(--md-error)',
                  }}
                />
                <span
                  className="line-clamp-2 text-xs sm:text-sm font-medium"
                  style={{
                    color: keysValid
                      ? 'var(--md-on-surface)'
                      : action === 'fromFolder' || action === 'unmerge'
                        ? 'var(--md-on-surface-variant)'
                        : 'var(--md-error)',
                  }}
                >
                  {keysName ||
                    (action === 'fromFolder'
                      ? t('switchKeysOptionalPack')
                      : action === 'unmerge'
                        ? t('switchKeysSplitHint')
                        : t('switchKeysRequired'))}
                </span>
              </div>
              <input
                ref={keysInputRef}
                type="file"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handlePickKeys(f);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={running}
                onClick={() => void handleBrowseKeys()}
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
              onClick={() => void handleMerge()}
              className="m3-filled-btn"
            >
              {t('btnMerge')}
            </button>
          ) : action === 'toFolder' ? (
            <button
              type="button"
              disabled={toFolderFiles.length === 0 || (folderTarget !== 'nca' && !keysValid)}
              onClick={() => void handleToFolder()}
              className="m3-filled-btn"
            >
              {folderTarget === 'exefs'
                ? t('switchBtnToFolderExefs')
                : folderTarget === 'romfs'
                  ? t('switchBtnToFolderRomfs')
                  : folderTarget === 'nca'
                    ? t('switchBtnToFolderNca')
                    : t('switchBtnToFolder')}
            </button>
          ) : action === 'fromFolder' ? (
            <button
              type="button"
              disabled={fromFolderQueue.length === 0}
              onClick={() => void handleFromFolder()}
              className="m3-filled-btn"
            >
              {t('switchBtnFromFolder')}
            </button>
          ) : action === 'unmerge' ? (
            <button
              type="button"
              disabled={splitFiles.length === 0 || selectedSplitCount === 0 || splitBusyScanning}
              onClick={() => void handleSplit()}
              className="m3-filled-btn"
            >
              {selectedSplitCount > 0
                ? t('switchSplitBtnSelected', { count: selectedSplitCount })
                : t('switchSplitSelectPrompt')}
            </button>
          ) : (
            <button
              type="button"
              disabled={currentList.length === 0}
              onClick={() => showInfo(t('switchNativeRequired'))}
              className="m3-filled-btn"
            >
              {action === 'compress' ? t('btnCompress') : t('btnDecompress')}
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
