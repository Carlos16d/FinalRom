// Pure TypeScript CHD v4 Encoder (Profile 2: CD 19,584 B / DVD 16,384 B) & CHD v3/v4 ZLIB Extractor
// Matches FinalRomChdEngine.java bit-for-bit and uses multi-core chdWorker when running in a browser.

import { deflateSync, inflateSync } from 'fflate';
import { crc32Bytes, Sha1Digest } from './hasher';
import { getStem } from '../utils/format';

const CHD_V4_HEADER_SIZE = 108;
const CHDCOMPRESSION_ZLIB = 1;
const MAP_ENTRY_TYPE_COMPRESSED = 1;
const MAP_ENTRY_TYPE_UNCOMPRESSED = 2;
const MAP_ENTRY_TYPE_MINI = 3;
const MAP_ENTRY_TYPE_SELF_HUNK = 4;

export interface ChdProgress {
  fraction: number;
  message: string;
}

export interface ChdResult {
  outputBlob: Blob;
  outputName: string;
  inputBytes: number;
  outputBytes: number;
}

export interface CreateChdOptions {
  isDvd: boolean;
  threads?: number;
  companionFiles?: File[];
  signal?: AbortSignal;
  onProgress?: (p: ChdProgress) => void;
}

export interface ExtractChdOptions {
  threads?: number;
  signal?: AbortSignal;
  onProgress?: (p: ChdProgress) => void;
}

interface CueTrack {
  file: File;
  mode: string;
  sectorSize: number;
}

function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException('Cancelled', 'AbortError');
  }
}

function writeUint32BE(b: Uint8Array, off: number, val: number): void {
  b[off] = (val >>> 24) & 0xff;
  b[off + 1] = (val >>> 16) & 0xff;
  b[off + 2] = (val >>> 8) & 0xff;
  b[off + 3] = val & 0xff;
}

function writeUint64BE(b: Uint8Array, off: number, val: number | bigint): void {
  let v = typeof val === 'bigint' ? val : BigInt(Math.floor(val));
  for (let i = 7; i >= 0; i--) {
    b[off + i] = Number(v & 0xffn);
    v >>= 8n;
  }
}

function sectorSizeForCueMode(mode: string): number {
  const upper = mode.toUpperCase();
  if (upper.includes('/2352') || upper === 'AUDIO') return 2352;
  if (upper.includes('/2336')) return 2336;
  if (upper.includes('/2448')) return 2448;
  return 2048;
}

async function resolveCueTracks(cueFile: File, companions: File[]): Promise<CueTrack[]> {
  const text = await cueFile.text();
  const tracks: CueTrack[] = [];
  let currentFileRef = '';
  let currentFileObj: File | undefined;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const fileMatch = line.match(/^FILE\s+(?:"([^"]+)"|(\S+))\s+/i);
    if (fileMatch) {
      currentFileRef = (fileMatch[1] || fileMatch[2] || '').split(/[\\/]/).pop() || '';
      const lowerRef = currentFileRef.toLowerCase();
      currentFileObj = companions.find((c) => c.name.toLowerCase() === lowerRef);
      continue;
    }
    const trackMatch = line.match(/^TRACK\s+\d+\s+(\S+)/i);
    if (trackMatch && currentFileRef) {
      if (!currentFileObj) {
        throw new Error(`Missing track file referenced by .cue: ${currentFileRef}`);
      }
      const mode = trackMatch[1].toUpperCase();
      tracks.push({
        file: currentFileObj,
        mode,
        sectorSize: sectorSizeForCueMode(mode),
      });
    }
  }

  if (tracks.length === 0) {
    throw new Error('No tracks found inside .cue file.');
  }
  return tracks;
}

class ChdWorkerPool {
  private workers: Worker[] = [];
  private nextId = 1;
  private inflight = new Map<
    number,
    { resolve: (val: unknown) => void; reject: (err: Error) => void }
  >();
  private rr = 0;

  constructor(count: number) {
    if (typeof Worker === 'undefined') return;
    const n = Math.max(1, Math.min(8, count));
    for (let i = 0; i < n; i++) {
      const w = new Worker(new URL('../workers/chdWorker.ts', import.meta.url), {
        type: 'module',
      });
      w.onmessage = (ev: MessageEvent) => {
        const data = ev.data;
        const entry = this.inflight.get(data.id);
        if (!entry) return;
        this.inflight.delete(data.id);
        if (data.ok) entry.resolve(data);
        else entry.reject(new Error(data.error || 'CHD worker error'));
      };
      w.onerror = (ev) => {
        for (const [, entry] of this.inflight) {
          entry.reject(new Error(ev.message || 'CHD worker failed'));
        }
        this.inflight.clear();
      };
      this.workers.push(w);
    }
  }

  get hasWorkers(): boolean {
    return this.workers.length > 0;
  }

  get size(): number {
    return Math.max(1, this.workers.length);
  }

  compressBatch(
    hunkBytes: number,
    rawHunks: Uint8Array[],
  ): Promise<{ payloads: Uint8Array[]; crcs: number[]; compressedFlags: boolean[] }> {
    if (this.workers.length === 0) {
      const payloads: Uint8Array[] = [];
      const crcs: number[] = [];
      const compressedFlags: boolean[] = [];
      for (const raw of rawHunks) {
        crcs.push(crc32Bytes(raw));
        const comp = deflateSync(raw, { level: 6 });
        if (comp.length < raw.length) {
          payloads.push(comp);
          compressedFlags.push(true);
        } else {
          payloads.push(raw);
          compressedFlags.push(false);
        }
      }
      return Promise.resolve({ payloads, crcs, compressedFlags });
    }

    const id = this.nextId++;
    const worker = this.workers[this.rr++ % this.workers.length];
    const hunks: ArrayBuffer[] = [];
    for (const r of rawHunks) {
      hunks.push(r.buffer.slice(r.byteOffset, r.byteOffset + r.byteLength) as ArrayBuffer);
    }

    return new Promise((resolve, reject) => {
      this.inflight.set(id, {
        resolve: (res: unknown) => {
          const msg = res as {
            payloads: ArrayBuffer[];
            crcs: number[];
            compressedFlags: boolean[];
          };
          resolve({
            payloads: msg.payloads.map((b) => new Uint8Array(b)),
            crcs: msg.crcs,
            compressedFlags: msg.compressedFlags,
          });
        },
        reject,
      });
      worker.postMessage({ id, op: 'compressBatch', hunkBytes, hunks }, hunks);
    });
  }

  decompressBatch(
    chunks: Array<{ compressed: Uint8Array; expectedLen: number }>,
  ): Promise<Uint8Array[]> {
    if (this.workers.length === 0) {
      return Promise.resolve(
        chunks.map((c) => inflateSync(c.compressed, { out: new Uint8Array(c.expectedLen) })),
      );
    }

    const id = this.nextId++;
    const worker = this.workers[this.rr++ % this.workers.length];
    const transfers: ArrayBuffer[] = [];
    const payload = chunks.map((c) => {
      const buffer = c.compressed.buffer.slice(
        c.compressed.byteOffset,
        c.compressed.byteOffset + c.compressed.byteLength,
      ) as ArrayBuffer;
      transfers.push(buffer);
      return { buffer, expectedLen: c.expectedLen };
    });

    return new Promise((resolve, reject) => {
      this.inflight.set(id, {
        resolve: (res: unknown) => {
          const msg = res as { outputs: ArrayBuffer[] };
          resolve(msg.outputs.map((b) => new Uint8Array(b)));
        },
        reject,
      });
      worker.postMessage({ id, op: 'decompressBatch', chunks: payload }, transfers);
    });
  }

  dispose(): void {
    for (const w of this.workers) {
      w.terminate();
    }
    this.workers = [];
    this.inflight.clear();
  }
}

export async function createChd(
  inputFile: File,
  opts: CreateChdOptions,
): Promise<ChdResult> {
  checkAborted(opts.signal);

  const lower = inputFile.name.toLowerCase();
  const isCue = lower.endsWith('.cue');
  const isDvd = !isCue && opts.isDvd;

  // Profile 2: CD 19,584-byte hunks (8 * 2,448), DVD 16,384-byte hunks (8 * 2,048)
  const hunkBytes = isDvd ? 16384 : 19584;

  // Determine input tracks (single .iso/.bin OR .cue + .bin tracks)
  let sourceSegments: Array<{ file: File; rawSectorSize: number; mode: string }>;

  if (isCue) {
    const tracks = await resolveCueTracks(inputFile, opts.companionFiles ?? []);
    // Support single or deduplicated multi-track same-file layouts
    const distinctFiles = Array.from(new Set(tracks.map((t) => t.file)));
    // Concatenate distinct track files in order using the first track's mode per file
    sourceSegments = distinctFiles.map((f) => {
      const tr = tracks.find((t) => t.file === f)!;
      return { file: f, rawSectorSize: tr.sectorSize, mode: tr.mode };
    });
  } else {
    const rawSectorSize =
      !isDvd && inputFile.size % 2352 === 0 && inputFile.size % 2448 !== 0 ? 2352 : isDvd ? 2048 : 2448;
    sourceSegments = [
      {
        file: inputFile,
        rawSectorSize,
        mode: rawSectorSize === 2352 ? 'MODE1_RAW' : 'MODE1',
      },
    ];
  }

  // For simplicity and bit-exact CHD v4 compliance on CD/DVD:
  // If any CD segment has 2352-byte sectors, expand each 2352-byte sector to 2448-byte CHD frame
  let totalRawSize = 0;
  let logicalBytes = 0;
  const segmentPlans = sourceSegments.map((seg) => {
    const pad2352 = !isDvd && seg.rawSectorSize === 2352 && seg.file.size % 2352 === 0;
    const outBytes = pad2352 ? (seg.file.size / 2352) * 2448 : seg.file.size;
    totalRawSize += seg.file.size;
    logicalBytes += outBytes;
    return { ...seg, pad2352, logicalBytes: outBytes };
  });

  if (logicalBytes <= 0) {
    throw new Error('Empty input file.');
  }

  const totalHunks = Math.ceil(logicalBytes / hunkBytes);
  const mapSize = totalHunks * 16;

  let metaPayload: Uint8Array | null = null;
  if (!isDvd) {
    const trackStrings: string[] = [];
    let trackNum = 1;
    for (const seg of segmentPlans) {
      const frameSize = seg.pad2352 ? 2448 : seg.rawSectorSize === 2048 ? 2048 : 2448;
      const frames = Math.max(1, Math.floor(seg.logicalBytes / frameSize));
      const chdType =
        seg.mode === 'AUDIO'
          ? 'AUDIO'
          : seg.pad2352
            ? seg.mode.includes('MODE2')
              ? 'MODE2_RAW'
              : 'MODE1_RAW'
            : 'MODE1';
      trackStrings.push(
        `TRACK:${trackNum++} TYPE:${chdType} SUBTYPE:NONE FRAMES:${frames} PREGAP:0 PGTYPE:MODE1 PGSUB:NONE POSTGAP:0`,
      );
    }
    const ascii = `${trackStrings.join('\0')}\0`;
    metaPayload = new TextEncoder().encode(ascii);
  }

  const hdr = new Uint8Array(CHD_V4_HEADER_SIZE);
  const mapBytes = new Uint8Array(mapSize);
  const blobParts: BlobPart[] = [hdr, mapBytes];

  const rawSha1 = new Sha1Digest();
  const combinedSha1 = new Sha1Digest();
  let shaRemaining = logicalBytes;
  let curOutOffset = CHD_V4_HEADER_SIZE + mapSize;

  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  const workerCount = opts.threads && opts.threads > 0 ? opts.threads : Math.min(8, cores);
  const pool = new ChdWorkerPool(workerCount);
  const batchHunks = 48; // ~940 KB per worker batch
  const maxInFlight = pool.size * 2;

  // Sequential sector reader across segmentPlans
  let segIdx = 0;
  let segFileOffset = 0;
  let remInSector = 0;
  const bufferedSliceCache: {
    segIdx: number;
    start: number;
    end: number;
    data: Uint8Array;
  } | null = null;
  void bufferedSliceCache;

  const SLICE_READ_BYTES = 2 * 1024 * 1024;
  let readBuf = new Uint8Array(0);
  let readBufPos = 0;

  async function readNextBytes(count: number): Promise<Uint8Array> {
    const out = new Uint8Array(count);
    let filled = 0;
    while (filled < count && segIdx < segmentPlans.length) {
      const seg = segmentPlans[segIdx];
      if (readBufPos >= readBuf.length) {
        if (segFileOffset >= seg.file.size) {
          segIdx++;
          segFileOffset = 0;
          continue;
        }
        const take = Math.min(SLICE_READ_BYTES, seg.file.size - segFileOffset);
        readBuf = new Uint8Array(
          await seg.file.slice(segFileOffset, segFileOffset + take).arrayBuffer(),
        );
        segFileOffset += take;
        readBufPos = 0;
      }
      const avail = readBuf.length - readBufPos;
      const copyLen = Math.min(avail, count - filled);
      out.set(readBuf.subarray(readBufPos, readBufPos + copyLen), filled);
      readBufPos += copyLen;
      filled += copyLen;
    }
    return filled === count ? out : out.subarray(0, filled);
  }
  void remInSector;

  async function readOneHunk(): Promise<Uint8Array> {
    const hunk = new Uint8Array(hunkBytes);
    if (segIdx >= segmentPlans.length) return hunk;

    if (!segmentPlans[segIdx].pad2352 && segmentPlans.length === 1) {
      const chunk = await readNextBytes(hunkBytes);
      hunk.set(chunk, 0);
      return hunk;
    }

    let dst = 0;
    while (dst < hunkBytes && segIdx < segmentPlans.length) {
      const seg = segmentPlans[segIdx];
      if (seg.pad2352) {
        const sec = await readNextBytes(2352);
        if (sec.length === 0) break;
        hunk.set(sec, dst);
        dst += Math.min(2448, hunkBytes - dst);
      } else {
        const take = hunkBytes - dst;
        const chunk = await readNextBytes(take);
        if (chunk.length === 0) break;
        hunk.set(chunk, dst);
        dst += chunk.length;
      }
    }
    return hunk;
  }

  let nextSubmitHunk = 0;
  let nextWriteHunk = 0;
  const inflightQueue: Array<
    Promise<{ payloads: Uint8Array[]; crcs: number[]; compressedFlags: boolean[] }>
  > = [];

  try {
    while (nextWriteHunk < totalHunks) {
      checkAborted(opts.signal);

      while (nextSubmitHunk < totalHunks && inflightQueue.length < maxInFlight) {
        const count = Math.min(batchHunks, totalHunks - nextSubmitHunk);
        const batch: Uint8Array[] = [];
        for (let i = 0; i < count; i++) {
          const h = await readOneHunk();
          const hashLen = Math.min(h.length, shaRemaining);
          if (hashLen > 0) {
            const slice = hashLen === h.length ? h : h.subarray(0, hashLen);
            rawSha1.update(slice);
            combinedSha1.update(slice);
            shaRemaining -= hashLen;
          }
          batch.push(h);
        }
        nextSubmitHunk += count;
        inflightQueue.push(pool.compressBatch(hunkBytes, batch));
      }

      const res = await inflightQueue.shift()!;
      for (let i = 0; i < res.payloads.length; i++) {
        const payload = res.payloads[i];
        const mOff = nextWriteHunk * 16;
        writeUint64BE(mapBytes, mOff, curOutOffset);
        writeUint32BE(mapBytes, mOff + 8, res.crcs[i]);
        const len = payload.length;
        mapBytes[mOff + 12] = (len >>> 8) & 0xff;
        mapBytes[mOff + 13] = len & 0xff;
        mapBytes[mOff + 14] = (len >>> 16) & 0xff;
        mapBytes[mOff + 15] = res.compressedFlags[i]
          ? MAP_ENTRY_TYPE_COMPRESSED
          : MAP_ENTRY_TYPE_UNCOMPRESSED;

        blobParts.push(payload.buffer as ArrayBuffer);
        curOutOffset += len;
        nextWriteHunk++;
      }

      opts.onProgress?.({
        fraction: Math.min(0.99, nextWriteHunk / totalHunks),
        message: `CHD: ${nextWriteHunk} / ${totalHunks} blocos`,
      });
    }
  } finally {
    pool.dispose();
  }

  const rawDigest = rawSha1.digest();
  let metaOffset = 0;
  if (metaPayload) {
    metaOffset = curOutOffset;
    const metaHdr = new Uint8Array(16);
    const tag = new TextEncoder().encode('CHT2');
    metaHdr.set(tag, 0);
    metaHdr[4] = 0x01; // CHDMETAF_CHECKSUM
    metaHdr[5] = (metaPayload.length >>> 16) & 0xff;
    metaHdr[6] = (metaPayload.length >>> 8) & 0xff;
    metaHdr[7] = metaPayload.length & 0xff;
    blobParts.push(metaHdr, metaPayload as unknown as BlobPart);

    combinedSha1.update(tag);
    const metaLenBytes = new Uint8Array(4);
    writeUint32BE(metaLenBytes, 0, metaPayload.length);
    combinedSha1.update(metaLenBytes);
    combinedSha1.update(metaPayload);
  }
  const combinedDigest = combinedSha1.digest();

  hdr.set(new TextEncoder().encode('MComprHD'), 0);
  writeUint32BE(hdr, 0x08, CHD_V4_HEADER_SIZE);
  writeUint32BE(hdr, 0x0c, 4);
  writeUint32BE(hdr, 0x10, 0);
  writeUint32BE(hdr, 0x14, CHDCOMPRESSION_ZLIB);
  writeUint32BE(hdr, 0x18, totalHunks);
  writeUint64BE(hdr, 0x1c, logicalBytes);
  writeUint64BE(hdr, 0x24, metaOffset);
  writeUint32BE(hdr, 0x2c, hunkBytes);
  hdr.set(combinedDigest, 0x30);
  hdr.set(rawDigest, 0x58);

  opts.onProgress?.({ fraction: 1, message: 'Concluído!' });
  const outputBlob = new Blob(blobParts, { type: 'application/octet-stream' });
  const outputName = `${getStem(inputFile.name)}.chd`;

  return {
    outputBlob,
    outputName,
    inputBytes: totalRawSize,
    outputBytes: outputBlob.size,
  };
}

export async function extractChd(
  chdFile: File,
  opts: ExtractChdOptions = {},
): Promise<ChdResult> {
  checkAborted(opts.signal);

  const hdr = new Uint8Array(await chdFile.slice(0, 124).arrayBuffer());
  if (hdr.length < 76 || String.fromCharCode(...hdr.subarray(0, 8)) !== 'MComprHD') {
    throw new Error('Not a valid CHD file.');
  }

  const dv = new DataView(hdr.buffer);
  const hdrLen = dv.getUint32(0x08, false);
  const version = dv.getUint32(0x0c, false);
  if (version !== 3 && version !== 4) {
    throw new Error(
      `CHD v${version} extraction uses native chdman/LZMA; CHD v3/v4 ZLIB extraction is supported in browser mode.`,
    );
  }

  const compression = dv.getUint32(0x14, false);
  if (compression !== 0 && compression !== CHDCOMPRESSION_ZLIB) {
    throw new Error(`Unsupported CHD v${version} compression codec #${compression}.`);
  }

  const totalHunks = dv.getUint32(0x18, false);
  const logicalBytes = Number(dv.getBigUint64(0x1c, false));
  const hunkBytes = dv.getUint32(0x2c, false);

  const map = new Uint8Array(
    await chdFile.slice(hdrLen, hdrLen + totalHunks * 16).arrayBuffer(),
  );
  const mapDv = new DataView(map.buffer);

  const cores =
    typeof navigator !== 'undefined' && navigator.hardwareConcurrency
      ? navigator.hardwareConcurrency
      : 4;
  const workerCount = opts.threads && opts.threads > 0 ? opts.threads : Math.min(8, cores);
  const pool = new ChdWorkerPool(workerCount);
  const outputHunks: Uint8Array[] = [];
  let remainingOut = logicalBytes;

  try {
    const BATCH = 32;
    for (let start = 0; start < totalHunks; start += BATCH) {
      checkAborted(opts.signal);
      const end = Math.min(totalHunks, start + BATCH);

      // Collect compressed hunk jobs in this batch so workers decompress in parallel
      const toDecompress: Array<{ idx: number; compressed: Uint8Array }> = [];
      const resolvedBatch = new Array<Uint8Array | null>(end - start).fill(null);

      for (let h = start; h < end; h++) {
        const mOff = h * 16;
        const offset = Number(mapDv.getBigUint64(mOff, false));
        const compLen =
          (map[mOff + 12] << 8) | map[mOff + 13] | (map[mOff + 14] << 16);
        const flags = map[mOff + 15] & 0x0f;

        if (flags === MAP_ENTRY_TYPE_COMPRESSED) {
          const comp = new Uint8Array(
            await chdFile.slice(offset, offset + compLen).arrayBuffer(),
          );
          toDecompress.push({ idx: h - start, compressed: comp });
        } else if (flags === MAP_ENTRY_TYPE_UNCOMPRESSED) {
          resolvedBatch[h - start] = new Uint8Array(
            await chdFile.slice(offset, offset + hunkBytes).arrayBuffer(),
          );
        } else if (flags === MAP_ENTRY_TYPE_MINI) {
          const raw = new Uint8Array(hunkBytes);
          const valBytes = map.subarray(mOff, mOff + 8);
          for (let p = 0; p < hunkBytes; p += 8) {
            const take = Math.min(8, hunkBytes - p);
            raw.set(valBytes.subarray(0, take), p);
          }
          resolvedBatch[h - start] = raw;
        } else if (flags === MAP_ENTRY_TYPE_SELF_HUNK) {
          const targetIdx = offset;
          if (targetIdx < outputHunks.length) {
            resolvedBatch[h - start] = outputHunks[targetIdx];
          } else {
            throw new Error(`Invalid CHD self-hunk reference #${targetIdx}`);
          }
        } else {
          throw new Error(`Unsupported CHD hunk map entry type: ${flags}`);
        }
      }

      if (toDecompress.length > 0) {
        const inflated = await pool.decompressBatch(
          toDecompress.map((d) => ({ compressed: d.compressed, expectedLen: hunkBytes })),
        );
        for (let k = 0; k < toDecompress.length; k++) {
          resolvedBatch[toDecompress[k].idx] = inflated[k];
        }
      }

      for (let b = 0; b < resolvedBatch.length; b++) {
        const rawHunk = resolvedBatch[b]!;
        const toWrite = Math.min(rawHunk.length, remainingOut);
        outputHunks.push(toWrite === rawHunk.length ? rawHunk : rawHunk.subarray(0, toWrite));
        remainingOut -= toWrite;
      }

      opts.onProgress?.({
        fraction: end / totalHunks,
        message: `Extraindo: ${end} / ${totalHunks} blocos`,
      });
    }
  } finally {
    pool.dispose();
  }

  const isDvd = hunkBytes % 2048 === 0 && hunkBytes % 2448 !== 0;
  const ext = isDvd ? 'iso' : 'bin';
  const outputBlob = new Blob(outputHunks as unknown as BlobPart[], {
    type: 'application/octet-stream',
  });
  const outputName = `${getStem(chdFile.name)}.${ext}`;

  opts.onProgress?.({ fraction: 1, message: 'Concluído!' });
  return {
    outputBlob,
    outputName,
    inputBytes: chdFile.size,
    outputBytes: outputBlob.size,
  };
}
