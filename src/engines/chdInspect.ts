// CHD v1-v5 Header Inspector, Track Sheet (.cue/.gdi) Parser & ISO Disc Type Detector
import { probeXdvdfsVolume } from './xdvdfs';

const DVD_THRESHOLD_BYTES = 800 * 1024 * 1024;

export interface ChdInspection {
  bytes: number;
  isDvd: boolean;
  isXbox: boolean;
  chdVersion?: number;
  logicalBytes?: number;
  hunkBytes?: number;
  codecs?: string[];
  trackCount?: number;
}

export async function inspectChdFile(file: File): Promise<ChdInspection> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.iso')) {
    const xbox = (await probeXdvdfsVolume(file)) !== null;
    return {
      bytes: file.size,
      isDvd: xbox || file.size > DVD_THRESHOLD_BYTES,
      isXbox: xbox,
    };
  }
  if (lower.endsWith('.cue') || lower.endsWith('.gdi')) {
    const text = await file.text();
    let trackCount = 0;
    if (lower.endsWith('.cue')) {
      const matches = text.match(/^\s*FILE\s+/gim);
      trackCount = matches ? matches.length : 0;
    } else {
      trackCount = text.split(/\r?\n/).filter((l) => l.trim().length > 0).length;
    }
    return { bytes: file.size, isDvd: false, isXbox: false, trackCount };
  }
  if (lower.endsWith('.chd')) {
    if (file.size < 108) return { bytes: file.size, isDvd: false, isXbox: false };
    const hdr = new Uint8Array(await file.slice(0, 124).arrayBuffer());
    const magic = String.fromCharCode(...hdr.subarray(0, 8));
    if (magic !== 'MComprHD') {
      return { bytes: file.size, isDvd: false, isXbox: false };
    }
    const dv = new DataView(hdr.buffer);
    const version = dv.getUint32(12, false);
    if (version === 5 && hdr.length >= 124) {
      const codecs: string[] = [];
      for (let i = 0; i < 4; i++) {
        const tag = String.fromCharCode(
          hdr[16 + i * 4],
          hdr[16 + i * 4 + 1],
          hdr[16 + i * 4 + 2],
          hdr[16 + i * 4 + 3],
        ).replace(/\0/g, '');
        if (tag && tag !== '\0\0\0\0') codecs.push(tag);
      }
      const logicalBytes = Number(dv.getBigUint64(32, false));
      const hunkBytes = dv.getUint32(56, false);
      const unitBytes = dv.getUint32(60, false);
      const isDvd = unitBytes === 2048 || logicalBytes > DVD_THRESHOLD_BYTES;
      return {
        bytes: file.size,
        isDvd,
        isXbox: false,
        chdVersion: 5,
        logicalBytes,
        hunkBytes,
        codecs,
      };
    }
    if ((version === 3 || version === 4) && hdr.length >= 108) {
      const compression = dv.getUint32(20, false);
      const logicalBytes = Number(dv.getBigUint64(28, false));
      const hunkBytes = dv.getUint32(44, false);
      const isDvd =
        (hunkBytes % 2048 === 0 && hunkBytes % 2448 !== 0) ||
        logicalBytes > DVD_THRESHOLD_BYTES;
      return {
        bytes: file.size,
        isDvd,
        isXbox: false,
        chdVersion: version,
        logicalBytes,
        hunkBytes,
        codecs: compression === 1 ? ['zlib'] : compression === 0 ? ['none'] : [`codec#${compression}`],
      };
    }
    return {
      bytes: file.size,
      isDvd: file.size > DVD_THRESHOLD_BYTES,
      isXbox: false,
      chdVersion: version,
    };
  }
  return { bytes: file.size, isDvd: false, isXbox: false };
}
