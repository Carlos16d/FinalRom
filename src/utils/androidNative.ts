// Typed wrapper around window.FinalRomAndroid (Java JavascriptInterface in MainActivity.java)

export interface NativePickedFile {
  uri: string;
  name: string;
  size: number;
}

export interface NativePickedFolder {
  uri: string;
  name: string;
  fileCount: number;
  totalBytes: number;
}

export interface NativeSafeAreaInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface NativeFileInspection {
  bytes?: number;
  isDvd?: boolean;
  isXbox?: boolean;
  chdVersion?: number;
  logicalBytes?: number;
  hunkBytes?: number;
  codecs?: string[];
}

export interface NativeXboxInspection {
  info?: {
    volumeOffset: number;
    hasVideoPartition: boolean;
    imageBytes: number;
    fileCount: number;
    dirCount: number;
    filesBytes: number;
    trimmedBytes: number;
    reclaimableBytes: number;
  };
  entries?: Array<{
    path: string;
    name: string;
    isDirectory: boolean;
    size: number;
    startSector: number;
  }>;
  error?: string;
}

export interface NativeSwitchInspection {
  entries?: Array<{
    name: string;
    offset: number;
    size: number;
  }>;
  error?: string;
}

export interface NativeSwitchPackagesInspection {
  packages?: Array<{
    id: string;
    kind: 'base' | 'update' | 'dlc';
    titleIdHex: string;
    version: number;
    title: string;
    outputName: string;
    totalBytes: number;
    memberCount: number;
  }>;
  error?: string;
  needsKeys?: boolean;
}

export interface NativePatchCheck {
  label: string;
  outcome: 'passed' | 'skipped';
}

export interface SaveServerInfo {
  url: string;
  token: string;
}

export interface FinalRomAndroidInterface {
  isNativeAndroid?(): boolean;
  getSafeAreaInsets?(): string;
  setSystemBarsTheme?(isLight: boolean): void;
  getSaveServerInfo?(): string;
  hasAllFilesAccess?(): boolean;
  requestAllFilesAccess?(): void;
  pickNativeFiles?(callbackId: string, multiple: boolean): void;
  pickNativeFolder?(callbackId: string): void;
  readNativeTextFile?(uri: string): string;
  inspectNativeFile?(uri: string): string;
  verifyNativePatch?(patchUri: string, patchName: string, romUri: string): string;
  inspectNativeXbox?(uri: string): string;
  inspectNativeSwitch?(uri: string, name: string): string;
  inspectNativeSwitchPackages?(uri: string, name: string, keysText: string): string;
  startNative3dsJob?(
    jobId: string,
    action: string,
    uri: string,
    outputName: string,
    keysText: string,
    trim: boolean,
  ): void;
  startNativeChdJob?(
    jobId: string,
    action: string,
    uri: string,
    outputName: string,
    isDvd: boolean,
  ): void;
  startNativePatchJob?(
    jobId: string,
    romUri: string,
    patchUri: string,
    patchName: string,
    outputName: string,
    ignoreChecksum: boolean,
  ): void;
  startNativeXboxJob?(
    jobId: string,
    action: string,
    uri: string,
    name: string,
  ): void;
  startNativeSwitchJob?(
    jobId: string,
    action: string,
    urisJson: string,
    namesJson: string,
    outputName: string,
    keysText: string,
    extractTarget: string,
  ): void;
  cancelNativeJob?(jobId: string): void;
  beginDownload(filename: string, mimeType: string): string;
  writeChunk(id: string, base64Chunk: string): boolean;
  finishDownload(id: string): string;
  abortDownload(id: string): void;
}

type PickResolver = (files: NativePickedFile[]) => void;
type FolderPickResolver = (folder: NativePickedFolder | null) => void;

export interface NativeJobExtra {
  error?: string;
  cancelled?: boolean;
  alreadyDecrypted?: boolean;
  format?: string;
  checks?: NativePatchCheck[];
  entryCount?: number;
  memberCount?: number;
  packageCount?: number;
  appliedUpdate?: boolean;
  updateVersion?: number;
  displayVersion?: string;
}

interface NativeJobCallbacks {
  onProgress?: (fraction: number, message: string) => void;
  resolve: (res: {
    alreadyDecrypted: boolean;
    savedPath: string;
    outputName: string;
    extra: NativeJobExtra;
  }) => void;
  reject: (err: Error) => void;
}

declare global {
  interface Window {
    FinalRomAndroid?: FinalRomAndroidInterface;
    __finalRomFilesPicked?: (cbId: string, files: NativePickedFile[]) => void;
    __finalRomFolderPicked?: (cbId: string, folder: NativePickedFolder | null) => void;
    __finalRomJobProgress?: (jobId: string, fraction: number, message: string) => void;
    __finalRomJobDone?: (
      jobId: string,
      ok: boolean,
      savedPath: string,
      outputName: string,
      extra?: NativeJobExtra,
    ) => void;
    __finalRomStoragePermissionChanged?: (granted: boolean) => void;
  }
}

const pendingPicks = new Map<string, PickResolver>();
const pendingFolderPicks = new Map<string, FolderPickResolver>();
const pendingJobs = new Map<string, NativeJobCallbacks>();
const permissionListeners = new Set<(granted: boolean) => void>();

function ensureGlobalHooks(): void {
  if (typeof window === 'undefined') return;

  if (!window.__finalRomFilesPicked) {
    window.__finalRomFilesPicked = (cbId, files) => {
      const resolve = pendingPicks.get(cbId);
      if (resolve) {
        pendingPicks.delete(cbId);
        resolve(Array.isArray(files) ? files : []);
      }
    };
  }

  if (!window.__finalRomFolderPicked) {
    window.__finalRomFolderPicked = (cbId, folder) => {
      const resolve = pendingFolderPicks.get(cbId);
      if (resolve) {
        pendingFolderPicks.delete(cbId);
        resolve(folder && folder.uri ? folder : null);
      }
    };
  }

  if (!window.__finalRomJobProgress) {
    window.__finalRomJobProgress = (jobId, fraction, message) => {
      const cb = pendingJobs.get(jobId);
      cb?.onProgress?.(fraction, message);
    };
  }

  if (!window.__finalRomJobDone) {
    window.__finalRomJobDone = (jobId, ok, savedPath, outputName, extra) => {
      const cb = pendingJobs.get(jobId);
      if (!cb) return;
      pendingJobs.delete(jobId);
      if (ok) {
        cb.resolve({
          alreadyDecrypted: Boolean(extra?.alreadyDecrypted),
          savedPath: savedPath || '',
          outputName: outputName || '',
          extra: extra ?? {},
        });
      } else if (extra?.cancelled) {
        const err = new Error('Cancelled');
        err.name = 'AbortError';
        cb.reject(err);
      } else {
        cb.reject(new Error(extra?.error || 'Native Android operation failed'));
      }
    };
  }

  if (!window.__finalRomStoragePermissionChanged) {
    window.__finalRomStoragePermissionChanged = (granted) => {
      for (const listener of permissionListeners) {
        listener(Boolean(granted));
      }
    };
  }
}

export function isNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(window.FinalRomAndroid?.isNativeAndroid?.());
  } catch {
    return Boolean(window.FinalRomAndroid);
  }
}

export function syncSafeAreaFromNative(): void {
  if (typeof window === 'undefined' || !isNativeAndroid()) return;
  try {
    const raw = window.FinalRomAndroid?.getSafeAreaInsets?.();
    if (!raw) return;
    const parsed = JSON.parse(raw) as Partial<NativeSafeAreaInsets>;
    const root = document.documentElement.style;
    if (typeof parsed.top === 'number' && parsed.top >= 0) {
      root.setProperty('--safe-top', `${parsed.top}px`);
    }
    if (typeof parsed.bottom === 'number' && parsed.bottom >= 0) {
      root.setProperty('--safe-bottom', `${parsed.bottom}px`);
    }
    if (typeof parsed.left === 'number' && parsed.left >= 0) {
      root.setProperty('--safe-left', `${parsed.left}px`);
    }
    if (typeof parsed.right === 'number' && parsed.right >= 0) {
      root.setProperty('--safe-right', `${parsed.right}px`);
    }
  } catch {
    // Ignore when WebView hasn't mounted insets yet
  }
}

export function syncSystemBarsTheme(isLight: boolean): void {
  if (!isNativeAndroid()) return;
  try {
    window.FinalRomAndroid?.setSystemBarsTheme?.(isLight);
  } catch {
    // Ignore on web
  }
}

export function getSaveServerInfo(): SaveServerInfo | null {
  if (typeof window === 'undefined') return null;
  const raw = window.FinalRomAndroid?.getSaveServerInfo?.();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SaveServerInfo;
    return parsed?.url && parsed?.token ? parsed : null;
  } catch {
    return null;
  }
}

export function hasAllFilesAccess(): boolean {
  if (!isNativeAndroid()) return true;
  try {
    return Boolean(window.FinalRomAndroid?.hasAllFilesAccess?.());
  } catch {
    return false;
  }
}

export function requestAllFilesAccess(): void {
  if (!isNativeAndroid()) return;
  ensureGlobalHooks();
  window.FinalRomAndroid?.requestAllFilesAccess?.();
}

export function onStoragePermissionChange(listener: (granted: boolean) => void): () => void {
  ensureGlobalHooks();
  permissionListeners.add(listener);
  return () => permissionListeners.delete(listener);
}

export function pickNativeFiles(multiple: boolean): Promise<NativePickedFile[]> {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.pickNativeFiles) {
    return Promise.resolve([]);
  }
  ensureGlobalHooks();
  const cbId = `pick-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return new Promise((resolve) => {
    pendingPicks.set(cbId, resolve);
    window.FinalRomAndroid!.pickNativeFiles!(cbId, multiple);
  });
}

export function pickNativeFolder(): Promise<NativePickedFolder | null> {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.pickNativeFolder) {
    return Promise.resolve(null);
  }
  ensureGlobalHooks();
  const cbId = `folder-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return new Promise((resolve) => {
    pendingFolderPicks.set(cbId, resolve);
    window.FinalRomAndroid!.pickNativeFolder!(cbId);
  });
}

export function readNativeTextFile(uri: string): string {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.readNativeTextFile) return '';
  try {
    return window.FinalRomAndroid.readNativeTextFile(uri) || '';
  } catch {
    return '';
  }
}

export function inspectNativeFile(uri: string): NativeFileInspection {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.inspectNativeFile) {
    return {};
  }
  try {
    const raw = window.FinalRomAndroid.inspectNativeFile(uri);
    return raw ? (JSON.parse(raw) as NativeFileInspection) : {};
  } catch {
    return {};
  }
}

export function verifyNativePatch(
  patchUri: string,
  patchName: string,
  romUri: string,
): 'compatible' | 'incompatible' | 'unverifiable' {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.verifyNativePatch) {
    return 'unverifiable';
  }
  try {
    const res = window.FinalRomAndroid.verifyNativePatch(patchUri, patchName, romUri);
    if (res === 'compatible' || res === 'incompatible') return res;
    return 'unverifiable';
  } catch {
    return 'unverifiable';
  }
}

export function inspectNativeXbox(uri: string): NativeXboxInspection {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.inspectNativeXbox) {
    return { error: 'Native Xbox bridge unavailable' };
  }
  try {
    const raw = window.FinalRomAndroid.inspectNativeXbox(uri);
    return raw ? (JSON.parse(raw) as NativeXboxInspection) : { error: 'Inspection failed' };
  } catch {
    return { error: 'Inspection failed' };
  }
}

export function inspectNativeSwitch(uri: string, name: string): NativeSwitchInspection {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.inspectNativeSwitch) {
    return { error: 'Native Switch bridge unavailable' };
  }
  try {
    const raw = window.FinalRomAndroid.inspectNativeSwitch(uri, name);
    return raw ? (JSON.parse(raw) as NativeSwitchInspection) : { error: 'Inspection failed' };
  } catch {
    return { error: 'Inspection failed' };
  }
}

export function inspectNativeSwitchPackages(
  uri: string,
  name: string,
  keysText: string,
): NativeSwitchPackagesInspection {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.inspectNativeSwitchPackages) {
    return { error: 'Native Switch package inspector unavailable' };
  }
  try {
    const raw = window.FinalRomAndroid.inspectNativeSwitchPackages(uri, name, keysText);
    return raw
      ? (JSON.parse(raw) as NativeSwitchPackagesInspection)
      : { error: 'Inspection failed' };
  } catch {
    return { error: 'Inspection failed' };
  }
}

function makeJobId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function runNativeJob<T>(
  prefix: string,
  signal: AbortSignal | undefined,
  onProgress: ((fraction: number, message: string) => void) | undefined,
  launch: (jobId: string) => void,
  mapResult: (res: {
    alreadyDecrypted: boolean;
    savedPath: string;
    outputName: string;
    extra: NativeJobExtra;
  }) => T,
): Promise<T> {
  if (signal?.aborted) {
    const err = new Error('Cancelled');
    err.name = 'AbortError';
    return Promise.reject(err);
  }
  ensureGlobalHooks();
  const jobId = makeJobId(prefix);
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      window.FinalRomAndroid?.cancelNativeJob?.(jobId);
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    pendingJobs.set(jobId, {
      onProgress,
      resolve: (res) => {
        signal?.removeEventListener('abort', onAbort);
        resolve(mapResult(res));
      },
      reject: (err) => {
        signal?.removeEventListener('abort', onAbort);
        reject(err);
      },
    });

    launch(jobId);
  });
}

export function runNative3dsJob(params: {
  action: 'decrypt' | 'encrypt' | 'toCia' | 'to3ds';
  uri: string;
  outputName: string;
  keysText?: string | null;
  trim: boolean;
  signal?: AbortSignal;
  onProgress?: (fraction: number, message: string) => void;
}): Promise<{ alreadyDecrypted: boolean; savedPath: string; outputName: string }> {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.startNative3dsJob) {
    return Promise.reject(new Error('Native Android 3DS engine unavailable'));
  }
  return runNativeJob(
    '3ds',
    params.signal,
    params.onProgress,
    (jobId) => {
      window.FinalRomAndroid!.startNative3dsJob!(
        jobId,
        params.action,
        params.uri,
        params.outputName,
        params.keysText || '',
        params.trim,
      );
    },
    (res) => ({
      alreadyDecrypted: res.alreadyDecrypted,
      savedPath: res.savedPath,
      outputName: res.outputName,
    }),
  );
}

export function runNativeChdJob(params: {
  action: 'create' | 'extract';
  uri: string;
  outputName: string;
  isDvd: boolean;
  signal?: AbortSignal;
  onProgress?: (fraction: number, message: string) => void;
}): Promise<{ savedPath: string; outputName: string }> {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.startNativeChdJob) {
    return Promise.reject(new Error('Native Android CHD engine unavailable'));
  }
  return runNativeJob(
    'chd',
    params.signal,
    params.onProgress,
    (jobId) => {
      window.FinalRomAndroid!.startNativeChdJob!(
        jobId,
        params.action,
        params.uri,
        params.outputName,
        params.isDvd,
      );
    },
    (res) => ({ savedPath: res.savedPath, outputName: res.outputName }),
  );
}

export function runNativePatchJob(params: {
  romUri: string;
  patchUri: string;
  patchName: string;
  outputName: string;
  ignoreChecksum: boolean;
  signal?: AbortSignal;
  onProgress?: (fraction: number, message: string) => void;
}): Promise<{
  savedPath: string;
  outputName: string;
  format: string;
  checks: NativePatchCheck[];
}> {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.startNativePatchJob) {
    return Promise.reject(new Error('Native Android Patcher engine unavailable'));
  }
  return runNativeJob(
    'patch',
    params.signal,
    params.onProgress,
    (jobId) => {
      window.FinalRomAndroid!.startNativePatchJob!(
        jobId,
        params.romUri,
        params.patchUri,
        params.patchName,
        params.outputName,
        params.ignoreChecksum,
      );
    },
    (res) => ({
      savedPath: res.savedPath,
      outputName: res.outputName || params.outputName,
      format: res.extra.format || '',
      checks: Array.isArray(res.extra.checks) ? res.extra.checks : [],
    }),
  );
}

export function runNativeXboxJob(params: {
  action: 'unpack' | 'pack';
  uri: string;
  name: string;
  signal?: AbortSignal;
  onProgress?: (fraction: number, message: string) => void;
}): Promise<{ savedPath: string; outputName: string }> {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.startNativeXboxJob) {
    return Promise.reject(new Error('Native Android Xbox engine unavailable'));
  }
  return runNativeJob(
    'xbox',
    params.signal,
    params.onProgress,
    (jobId) => {
      window.FinalRomAndroid!.startNativeXboxJob!(jobId, params.action, params.uri, params.name);
    },
    (res) => ({ savedPath: res.savedPath, outputName: res.outputName }),
  );
}

export function runNativeSwitchJob(params: {
  action: 'merge' | 'toFolder' | 'fromFolder' | 'split';
  uris: string[];
  names: string[];
  outputName: string;
  keysText?: string | null;
  extractTarget?: 'both' | 'exefs' | 'romfs' | 'nca' | 'all' | 'base' | 'update' | 'dlc' | string;
  signal?: AbortSignal;
  onProgress?: (fraction: number, message: string) => void;
}): Promise<{
  savedPath: string;
  outputName: string;
  entryCount?: number;
  memberCount?: number;
  packageCount?: number;
  appliedUpdate?: boolean;
  updateVersion?: number;
  displayVersion?: string;
}> {
  if (!isNativeAndroid() || !window.FinalRomAndroid?.startNativeSwitchJob) {
    return Promise.reject(new Error('Native Android Switch engine unavailable'));
  }
  return runNativeJob(
    'switch',
    params.signal,
    params.onProgress,
    (jobId) => {
      window.FinalRomAndroid!.startNativeSwitchJob!(
        jobId,
        params.action,
        JSON.stringify(params.uris),
        JSON.stringify(params.names),
        params.outputName,
        params.keysText || '',
        params.extractTarget || (params.action === 'split' ? 'all' : 'both'),
      );
    },
    (res) => ({
      savedPath: res.savedPath,
      outputName: res.outputName || params.outputName,
      entryCount: res.extra.entryCount,
      memberCount: res.extra.memberCount,
      packageCount: res.extra.packageCount,
      appliedUpdate: res.extra.appliedUpdate,
      updateVersion: res.extra.updateVersion,
      displayVersion: res.extra.displayVersion,
    }),
  );
}
