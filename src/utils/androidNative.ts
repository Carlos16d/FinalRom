// Typed wrapper around window.FinalRomAndroid (Java JavascriptInterface in MainActivity.java)

export interface NativePickedFile {
  uri: string;
  name: string;
  size: number;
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

export interface SaveServerInfo {
  url: string;
  token: string;
}

export interface FinalRomAndroidInterface {
  isNativeAndroid?(): boolean;
  getSaveServerInfo?(): string;
  hasAllFilesAccess?(): boolean;
  requestAllFilesAccess?(): void;
  pickNativeFiles?(callbackId: string, multiple: boolean): void;
  inspectNativeFile?(uri: string): string;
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
  cancelNativeJob?(jobId: string): void;
  beginDownload(filename: string, mimeType: string): string;
  writeChunk(id: string, base64Chunk: string): boolean;
  finishDownload(id: string): string;
  abortDownload(id: string): void;
}

type PickResolver = (files: NativePickedFile[]) => void;

interface NativeJobCallbacks {
  onProgress?: (fraction: number, message: string) => void;
  resolve: (res: { alreadyDecrypted: boolean; savedPath: string; outputName: string }) => void;
  reject: (err: Error) => void;
}

declare global {
  interface Window {
    FinalRomAndroid?: FinalRomAndroidInterface;
    __finalRomFilesPicked?: (cbId: string, files: NativePickedFile[]) => void;
    __finalRomJobProgress?: (jobId: string, fraction: number, message: string) => void;
    __finalRomJobDone?: (
      jobId: string,
      ok: boolean,
      savedPath: string,
      outputName: string,
      extra?: { error?: string; cancelled?: boolean; alreadyDecrypted?: boolean },
    ) => void;
    __finalRomStoragePermissionChanged?: (granted: boolean) => void;
  }
}

const pendingPicks = new Map<string, PickResolver>();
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

function makeJobId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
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
  if (params.signal?.aborted) {
    const err = new Error('Cancelled');
    err.name = 'AbortError';
    return Promise.reject(err);
  }
  ensureGlobalHooks();
  const jobId = makeJobId('3ds');
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      window.FinalRomAndroid?.cancelNativeJob?.(jobId);
    };
    params.signal?.addEventListener('abort', onAbort, { once: true });

    pendingJobs.set(jobId, {
      onProgress: params.onProgress,
      resolve: (res) => {
        params.signal?.removeEventListener('abort', onAbort);
        resolve(res);
      },
      reject: (err) => {
        params.signal?.removeEventListener('abort', onAbort);
        reject(err);
      },
    });

    window.FinalRomAndroid!.startNative3dsJob!(
      jobId,
      params.action,
      params.uri,
      params.outputName,
      params.keysText || '',
      params.trim,
    );
  });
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
  if (params.signal?.aborted) {
    const err = new Error('Cancelled');
    err.name = 'AbortError';
    return Promise.reject(err);
  }
  ensureGlobalHooks();
  const jobId = makeJobId('chd');
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      window.FinalRomAndroid?.cancelNativeJob?.(jobId);
    };
    params.signal?.addEventListener('abort', onAbort, { once: true });

    pendingJobs.set(jobId, {
      onProgress: params.onProgress,
      resolve: (res) => {
        params.signal?.removeEventListener('abort', onAbort);
        resolve({ savedPath: res.savedPath, outputName: res.outputName });
      },
      reject: (err) => {
        params.signal?.removeEventListener('abort', onAbort);
        reject(err);
      },
    });

    window.FinalRomAndroid!.startNativeChdJob!(
      jobId,
      params.action,
      params.uri,
      params.outputName,
      params.isDvd,
    );
  });
}
