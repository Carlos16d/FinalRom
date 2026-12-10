import {
  FinalRomAndroidInterface,
  getSaveServerInfo,
} from './androidNative';

export function formatBytes(bytes: number, locale = 'en'): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = bytes;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  const decimals = u === 0 ? 0 : val >= 100 ? 0 : 1;
  try {
    const formatted = new Intl.NumberFormat(locale, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(val);
    return `${formatted} ${units[u]}`;
  } catch {
    return `${val.toFixed(decimals)} ${units[u]}`;
  }
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000));
  if (totalSec < 60) return `${totalSec}s`;
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (min < 60) return sec > 0 ? `${min}min ${sec}s` : `${min}min`;
  const hr = Math.floor(min / 60);
  const remMin = min % 60;
  return remMin > 0 ? `${hr}h ${remMin}min` : `${hr}h`;
}

export function formatPercentChange(before: number, after: number): string {
  if (before <= 0) return '0%';
  const diff = ((after - before) / before) * 100;
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff.toFixed(1)}%`;
}

function triggerBrowserDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function readBlobSliceAsBase64(slice: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      const comma = res.indexOf(',');
      resolve(comma >= 0 ? res.slice(comma + 1) : '');
    };
    reader.onerror = () => reject(reader.error ?? new Error('Failed to encode download chunk'));
    reader.readAsDataURL(slice);
  });
}

async function saveViaLoopbackServer(blob: Blob, filename: string): Promise<string | null> {
  const info = getSaveServerInfo();
  if (!info) return null;

  try {
    const mime = blob.type || 'application/octet-stream';
    const endpoint =
      `${info.url}?token=${encodeURIComponent(info.token)}` +
      `&name=${encodeURIComponent(filename)}` +
      `&mime=${encodeURIComponent(mime)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      body: blob,
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { path?: string };
    return json.path || `Downloads/FinalROM/${filename}`;
  } catch {
    return null;
  }
}

async function saveViaAndroidBridge(
  bridge: FinalRomAndroidInterface,
  blob: Blob,
  filename: string,
): Promise<string | null> {
  const id = bridge.beginDownload(filename, blob.type || 'application/octet-stream');
  if (!id) return null;

  const CHUNK_BYTES = 2 * 1024 * 1024;
  try {
    for (let offset = 0; offset < blob.size; offset += CHUNK_BYTES) {
      const slice = blob.slice(offset, Math.min(blob.size, offset + CHUNK_BYTES));
      const b64 = await readBlobSliceAsBase64(slice);
      if (!bridge.writeChunk(id, b64)) {
        bridge.abortDownload(id);
        return null;
      }
    }
    const savedPath = bridge.finishDownload(id);
    return savedPath.length > 0 ? savedPath : null;
  } catch {
    bridge.abortDownload(id);
    return null;
  }
}

export async function downloadBlobAsync(
  blob: Blob,
  filename: string,
): Promise<{ savedPath?: string }> {
  const bridge = typeof window !== 'undefined' ? window.FinalRomAndroid : undefined;
  if (bridge) {
    // Fast path: raw binary POST over 127.0.0.1 loopback (no Base64 IPC overhead, zero .pending stall)
    const loopbackPath = await saveViaLoopbackServer(blob, filename);
    if (loopbackPath) {
      return { savedPath: loopbackPath };
    }
    // Legacy chunked JNI fallback
    const chunkPath = await saveViaAndroidBridge(bridge, blob, filename);
    if (chunkPath) {
      return { savedPath: chunkPath };
    }
  }
  triggerBrowserDownload(blob, filename);
  return {};
}

export function downloadBlob(blob: Blob, filename: string): void {
  void downloadBlobAsync(blob, filename);
}

export function getExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

export function getStem(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? name : name.slice(0, dot);
}
