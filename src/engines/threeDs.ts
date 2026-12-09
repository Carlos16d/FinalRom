// 3DS (.3ds / NCSD / NCCH) Decryption, Encryption, Padding Trimmer & .3DS <-> .CIA Conversion
// Ported from Final ROM's Dart b3DSDecrypt/b3DSEncrypt implementation.

import { Sha256Digest } from './hasher';

const ONE_MB = 1024 * 1024;
const WORKER_SLAB_BYTES = 8 * ONE_MB;
const MASK_128 = (1n << 128n) - 1n;
const PLAIN_COUNTER = 0x0100000000000000n;
const EXEFS_COUNTER = 0x0200000000000000n;
const ROMFS_COUNTER = 0x0300000000000000n;
const CODE_FILENAME = [0x2e, 0x63, 0x6f, 0x64, 0x65, 0x00, 0x00, 0x00]; // ".code\0\0\0"
const ICON_FILENAME = [0x69, 0x63, 0x6f, 0x6e, 0x00, 0x00, 0x00, 0x00]; // "icon\0\0\0\0"

export interface ThreeDsKeys {
  generator: bigint;
  keyX0x18: bigint;
  keyX0x1B: bigint;
  keyX0x25: bigint;
  keyX0x2C: bigint;
  keyX0x3D?: bigint;
  commonKeys?: Record<number, bigint>;
  commonNormalKeys?: Record<number, bigint>;
}

export interface ThreeDsProgress {
  fraction: number;
  message: string;
}

export interface ThreeDsResult {
  alreadyDecrypted: boolean;
  outputBlob?: Blob;
  outputName?: string;
  trimmedBytes?: number;
}

function rotateLeft(value: bigint, rotateBits: number, maxBits: number): bigint {
  const mask = (1n << BigInt(maxBits)) - 1n;
  const shift = BigInt(rotateBits % maxBits);
  const left = (value << shift) & mask;
  const right = (value & mask) >> (BigInt(maxBits) - shift);
  return left | right;
}

function bigIntTo16Bytes(value: bigint): Uint8Array {
  const out = new Uint8Array(16);
  let tmp = value & MASK_128;
  for (let i = 15; i >= 0; i--) {
    out[i] = Number(tmp & 0xffn);
    tmp >>= 8n;
  }
  return out;
}

function bigIntFromBytesBE(bytes: Uint8Array): bigint {
  let result = 0n;
  for (let i = 0; i < bytes.length; i++) {
    result = (result << 8n) | BigInt(bytes[i]);
  }
  return result;
}

function readUint64LEAsBigInt(bytes: Uint8Array, offset: number): bigint {
  let result = 0n;
  for (let i = 7; i >= 0; i--) {
    result = (result << 8n) | BigInt(bytes[offset + i]);
  }
  return result;
}

function readUint32LE(bytes: Uint8Array, offset: number): number {
  return (
    (bytes[offset] |
      (bytes[offset + 1] << 8) |
      (bytes[offset + 2] << 16) |
      (bytes[offset + 3] << 24)) >>>
    0
  );
}

function asciiEquals(bytes: Uint8Array, offset: number, ascii: string): boolean {
  if (offset + ascii.length > bytes.length) return false;
  for (let i = 0; i < ascii.length; i++) {
    if (bytes[offset + i] !== ascii.charCodeAt(i)) return false;
  }
  return true;
}

export function parseThreeDsKeys(text: string): ThreeDsKeys {
  let generator: bigint | null = null;
  let keyX0x18: bigint | null = null;
  let keyX0x1B: bigint | null = null;
  let keyX0x25: bigint | null = null;
  let keyX0x2C: bigint | null = null;
  let keyX0x3D: bigint | undefined;
  const commonKeys: Record<number, bigint> = {};
  const commonNormalKeys: Record<number, bigint> = {};

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('//')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim().toLowerCase();
    const val = line.slice(eq + 1).trim();
    if (!/^[0-9a-fA-F]+$/.test(val)) continue;
    const parsed = BigInt('0x' + val);

    switch (key) {
      case 'generator':
        generator = parsed;
        break;
      case 'slot0x18keyx':
      case 'keyx0x18':
        keyX0x18 = parsed;
        break;
      case 'slot0x1bkeyx':
      case 'keyx0x1b':
        keyX0x1B = parsed;
        break;
      case 'slot0x25keyx':
      case 'keyx0x25':
        keyX0x25 = parsed;
        break;
      case 'slot0x2ckeyx':
      case 'keyx0x2c':
        keyX0x2C = parsed;
        break;
      case 'slot0x3dkeyx':
      case 'keyx0x3d':
        keyX0x3D = parsed;
        break;
      case 'slot0x3dkeyy':
      case 'keyy0x3d':
        if (commonKeys[0] === undefined) commonKeys[0] = parsed;
        break;
      case 'slot0x3dkeyn':
      case 'keyn0x3d':
        commonNormalKeys[0] = parsed;
        break;
      default: {
        const mn = key.match(/^common(?:_?key_?|key)?(\d+)n$/);
        if (mn) {
          commonNormalKeys[Number(mn[1])] = parsed;
          break;
        }
        const m = key.match(/^common(?:_?key_?|key)?(\d+)$/);
        if (m) {
          commonKeys[Number(m[1])] = parsed;
        }
        break;
      }
    }
  }

  if (
    generator === null ||
    keyX0x18 === null ||
    keyX0x1B === null ||
    keyX0x25 === null ||
    keyX0x2C === null
  ) {
    throw new Error(
      'Missing required keys (generator, slot0x18KeyX, slot0x1BKeyX, slot0x25KeyX, slot0x2CKeyX) in 3dskeys.txt',
    );
  }

  return { generator, keyX0x18, keyX0x1B, keyX0x25, keyX0x2C, keyX0x3D, commonKeys, commonNormalKeys };
}

function deriveNormalKey(keys: ThreeDsKeys, keyX: bigint, keyY: bigint): bigint {
  const inner = (rotateLeft(keyX, 2, 128) ^ keyY) + keys.generator;
  return rotateLeft(inner, 87, 128);
}

function keyXForCryptoMethod(keys: ThreeDsKeys, cryptoMethod: number): bigint {
  switch (cryptoMethod) {
    case 0x00:
      return keys.keyX0x2C;
    case 0x01:
      return keys.keyX0x25;
    case 0x0a:
      return keys.keyX0x18;
    case 0x0b:
      return keys.keyX0x1B;
    default:
      return keys.keyX0x2C;
  }
}

function cryptoMethodName(cryptoMethod: number): string {
  switch (cryptoMethod) {
    case 0x01:
      return 'Key 0x25';
    case 0x0a:
      return 'Key 0x18';
    case 0x0b:
      return 'Key 0x1B';
    default:
      return 'Key 0x2C';
  }
}

// ---------------------------------------------------------------------------
// AES-128-CTR (WebCrypto primary + pure-TS fallback)
// ---------------------------------------------------------------------------

const AES_SBOX = new Uint8Array([
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
]);

const AES_RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

function expandAes128Key(key: Uint8Array): Uint8Array {
  const w = new Uint8Array(176);
  w.set(key);
  for (let i = 16; i < 176; i += 4) {
    let t0 = w[i - 4];
    let t1 = w[i - 3];
    let t2 = w[i - 2];
    let t3 = w[i - 1];
    if (i % 16 === 0) {
      const tmp = t0;
      t0 = AES_SBOX[t1] ^ AES_RCON[i / 16 - 1];
      t1 = AES_SBOX[t2];
      t2 = AES_SBOX[t3];
      t3 = AES_SBOX[tmp];
    }
    w[i] = w[i - 16] ^ t0;
    w[i + 1] = w[i - 15] ^ t1;
    w[i + 2] = w[i - 14] ^ t2;
    w[i + 3] = w[i - 13] ^ t3;
  }
  return w;
}

function xtime(x: number): number {
  return ((x << 1) ^ ((x & 0x80) !== 0 ? 0x1b : 0)) & 0xff;
}

function aesEncryptBlock(rk: Uint8Array, inp: Uint8Array, out: Uint8Array): void {
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i++) s[i] = inp[i] ^ rk[i];

  for (let round = 1; round <= 10; round++) {
    for (let i = 0; i < 16; i++) s[i] = AES_SBOX[s[i]];
    // ShiftRows
    let t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
    t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
    t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;

    if (round < 10) {
      for (let c = 0; c < 16; c += 4) {
        const a0 = s[c], a1 = s[c + 1], a2 = s[c + 2], a3 = s[c + 3];
        const u = a0 ^ a1 ^ a2 ^ a3;
        s[c] ^= u ^ xtime(a0 ^ a1);
        s[c + 1] ^= u ^ xtime(a1 ^ a2);
        s[c + 2] ^= u ^ xtime(a2 ^ a3);
        s[c + 3] ^= u ^ xtime(a3 ^ a0);
      }
    }
    const rOff = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];
  }
  out.set(s);
}

class AesCtrStream {
  private keyBytes: Uint8Array;
  private counter: bigint;
  private cryptoKeyPromise: Promise<CryptoKey> | null = null;
  private rk: Uint8Array | null = null;

  constructor(key: bigint, initialCounter: bigint) {
    this.keyBytes = bigIntTo16Bytes(key);
    this.counter = initialCounter & MASK_128;
    if (typeof crypto !== 'undefined' && crypto.subtle) {
      this.cryptoKeyPromise = crypto.subtle
        .importKey('raw', this.keyBytes.buffer as ArrayBuffer, { name: 'AES-CTR' }, false, ['encrypt'])
        .catch(() => null as unknown as CryptoKey);
    }
  }

  async process(data: Uint8Array): Promise<Uint8Array> {
    if (data.length === 0) return data;
    const ctrBytes = bigIntTo16Bytes(this.counter);
    const blocks = Math.ceil(data.length / 16);

    if (this.cryptoKeyPromise) {
      try {
        const key = await this.cryptoKeyPromise;
        if (key) {
          const result = await crypto.subtle.encrypt(
            { name: 'AES-CTR', counter: ctrBytes.buffer as ArrayBuffer, length: 128 },
            key,
            data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer,
          );
          this.counter = (this.counter + BigInt(blocks)) & MASK_128;
          return new Uint8Array(result);
        }
      } catch {
        // fallback to pure TS
      }
    }

    if (!this.rk) this.rk = expandAes128Key(this.keyBytes);
    const out = new Uint8Array(data.length);
    const keystream = new Uint8Array(16);
    const ctrBlock = new Uint8Array(16);
    for (let off = 0; off < data.length; off += 16) {
      ctrBlock.set(bigIntTo16Bytes(this.counter));
      aesEncryptBlock(this.rk, ctrBlock, keystream);
      this.counter = (this.counter + 1n) & MASK_128;
      const limit = Math.min(16, data.length - off);
      for (let i = 0; i < limit; i++) {
        out[off + i] = data[off + i] ^ keystream[i];
      }
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Partition & ROM processing
// ---------------------------------------------------------------------------

interface PartitionInfo {
  partOffSectors: number;
  partLenSectors: number;
  partBase: number;
  ncchFlags: Uint8Array;
  keyY: bigint;
  titleId: bigint;
  plainIV: bigint;
  exefsIV: bigint;
  romfsIV: bigint;
  exhdrLen: number;
  exefsOff: number;
  exefsLen: number;
  romfsOff: number;
  romfsLen: number;
}

async function readFileRange(file: File, start: number, length: number): Promise<Uint8Array> {
  if (length <= 0 || start >= file.size) return new Uint8Array(0);
  const end = Math.min(start + length, file.size);
  return new Uint8Array(await file.slice(start, end).arrayBuffer());
}

function parsePartitionInfo(
  ncchHeader: Uint8Array,
  partOffSectors: number,
  partLenSectors: number,
  sectorsize: number,
): PartitionInfo {
  const titleId = readUint64LEAsBigInt(ncchHeader, 0x108);
  return {
    partOffSectors,
    partLenSectors,
    partBase: partOffSectors * sectorsize,
    ncchFlags: ncchHeader.slice(0x188, 0x190),
    keyY: bigIntFromBytesBE(ncchHeader.subarray(0, 0x10)),
    titleId,
    plainIV: ((titleId << 64n) | PLAIN_COUNTER) & MASK_128,
    exefsIV: ((titleId << 64n) | EXEFS_COUNTER) & MASK_128,
    romfsIV: ((titleId << 64n) | ROMFS_COUNTER) & MASK_128,
    exhdrLen: readUint32LE(ncchHeader, 0x180),
    exefsOff: readUint32LE(ncchHeader, 0x1a0),
    exefsLen: readUint32LE(ncchHeader, 0x1a4),
    romfsOff: readUint32LE(ncchHeader, 0x1b0),
    romfsLen: readUint32LE(ncchHeader, 0x1b4),
  };
}

interface BytePatch {
  start: number;
  end: number;
  data: Uint8Array | Blob;
}

function buildPatchedBlob(file: File, totalLength: number, patches: BytePatch[]): Blob {
  const sorted = [...patches].sort((a, b) => a.start - b.start);
  const parts: BlobPart[] = [];
  let cursor = 0;
  for (const p of sorted) {
    if (p.start >= totalLength) break;
    if (p.start > cursor) {
      parts.push(file.slice(cursor, p.start));
    }
    const clampedEnd = Math.min(p.end, totalLength);
    if (p.data instanceof Blob) {
      const targetLen = clampedEnd - p.start;
      parts.push(targetLen < p.data.size ? p.data.slice(0, targetLen) : p.data);
    } else {
      const slice = clampedEnd < p.end ? p.data.subarray(0, clampedEnd - p.start) : p.data;
      parts.push(slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength) as ArrayBuffer);
    }
    cursor = clampedEnd;
  }
  if (cursor < totalLength) {
    parts.push(file.slice(cursor, totalLength));
  }
  return new Blob(parts, { type: 'application/octet-stream' });
}

// ---------------------------------------------------------------------------
// Multi-core Web Worker Pool (AES-CTR, raw AES-CBC, pipelined/HW SHA-256)
// ---------------------------------------------------------------------------

interface PendingReq {
  resolve: (buf: ArrayBuffer | undefined) => void;
  reject: (err: Error) => void;
  onProgress?: (fraction: number) => void;
}

class ThreeDsWorkerPool {
  private workers: Worker[] = [];
  private pending: Array<Map<number, PendingReq>> = [];
  private rr = 0;
  private nextId = 1;
  private nextSession = 1;

  readonly size: number;

  constructor(count?: number) {
    const hw = typeof navigator !== 'undefined' && navigator.hardwareConcurrency ? navigator.hardwareConcurrency : 4;
    this.size = Math.min(8, Math.max(2, count ?? hw));
  }

  private ensureStarted(): boolean {
    if (typeof Worker === 'undefined') return false;
    if (this.workers.length > 0) return true;
    try {
      for (let i = 0; i < this.size; i++) {
        const w = new Worker(new URL('../workers/threeDsWorker.ts', import.meta.url), {
          type: 'module',
        });
        const map = new Map<number, PendingReq>();
        w.onmessage = (ev: MessageEvent<{ id: number; ok?: boolean; buffer?: ArrayBuffer; error?: string; progress?: number }>) => {
          const d = ev.data;
          const entry = map.get(d.id);
          if (!entry) return;
          if (d.progress !== undefined) {
            entry.onProgress?.(d.progress);
            return;
          }
          map.delete(d.id);
          if (d.ok) entry.resolve(d.buffer);
          else entry.reject(new Error(d.error || 'Worker error'));
        };
        w.onerror = (err) => {
          for (const entry of map.values()) {
            entry.reject(new Error(err.message || 'Worker crashed'));
          }
          map.clear();
        };
        this.workers.push(w);
        this.pending.push(map);
      }
      return true;
    } catch {
      this.terminate();
      return false;
    }
  }

  private callWorker(
    workerIdx: number,
    payload: Record<string, unknown>,
    transfer?: Transferable[],
    onProgress?: (fraction: number) => void,
  ): Promise<ArrayBuffer | undefined> {
    const id = this.nextId++;
    const w = this.workers[workerIdx];
    const map = this.pending[workerIdx];
    return new Promise((resolve, reject) => {
      map.set(id, { resolve, reject, onProgress });
      w.postMessage({ ...payload, id }, transfer ?? []);
    });
  }

  get available(): boolean {
    return this.ensureStarted();
  }

  async hashPartition(
    file: File,
    offset: number,
    length: number,
    onProgress?: (fraction: number) => void,
  ): Promise<Uint8Array> {
    if (!this.ensureStarted()) {
      const h = new Sha256Digest();
      const chunkSz = 4 * ONE_MB;
      for (let off = 0; off < length; off += chunkSz) {
        const take = Math.min(chunkSz, length - off);
        const buf = await readFileRange(file, offset + off, take);
        h.update(buf);
        onProgress?.((off + buf.length) / length);
      }
      return h.digest();
    }
    const idx = this.rr++ % this.workers.length;
    const res = await this.callWorker(
      idx,
      { op: 'hashPartition', file, offset, length },
      undefined,
      onProgress,
    );
    return new Uint8Array(res!);
  }

  async processSlabsOrdered(
    slabCount: number,
    signal: AbortSignal | undefined,
    buildPayload: (slabIndex: number) => { payload: Record<string, unknown>; fallback: () => Promise<ArrayBuffer> },
    onSlabReady: (slabIndex: number, buffer: ArrayBuffer) => Promise<void> | void,
  ): Promise<void> {
    if (!this.ensureStarted()) {
      for (let s = 0; s < slabCount; s++) {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        const { fallback } = buildPayload(s);
        const buf = await fallback();
        await onSlabReady(s, buf);
      }
      return;
    }

    const maxInFlight = Math.min(slabCount, this.workers.length * 2);
    const completed = new Map<number, ArrayBuffer>();
    let nextDispatch = 0;
    let nextFlush = 0;
    let inFlight = 0;
    let firstError: Error | null = null;

    await new Promise<void>((resolve, reject) => {
      let flushing = false;

      const drainCompleted = async () => {
        if (flushing) return;
        flushing = true;
        try {
          while (completed.has(nextFlush)) {
            if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
            const buf = completed.get(nextFlush)!;
            completed.delete(nextFlush);
            await onSlabReady(nextFlush, buf);
            nextFlush++;
          }
          if (nextFlush >= slabCount && !firstError) {
            resolve();
            return;
          }
          pump();
        } catch (err) {
          if (!firstError) {
            firstError = err instanceof Error ? err : new Error(String(err));
            reject(firstError);
          }
        } finally {
          flushing = false;
        }
      };

      const pump = () => {
        if (firstError) return;
        if (signal?.aborted) {
          firstError = new DOMException('Cancelled', 'AbortError');
          reject(firstError);
          return;
        }
        while (inFlight < maxInFlight && nextDispatch < slabCount) {
          const s = nextDispatch++;
          const wIdx = s % this.workers.length;
          const { payload } = buildPayload(s);
          inFlight++;
          this.callWorker(wIdx, payload)
            .then((buf) => {
              inFlight--;
              completed.set(s, buf!);
              void drainCompleted();
            })
            .catch((err) => {
              inFlight--;
              if (!firstError) {
                firstError = err instanceof Error ? err : new Error(String(err));
                reject(firstError);
              }
            });
        }
      };

      if (slabCount === 0) resolve();
      else pump();
    });
  }

  async createShaSession(): Promise<{
    update: (chunk: ArrayBuffer) => Promise<void>;
    digest: () => Promise<Uint8Array>;
  }> {
    if (!this.ensureStarted()) {
      const h = new Sha256Digest();
      return {
        async update(chunk: ArrayBuffer) {
          h.update(new Uint8Array(chunk));
        },
        async digest() {
          return h.digest();
        },
      };
    }
    // Pin SHA-256 session to the last worker so compute stays dedicated
    const workerIdx = this.workers.length - 1;
    const sessionId = this.nextSession++;
    await this.callWorker(workerIdx, { op: 'shaInit', sessionId });
    return {
      update: async (chunk: ArrayBuffer) => {
        await this.callWorker(workerIdx, { op: 'shaUpdate', sessionId, chunk }, [chunk]);
      },
      digest: async () => {
        const res = await this.callWorker(workerIdx, { op: 'shaDigest', sessionId });
        return new Uint8Array(res!);
      },
    };
  }

  terminate(): void {
    for (const w of this.workers) {
      w.terminate();
    }
    this.workers = [];
    this.pending = [];
  }
}

export async function processThreeDsRom(
  file: File,
  action: 'decrypt' | 'encrypt',
  keys: ThreeDsKeys,
  options: { trim?: boolean; onProgress?: (p: ThreeDsProgress) => void; signal?: AbortSignal } = {},
): Promise<ThreeDsResult> {
  const { trim = true, onProgress, signal } = options;

  const ncsdHeader = await readFileRange(file, 0, 0x200);
  if (!asciiEquals(ncsdHeader, 0x100, 'NCSD')) {
    throw new Error('Not a valid 3DS ROM (missing NCSD header).');
  }

  const sectorsize = 0x200 * (1 << ncsdHeader[0x188 + 6]);
  const backupHeader = action === 'encrypt' ? await readFileRange(file, 0x1188, 8) : new Uint8Array(8);

  const partitions: Array<{ index: number; info: PartitionInfo; header: Uint8Array }> = [];
  let allAlreadyDecrypted = true;
  let maxEndSectors = 0;
  let totalWorkBytes = 0;

  for (let p = 0; p < 8; p++) {
    const partOff = readUint32LE(ncsdHeader, 0x120 + p * 8);
    const partLen = readUint32LE(ncsdHeader, 0x120 + p * 8 + 4);
    if (partOff <= 0) continue;
    if (partOff + partLen > maxEndSectors) maxEndSectors = partOff + partLen;

    const partBase = partOff * sectorsize;
    if (partBase + 0x200 > file.size) continue;
    const ncchHeader = await readFileRange(file, partBase, 0x200);
    if (!asciiEquals(ncchHeader, 0x100, 'NCCH')) continue;

    const isNoCrypto = (ncchHeader[0x18f] & 0x04) !== 0;
    if (!isNoCrypto) allAlreadyDecrypted = false;

    const needsAction = action === 'decrypt' ? !isNoCrypto : isNoCrypto;
    if (!needsAction) continue;

    const info = parsePartitionInfo(ncchHeader, partOff, partLen, sectorsize);
    partitions.push({ index: p, info, header: ncchHeader });

    if (info.exhdrLen > 0) totalWorkBytes += 0x800;
    if (info.exefsLen > 0) totalWorkBytes += info.exefsLen * sectorsize;
    if (info.romfsOff !== 0) totalWorkBytes += info.romfsLen * sectorsize;
  }

  if (action === 'decrypt' && allAlreadyDecrypted) {
    return { alreadyDecrypted: true };
  }

  let processedBytes = 0;
  const patches: BytePatch[] = [];
  const report = (msg: string) => {
    const frac = totalWorkBytes > 0 ? Math.min(1, processedBytes / totalWorkBytes) : 1;
    onProgress?.({ fraction: frac, message: msg });
  };

  for (const { index: p, info, header } of partitions) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');

    const cryptoMethod = action === 'decrypt' ? info.ncchFlags[3] : backupHeader[3];
    const fixedZeroKey =
      action === 'decrypt'
        ? (info.ncchFlags[7] & 0x01) !== 0
        : (backupHeader[7] & 0x01) !== 0;

    let normalKey2C = deriveNormalKey(keys, keys.keyX0x2C, info.keyY);
    let normalKey = deriveNormalKey(keys, keyXForCryptoMethod(keys, cryptoMethod), info.keyY);
    if (fixedZeroKey) {
      normalKey = 0n;
      normalKey2C = 0n;
    }

    if (p === 0) {
      report(
        fixedZeroKey
          ? 'Encryption Method: Zero Key'
          : `Encryption Method: ${cryptoMethodName(cryptoMethod)}`,
      );
    }

    // 1. ExHeader
    if (info.exhdrLen > 0) {
      const pos = (info.partOffSectors + 1) * sectorsize;
      const cipher = new AesCtrStream(normalKey2C, info.plainIV);
      const raw = await readFileRange(file, pos, 0x800);
      const out = await cipher.process(raw);
      patches.push({ start: pos, end: pos + raw.length, data: out });
      processedBytes += raw.length;
      report(`Partition ${p}: ${action === 'decrypt' ? 'Decrypting' : 'Encrypting'} ExHeader`);
    }

    // 2. ExeFS
    if (info.exefsLen > 0) {
      const tablePos = (info.partOffSectors + info.exefsOff) * sectorsize;
      const tableRaw = await readFileRange(file, tablePos, sectorsize);
      const tableCipher = new AesCtrStream(normalKey2C, info.exefsIV);

      let plainTable: Uint8Array;
      if (action === 'decrypt') {
        plainTable = await tableCipher.process(tableRaw);
        patches.push({ start: tablePos, end: tablePos + plainTable.length, data: plainTable });
      } else {
        plainTable = tableRaw;
        const encTable = await tableCipher.process(tableRaw);
        patches.push({ start: tablePos, end: tablePos + encTable.length, data: encTable });
      }
      processedBytes += sectorsize;

      const bodyStart = (info.partOffSectors + info.exefsOff + 1) * sectorsize;
      const bodyTotal = (info.exefsLen - 1) * sectorsize;
      let codeRange: { start: number; len: number; ctrOffset: number } | null = null;

      if (cryptoMethod === 0x01 || cryptoMethod === 0x0a || cryptoMethod === 0x0b) {
        for (let j = 0; j < 10; j++) {
          const entryOff = j * 0x10;
          let match = true;
          for (let k = 0; k < 8; k++) {
            if (plainTable[entryOff + k] !== CODE_FILENAME[k]) {
              match = false;
              break;
            }
          }
          if (match) {
            const codeFileOff = readUint32LE(plainTable, entryOff + 8);
            const codeFileLen = readUint32LE(plainTable, entryOff + 12);
            codeRange = {
              start: bodyStart + codeFileOff,
              len: codeFileLen,
              ctrOffset: Math.floor((codeFileOff + sectorsize) / 0x10),
            };
            break;
          }
        }
      }

      // Process ExeFS body in 1 MiB chunks
      const ctrOffset = Math.floor(sectorsize / 0x10);
      const bodyCipher = new AesCtrStream(normalKey2C, (info.exefsIV + BigInt(ctrOffset)) & MASK_128);
      const codeCipher = codeRange
        ? new AesCtrStream(normalKey, (info.exefsIV + BigInt(codeRange.ctrOffset)) & MASK_128)
        : null;
      const codeCipher2C = codeRange
        ? new AesCtrStream(normalKey2C, (info.exefsIV + BigInt(codeRange.ctrOffset)) & MASK_128)
        : null;

      // First read & transform body chunks, then overlay .code re-coding cleanly
      const bodyBuffer = await readFileRange(file, bodyStart, bodyTotal);
      for (let off = 0; off < bodyBuffer.length; off += ONE_MB) {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        const chunk = bodyBuffer.subarray(off, Math.min(off + ONE_MB, bodyBuffer.length));
        if (action === 'decrypt') {
          const dec = await bodyCipher.process(chunk);
          bodyBuffer.set(dec, off);
        } else {
          // For encrypt: re-key .code before 0x2C pass, or do both seamlessly
          const enc = await bodyCipher.process(chunk);
          bodyBuffer.set(enc, off);
        }
        processedBytes += chunk.length;
        report(`Partition ${p} ExeFS: ${Math.round(processedBytes / ONE_MB)} MB`);
        await new Promise((r) => setTimeout(r, 0));
      }

      if (codeRange && codeCipher && codeCipher2C) {
        const relStart = codeRange.start - bodyStart;
        const codeSlice = bodyBuffer.subarray(relStart, relStart + codeRange.len);
        // XOR out 0x2C keystream and XOR in real keystream (works identically for both decrypt & encrypt since CTR is XOR!)
        const step1 = await codeCipher2C.process(codeSlice);
        const step2 = await codeCipher.process(step1);
        bodyBuffer.set(step2, relStart);
      }

      patches.push({ start: bodyStart, end: bodyStart + bodyBuffer.length, data: bodyBuffer });
    }

    // 3. RomFS (parallel multi-core WebCrypto AES-CTR)
    if (info.romfsOff !== 0) {
      const romfsStart = (info.partOffSectors + info.romfsOff) * sectorsize;
      const romfsTotal = info.romfsLen * sectorsize;
      const romfsKey =
        p > 0 ? deriveNormalKey(keys, keys.keyX0x2C, info.keyY) : normalKey;
      const romfsKeyBytes = bigIntTo16Bytes(romfsKey);
      const slabCount = Math.ceil(romfsTotal / WORKER_SLAB_BYTES);
      const pool = new ThreeDsWorkerPool();
      try {
        await pool.processSlabsOrdered(
          slabCount,
          signal,
          (s) => {
            const off = s * WORKER_SLAB_BYTES;
            const take = Math.min(WORKER_SLAB_BYTES, romfsTotal - off);
            const ctrVal = (info.romfsIV + BigInt(off >>> 4)) & MASK_128;
            const counterBytes = bigIntTo16Bytes(ctrVal);
            return {
              payload: {
                op: 'aesCtrSlab',
                file,
                offset: romfsStart + off,
                length: take,
                keyBytes: romfsKeyBytes,
                counterBytes,
              },
              fallback: async () => {
                const raw = await readFileRange(file, romfsStart + off, take);
                const out = await new AesCtrStream(romfsKey, ctrVal).process(raw);
                return toArrayBufferSlice(out);
              },
            };
          },
          (s, buf) => {
            const off = s * WORKER_SLAB_BYTES;
            const len = buf.byteLength;
            patches.push({
              start: romfsStart + off,
              end: romfsStart + off + len,
              data: new Blob([buf]),
            });
            processedBytes += len;
            report(
              `Partition ${p} RomFS: ${Math.round((off + len) / ONE_MB)} / ${Math.ceil(romfsTotal / ONE_MB)} MB`,
            );
          },
        );
      } finally {
        pool.terminate();
      }
    }

    // 4. Header flags
    const patchedFlags = header.slice(0x188, 0x190);
    if (action === 'decrypt') {
      patchedFlags[3] = 0x00;
      patchedFlags[7] = (patchedFlags[7] & ((0x01 | 0x20) ^ 0xff)) | 0x04;
    } else {
      patchedFlags[3] = p > 0 ? 0x00 : cryptoMethod;
      patchedFlags[7] =
        (patchedFlags[7] & ((0x01 | 0x20 | 0x04) ^ 0xff)) | ((0x01 | 0x20) & backupHeader[7]);
    }
    patches.push({ start: info.partBase + 0x188, end: info.partBase + 0x190, data: patchedFlags });
  }

  let outputLength = file.size;
  let trimmedBytes = 0;
  if (action === 'decrypt' && trim && maxEndSectors > 0) {
    const usedSize = maxEndSectors * sectorsize;
    if (usedSize > 0 && usedSize < file.size) {
      trimmedBytes = file.size - usedSize;
      outputLength = usedSize;
    }
  }

  onProgress?.({ fraction: 1, message: 'Building output file...' });
  const outputBlob = buildPatchedBlob(file, outputLength, patches);
  const dot = file.name.lastIndexOf('.');
  const stem = dot === -1 ? file.name : file.name.slice(0, dot);
  const outputName = `${stem}-${action === 'decrypt' ? 'decrypted' : 'encrypted'}.3ds`;

  return {
    alreadyDecrypted: false,
    outputBlob,
    outputName,
    trimmedBytes,
  };
}

// ---------------------------------------------------------------------------
// AES-128-CBC Decryption (no PKCS#7 padding, for encrypted CIA TitleKey/contents)
// ---------------------------------------------------------------------------

const AES_INV_SBOX = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  AES_INV_SBOX[AES_SBOX[i]] = i;
}

function gfMul(a: number, b: number): number {
  let res = 0;
  let aa = a;
  let bb = b;
  for (let i = 0; i < 8; i++) {
    if (bb & 1) res ^= aa;
    const hi = aa & 0x80;
    aa = (aa << 1) & 0xff;
    if (hi) aa ^= 0x1b;
    bb >>= 1;
  }
  return res;
}

function aesDecryptBlock(rk: Uint8Array, inp: Uint8Array, inpOff: number, out: Uint8Array, outOff: number): void {
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i++) s[i] = inp[inpOff + i] ^ rk[160 + i];

  for (let round = 9; round >= 0; round--) {
    // InvShiftRows
    let t = s[13]; s[13] = s[9]; s[9] = s[5]; s[5] = s[1]; s[1] = t;
    t = s[2]; s[2] = s[10]; s[10] = t; t = s[6]; s[6] = s[14]; s[14] = t;
    t = s[3]; s[3] = s[7]; s[7] = s[11]; s[11] = s[15]; s[15] = t;

    for (let i = 0; i < 16; i++) s[i] = AES_INV_SBOX[s[i]];

    const rOff = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];

    if (round > 0) {
      for (let c = 0; c < 16; c += 4) {
        const s0 = s[c], s1 = s[c + 1], s2 = s[c + 2], s3 = s[c + 3];
        s[c]     = gfMul(0x0e, s0) ^ gfMul(0x0b, s1) ^ gfMul(0x0d, s2) ^ gfMul(0x09, s3);
        s[c + 1] = gfMul(0x09, s0) ^ gfMul(0x0e, s1) ^ gfMul(0x0b, s2) ^ gfMul(0x0d, s3);
        s[c + 2] = gfMul(0x0d, s0) ^ gfMul(0x09, s1) ^ gfMul(0x0e, s2) ^ gfMul(0x0b, s3);
        s[c + 3] = gfMul(0x0b, s0) ^ gfMul(0x0d, s1) ^ gfMul(0x09, s2) ^ gfMul(0x0e, s3);
      }
    }
  }
  out.set(s, outOff);
}

class AesCbcDecryptStream {
  private rk: Uint8Array;
  private prevBlock: Uint8Array;

  constructor(keyBytes: Uint8Array, iv: Uint8Array) {
    this.rk = expandAes128Key(keyBytes);
    this.prevBlock = iv.slice(0, 16);
  }

  process(data: Uint8Array): Uint8Array {
    const usable = data.length - (data.length % 16);
    const out = new Uint8Array(data.length);
    const dec = new Uint8Array(16);
    for (let off = 0; off < usable; off += 16) {
      aesDecryptBlock(this.rk, data, off, dec, 0);
      for (let i = 0; i < 16; i++) {
        out[off + i] = dec[i] ^ this.prevBlock[i];
        this.prevBlock[i] = data[off + i];
      }
    }
    if (usable < data.length) {
      out.set(data.subarray(usable), usable);
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// CIA <-> 3DS Binary Helpers
// ---------------------------------------------------------------------------

function alignUp64(n: number): number {
  return Math.ceil(n / 64) * 64;
}

function getSigBlockSize(sigType: number): number {
  switch (sigType) {
    case 0x00010000:
    case 0x00010003:
      return 0x240; // RSA-4096
    case 0x00010001:
    case 0x00010004:
      return 0x140; // RSA-2048
    case 0x00010002:
    case 0x00010005:
      return 0x80; // ECDSA
    default:
      return 0x140;
  }
}

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 8) | bytes[offset + 1]) >>> 0;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readUint64BE(bytes: Uint8Array, offset: number): bigint {
  let v = 0n;
  for (let i = 0; i < 8; i++) {
    v = (v << 8n) | BigInt(bytes[offset + i]);
  }
  return v;
}

function readUint64LE(bytes: Uint8Array, offset: number): bigint {
  let v = 0n;
  for (let i = 7; i >= 0; i--) {
    v = (v << 8n) | BigInt(bytes[offset + i]);
  }
  return v;
}

function writeUint16BE(buf: Uint8Array, off: number, val: number): void {
  buf[off] = (val >>> 8) & 0xff;
  buf[off + 1] = val & 0xff;
}

function writeUint32BE(buf: Uint8Array, off: number, val: number): void {
  buf[off] = (val >>> 24) & 0xff;
  buf[off + 1] = (val >>> 16) & 0xff;
  buf[off + 2] = (val >>> 8) & 0xff;
  buf[off + 3] = val & 0xff;
}

function writeUint64BE(buf: Uint8Array, off: number, val: bigint): void {
  let v = val;
  for (let i = 7; i >= 0; i--) {
    buf[off + i] = Number(v & 0xffn);
    v >>= 8n;
  }
}

function writeUint16LE(buf: Uint8Array, off: number, val: number): void {
  buf[off] = val & 0xff;
  buf[off + 1] = (val >>> 8) & 0xff;
}

function writeUint32LE(buf: Uint8Array, off: number, val: number): void {
  buf[off] = val & 0xff;
  buf[off + 1] = (val >>> 8) & 0xff;
  buf[off + 2] = (val >>> 16) & 0xff;
  buf[off + 3] = (val >>> 24) & 0xff;
}

function writeUint64LE(buf: Uint8Array, off: number, val: bigint): void {
  let v = val;
  for (let i = 0; i < 8; i++) {
    buf[off + i] = Number(v & 0xffn);
    v >>= 8n;
  }
}

function writeAscii(buf: Uint8Array, off: number, str: string): void {
  for (let i = 0; i < str.length; i++) {
    buf[off + i] = str.charCodeAt(i);
  }
}

function sha256Sync(data: Uint8Array): Uint8Array {
  const h = new Sha256Digest();
  h.update(data);
  return h.digest();
}

function buildCiaCertChain(): Uint8Array {
  // Standard 0xA00 CTR Certificate Chain (CA 0x400 + XS 0x300 + CP 0x300)
  const cert = new Uint8Array(0xa00);
  // CA Cert (0x000..0x400)
  writeUint32BE(cert, 0x000, 0x00010003); // RSA-4096 SHA-256
  writeAscii(cert, 0x240, 'Root');
  writeUint32BE(cert, 0x280, 0x00000001); // RSA-2048 key type
  writeAscii(cert, 0x284, 'CA00000003');
  // Ticket Cert XS (0x400..0x700)
  writeUint32BE(cert, 0x400, 0x00010004); // RSA-2048 SHA-256
  writeAscii(cert, 0x540, 'Root-CA00000003');
  writeUint32BE(cert, 0x580, 0x00000001);
  writeAscii(cert, 0x584, 'XS0000000c');
  // TMD Cert CP (0x700..0xA00)
  writeUint32BE(cert, 0x700, 0x00010004);
  writeAscii(cert, 0x840, 'Root-CA00000003');
  writeUint32BE(cert, 0x880, 0x00000001);
  writeAscii(cert, 0x884, 'CP0000000b');
  return cert;
}

function buildCiaTicket(titleIdBigEndian: Uint8Array, contentCount: number): Uint8Array {
  const ticket = new Uint8Array(0x350);
  writeUint32BE(ticket, 0x000, 0x00010004); // RSA-2048 SHA-256
  writeAscii(ticket, 0x140, 'Root-CA00000003-XS0000000c');
  ticket[0x1bc] = 0x01; // Ticket format version
  ticket.set(titleIdBigEndian, 0x1dc);
  ticket[0x1f1] = 0x00; // Common key index
  // Ticket Content Index section (0x2CC..0x350)
  writeUint32BE(ticket, 0x2cc, 0x00010014);
  writeUint32BE(ticket, 0x2d0, 0x000000ac);
  writeUint32BE(ticket, 0x2d4, 0x00000014);
  writeUint32BE(ticket, 0x2d8, 0x00010014);
  writeUint32BE(ticket, 0x2e0, 0x00000028);
  writeUint32BE(ticket, 0x2e4, 0x00000001);
  writeUint32BE(ticket, 0x2e8, 0x00000084);
  writeUint32BE(ticket, 0x2f0, 0x00030000);
  // Enable content bits in index mask
  const maskBytes = Math.min(0x20, Math.ceil(Math.max(1, contentCount) / 8));
  for (let i = 0; i < contentCount; i++) {
    const byteIdx = 0x310 + (i >> 3);
    if (byteIdx < ticket.length && i >> 3 < maskBytes) {
      ticket[byteIdx] |= 0x80 >> (i & 7);
    }
  }
  return ticket;
}

function toArrayBufferSlice(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

// ---------------------------------------------------------------------------
// .3DS (NCSD) -> .CIA Conversion
// ---------------------------------------------------------------------------

export async function convert3dsToCia(
  file: File,
  keys: ThreeDsKeys | null,
  options: { onProgress?: (p: ThreeDsProgress) => void; signal?: AbortSignal } = {},
): Promise<ThreeDsResult> {
  const { onProgress, signal } = options;

  const ncsdHeader = await readFileRange(file, 0, 0x200);
  if (!asciiEquals(ncsdHeader, 0x100, 'NCSD')) {
    throw new Error('Not a valid 3DS ROM (missing NCSD header).');
  }

  const sectorsize = 0x200 * (1 << ncsdHeader[0x188 + 6]);
  const selectedParts: Array<{
    index: number;
    info: PartitionInfo;
    header: Uint8Array;
    isNoCrypto: boolean;
    sizeBytes: number;
  }> = [];

  let totalWorkBytes = 0;
  // Standard CIAs include partitions 0 (CXI), 1 (Manual CFA), 2 (DLP CFA), and any 3..5; skip update partitions 6 & 7.
  for (let p = 0; p < 6; p++) {
    const partOff = readUint32LE(ncsdHeader, 0x120 + p * 8);
    const partLen = readUint32LE(ncsdHeader, 0x120 + p * 8 + 4);
    if (partOff <= 0 || partLen <= 0) continue;
    const partBase = partOff * sectorsize;
    if (partBase + 0x200 > file.size) continue;
    const ncchHeader = await readFileRange(file, partBase, 0x200);
    if (!asciiEquals(ncchHeader, 0x100, 'NCCH')) continue;

    const isNoCrypto = (ncchHeader[0x18f] & 0x04) !== 0;
    if (!isNoCrypto && !keys) {
      throw new Error(
        'Encrypted .3ds ROM requires 3dskeys.txt to convert to .cia (already-decrypted .3ds files convert without keys).',
      );
    }

    const info = parsePartitionInfo(ncchHeader, partOff, partLen, sectorsize);
    const sizeBytes = Math.min(partLen * sectorsize, Math.max(0, file.size - partBase));
    selectedParts.push({ index: p, info, header: ncchHeader, isNoCrypto, sizeBytes });
    totalWorkBytes += sizeBytes;
  }

  if (selectedParts.length === 0) {
    throw new Error('No valid NCCH partitions found in .3ds ROM.');
  }

  const mainTitleIdLE = selectedParts[0].header.subarray(0x108, 0x110);
  const titleIdBE = new Uint8Array(8);
  for (let i = 0; i < 8; i++) titleIdBE[i] = mainTitleIdLE[7 - i];

  const contentParts: BlobPart[] = [];
  const chunkRecords: Array<{
    contentId: number;
    contentIndex: number;
    size: bigint;
    sha256: Uint8Array;
  }> = [];

  let saveDataSize = 0;
  let metaDependencies: Uint8Array | null = null;
  let metaCoreVersion = 2;
  let metaIcon: Uint8Array | null = null;

  let processedBytes = 0;
  const report = (msg: string) => {
    const frac = totalWorkBytes > 0 ? Math.min(1, processedBytes / totalWorkBytes) : 1;
    onProgress?.({ fraction: frac, message: msg });
  };

  const pool = new ThreeDsWorkerPool();
  try {
    for (const part of selectedParts) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      const { index: p, info, header, isNoCrypto, sizeBytes } = part;

      if (isNoCrypto) {
        // Partition is already decrypted: extract Meta from partition 0 & hash off-thread / HW SHA-256
        if (p === 0 && info.exhdrLen > 0) {
          const exhdr = await readFileRange(file, (info.partOffSectors + 1) * sectorsize, 0x800);
          if (exhdr.length >= 0x1c8) {
            metaDependencies = exhdr.slice(0x40, 0x40 + 0x180);
            saveDataSize = readUint32LE(exhdr, 0x1c0);
            const cv = exhdr.length >= 0x3fc ? readUint32LE(exhdr, 0x3f8) : 0;
            if (cv !== 0) metaCoreVersion = cv;
          }
        }
        if (p === 0 && info.exefsLen > 0) {
          const tablePos = (info.partOffSectors + info.exefsOff) * sectorsize;
          const table = await readFileRange(file, tablePos, sectorsize);
          for (let j = 0; j < 10; j++) {
            const eOff = j * 0x10;
            let isIcon = true;
            for (let k = 0; k < 8; k++) {
              if (table[eOff + k] !== ICON_FILENAME[k]) {
                isIcon = false;
                break;
              }
            }
            if (isIcon) {
              const iconOff = readUint32LE(table, eOff + 8);
              const iconLen = readUint32LE(table, eOff + 12);
              if (iconLen === 0x36c0) {
                metaIcon = await readFileRange(
                  file,
                  (info.partOffSectors + info.exefsOff + 1) * sectorsize + iconOff,
                  0x36c0,
                );
              }
              break;
            }
          }
        }

        const baseDone = processedBytes;
        report(`Partition ${p}: Hashing (${Math.ceil(sizeBytes / ONE_MB)} MB)...`);
        const sha256 = await pool.hashPartition(file, info.partBase, sizeBytes, (frac) => {
          processedBytes = baseDone + Math.round(frac * sizeBytes);
          report(`Partition ${p}: Hashing (${Math.round((frac * sizeBytes) / ONE_MB)} / ${Math.ceil(sizeBytes / ONE_MB)} MB)`);
        });
        processedBytes = baseDone + sizeBytes;
        contentParts.push(file.slice(info.partBase, info.partBase + sizeBytes));
        chunkRecords.push({
          contentId: p,
          contentIndex: p,
          size: BigInt(sizeBytes),
          sha256,
        });
      } else {
        // Encrypted partition: multi-core WebCrypto AES-CTR decrypt pipelined with Worker SHA-256
        const k = keys!;
        const cryptoMethod = info.ncchFlags[3];
        const fixedZeroKey = (info.ncchFlags[7] & 0x01) !== 0;
        let normalKey2C = deriveNormalKey(k, k.keyX0x2C, info.keyY);
        let normalKey = deriveNormalKey(k, keyXForCryptoMethod(k, cryptoMethod), info.keyY);
        if (fixedZeroKey) {
          normalKey = 0n;
          normalKey2C = 0n;
        }

        const decHeader = header.slice();
        decHeader[0x18b] = 0x00;
        decHeader[0x18f] = (decHeader[0x18f] & ((0x01 | 0x20) ^ 0xff)) | 0x04;

        const decPatches: Array<{ relStart: number; relEnd: number; data: Uint8Array }> = [
          { relStart: 0, relEnd: decHeader.length, data: decHeader },
        ];

        // 1. ExHeader
        if (info.exhdrLen > 0) {
          const relPos = sectorsize;
          const raw = await readFileRange(file, info.partBase + relPos, 0x800);
          const out = await new AesCtrStream(normalKey2C, info.plainIV).process(raw);
          decPatches.push({ relStart: relPos, relEnd: relPos + out.length, data: out });
          if (p === 0 && out.length >= 0x1c8) {
            metaDependencies = out.slice(0x40, 0x40 + 0x180);
            saveDataSize = readUint32LE(out, 0x1c0);
            const cv = out.length >= 0x3fc ? readUint32LE(out, 0x3f8) : 0;
            if (cv !== 0) metaCoreVersion = cv;
          }
          report(`Partition ${p}: Decrypting ExHeader`);
        }

        // 2. ExeFS
        if (info.exefsLen > 0) {
          const tableRelPos = info.exefsOff * sectorsize;
          const tableRaw = await readFileRange(file, info.partBase + tableRelPos, sectorsize);
          const plainTable = await new AesCtrStream(normalKey2C, info.exefsIV).process(tableRaw);
          decPatches.push({
            relStart: tableRelPos,
            relEnd: tableRelPos + plainTable.length,
            data: plainTable,
          });

          const bodyRelStart = (info.exefsOff + 1) * sectorsize;
          const bodyTotal = Math.max(0, (info.exefsLen - 1) * sectorsize);
          let codeRange: { relOff: number; len: number; ctrOffset: number } | null = null;
          let iconRange: { relOff: number; len: number } | null = null;

          for (let j = 0; j < 10; j++) {
            const eOff = j * 0x10;
            let matchCode = true;
            let matchIcon = true;
            for (let col = 0; col < 8; col++) {
              if (plainTable[eOff + col] !== CODE_FILENAME[col]) matchCode = false;
              if (plainTable[eOff + col] !== ICON_FILENAME[col]) matchIcon = false;
            }
            if (matchCode && (cryptoMethod === 0x01 || cryptoMethod === 0x0a || cryptoMethod === 0x0b)) {
              const cOff = readUint32LE(plainTable, eOff + 8);
              const cLen = readUint32LE(plainTable, eOff + 12);
              codeRange = { relOff: cOff, len: cLen, ctrOffset: Math.floor((cOff + sectorsize) / 0x10) };
            } else if (matchIcon && p === 0) {
              const iOff = readUint32LE(plainTable, eOff + 8);
              const iLen = readUint32LE(plainTable, eOff + 12);
              if (iLen === 0x36c0) iconRange = { relOff: iOff, len: iLen };
            }
          }

          const ctrOffset = Math.floor(sectorsize / 0x10);
          const bodyCipher = new AesCtrStream(normalKey2C, (info.exefsIV + BigInt(ctrOffset)) & MASK_128);
          const bodyBuf = await readFileRange(file, info.partBase + bodyRelStart, bodyTotal);
          const decBody = await bodyCipher.process(bodyBuf);
          bodyBuf.set(decBody);
          if (codeRange) {
            const codeSlice = bodyBuf.subarray(codeRange.relOff, codeRange.relOff + codeRange.len);
            const step1 = await new AesCtrStream(
              normalKey2C,
              (info.exefsIV + BigInt(codeRange.ctrOffset)) & MASK_128,
            ).process(codeSlice);
            const step2 = await new AesCtrStream(
              normalKey,
              (info.exefsIV + BigInt(codeRange.ctrOffset)) & MASK_128,
            ).process(step1);
            bodyBuf.set(step2, codeRange.relOff);
          }
          if (iconRange && iconRange.relOff + iconRange.len <= bodyBuf.length) {
            metaIcon = bodyBuf.slice(iconRange.relOff, iconRange.relOff + iconRange.len);
          }
          decPatches.push({
            relStart: bodyRelStart,
            relEnd: bodyRelStart + bodyBuf.length,
            data: bodyBuf,
          });
          report(`Partition ${p}: Decrypting ExeFS`);
        }

        const sha = await pool.createShaSession();

        // Emit pre-RomFS segments in order & feed SHA worker
        decPatches.sort((a, b) => a.relStart - b.relStart);
        const romfsRelStart = info.romfsOff !== 0 ? info.romfsOff * sectorsize : sizeBytes;
        let cursor = 0;
        for (const patch of decPatches) {
          if (patch.relStart >= romfsRelStart) break;
          if (patch.relStart > cursor) {
            const gap = await readFileRange(
              file,
              info.partBase + cursor,
              Math.min(patch.relStart, romfsRelStart) - cursor,
            );
            contentParts.push(file.slice(info.partBase + cursor, info.partBase + cursor + gap.length));
            processedBytes += gap.length;
            await sha.update(toArrayBufferSlice(gap));
          }
          const copyBuf = toArrayBufferSlice(patch.data);
          contentParts.push(new Blob([copyBuf]));
          processedBytes += patch.data.length;
          await sha.update(copyBuf);
          cursor = patch.relEnd;
        }
        if (cursor < romfsRelStart) {
          const gapLen = romfsRelStart - cursor;
          const gap = await readFileRange(file, info.partBase + cursor, gapLen);
          contentParts.push(file.slice(info.partBase + cursor, info.partBase + cursor + gap.length));
          processedBytes += gap.length;
          await sha.update(toArrayBufferSlice(gap));
          cursor = romfsRelStart;
        }

        // 3. RomFS (parallel multi-core WebCrypto AES-CTR + pipelined SHA-256)
        if (info.romfsOff !== 0 && cursor < sizeBytes) {
          const romfsTotal = Math.min(info.romfsLen * sectorsize, sizeBytes - cursor);
          const romfsKey = p > 0 ? deriveNormalKey(k, k.keyX0x2C, info.keyY) : normalKey;
          const romfsKeyBytes = bigIntTo16Bytes(romfsKey);
          const romfsStartAbs = info.partBase + cursor;
          const slabCount = Math.ceil(romfsTotal / WORKER_SLAB_BYTES);

          await pool.processSlabsOrdered(
            slabCount,
            signal,
            (s) => {
              const off = s * WORKER_SLAB_BYTES;
              const take = Math.min(WORKER_SLAB_BYTES, romfsTotal - off);
              const ctrVal = (info.romfsIV + BigInt(off >>> 4)) & MASK_128;
              return {
                payload: {
                  op: 'aesCtrSlab',
                  file,
                  offset: romfsStartAbs + off,
                  length: take,
                  keyBytes: romfsKeyBytes,
                  counterBytes: bigIntTo16Bytes(ctrVal),
                },
                fallback: async () => {
                  const raw = await readFileRange(file, romfsStartAbs + off, take);
                  const out = await new AesCtrStream(romfsKey, ctrVal).process(raw);
                  return toArrayBufferSlice(out);
                },
              };
            },
            async (s, buf) => {
              const len = buf.byteLength;
              const off = s * WORKER_SLAB_BYTES;
              contentParts.push(new Blob([buf]));
              await sha.update(buf);
              processedBytes += len;
              report(
                `Partition ${p}: RomFS (${Math.round((off + len) / ONE_MB)} / ${Math.ceil(romfsTotal / ONE_MB)} MB)`,
              );
            },
          );
          cursor += romfsTotal;
        }

        if (cursor < sizeBytes) {
          const tailLen = sizeBytes - cursor;
          const tail = await readFileRange(file, info.partBase + cursor, tailLen);
          contentParts.push(file.slice(info.partBase + cursor, info.partBase + cursor + tail.length));
          processedBytes += tail.length;
          await sha.update(toArrayBufferSlice(tail));
        }

        chunkRecords.push({
          contentId: p,
          contentIndex: p,
          size: BigInt(sizeBytes),
          sha256: await sha.digest(),
        });
      }
    }
  } finally {
    pool.terminate();
  }

  onProgress?.({ fraction: 1, message: 'Assembling .CIA container...' });

  const contentCount = chunkRecords.length;
  const totalContentSize = chunkRecords.reduce((acc, r) => acc + r.size, 0n);

  // Build TMD
  const tmdSize = 0xb04 + contentCount * 0x30;
  const tmd = new Uint8Array(tmdSize);
  writeUint32BE(tmd, 0x000, 0x00010004); // RSA-2048 SHA-256
  writeAscii(tmd, 0x140, 'Root-CA00000003-CP0000000b');
  tmd[0x180] = 0x01; // Version
  tmd.set(titleIdBE, 0x18c);
  writeUint32BE(tmd, 0x194, 0x00000040); // TitleType: CTR
  writeUint32LE(tmd, 0x19a, saveDataSize);
  writeUint16BE(tmd, 0x1dc, 0); // TitleVersion
  writeUint16BE(tmd, 0x1de, contentCount);

  // Fill Content Chunk Records at 0xB04
  for (let i = 0; i < contentCount; i++) {
    const rec = chunkRecords[i];
    const base = 0xb04 + i * 0x30;
    writeUint32BE(tmd, base, rec.contentId);
    writeUint16BE(tmd, base + 4, rec.contentIndex);
    writeUint16BE(tmd, base + 6, 0x0000); // Unencrypted NCCH content
    writeUint64BE(tmd, base + 8, rec.size);
    tmd.set(rec.sha256, base + 0x10);
  }

  // Content Info Record 0 at 0x204 + hash into 0x1E4
  const chunkRecordsHash = sha256Sync(tmd.subarray(0xb04));
  writeUint16BE(tmd, 0x204, 0);
  writeUint16BE(tmd, 0x206, contentCount);
  tmd.set(chunkRecordsHash, 0x208);
  const infoRecordsHash = sha256Sync(tmd.subarray(0x204, 0xb04));
  tmd.set(infoRecordsHash, 0x1e4);

  const certChain = buildCiaCertChain();
  const ticket = buildCiaTicket(titleIdBE, contentCount);

  // Build Meta (0x3AC0) if ExHeader or Icon is available
  let meta: Uint8Array | null = null;
  if (metaDependencies || metaIcon) {
    meta = new Uint8Array(0x3ac0);
    if (metaDependencies) meta.set(metaDependencies, 0x000);
    writeUint32LE(meta, 0x300, metaCoreVersion);
    if (metaIcon) meta.set(metaIcon, 0x400);
  }

  // Build CIA Header (0x2020)
  const header = new Uint8Array(0x2020);
  writeUint32LE(header, 0x00, 0x2020);
  writeUint16LE(header, 0x04, 0x0000);
  writeUint16LE(header, 0x06, 0x0000);
  writeUint32LE(header, 0x08, certChain.length);
  writeUint32LE(header, 0x0c, ticket.length);
  writeUint32LE(header, 0x10, tmd.length);
  writeUint32LE(header, 0x14, meta ? meta.length : 0);
  writeUint64LE(header, 0x18, totalContentSize);
  for (const rec of chunkRecords) {
    const idx = rec.contentIndex;
    header[0x20 + (idx >> 3)] |= 0x80 >> (idx & 7);
  }

  const ciaParts: BlobPart[] = [];
  const pushAligned = (bytes: Uint8Array) => {
    ciaParts.push(toArrayBufferSlice(bytes));
    const pad = alignUp64(bytes.length) - bytes.length;
    if (pad > 0) ciaParts.push(toArrayBufferSlice(new Uint8Array(pad)));
  };

  pushAligned(header);
  pushAligned(certChain);
  pushAligned(ticket);
  pushAligned(tmd);
  for (const part of contentParts) {
    ciaParts.push(part);
  }
  const modContent = Number(totalContentSize % 64n);
  if (modContent !== 0) {
    ciaParts.push(toArrayBufferSlice(new Uint8Array(64 - modContent)));
  }
  if (meta) {
    ciaParts.push(toArrayBufferSlice(meta));
  }

  const outputBlob = new Blob(ciaParts, { type: 'application/octet-stream' });
  const dot = file.name.lastIndexOf('.');
  const stem = dot === -1 ? file.name : file.name.slice(0, dot);

  return {
    alreadyDecrypted: false,
    outputBlob,
    outputName: `${stem}.cia`,
  };
}

// ---------------------------------------------------------------------------
// .CIA -> .3DS (NCSD) Conversion
// ---------------------------------------------------------------------------

export async function convertCiaTo3ds(
  file: File,
  keys: ThreeDsKeys | null,
  options: { trim?: boolean; onProgress?: (p: ThreeDsProgress) => void; signal?: AbortSignal } = {},
): Promise<ThreeDsResult> {
  const { onProgress, signal } = options;
  if (file.size < 0x2020) {
    throw new Error('Not a valid .cia file (file too small).');
  }

  const headCheck = await readFileRange(file, 0, 0x200);
  if (asciiEquals(headCheck, 0x100, 'NCSD')) {
    throw new Error('This file is already a .3ds (NCSD) ROM.');
  }

  const headerSize = readUint32LE(headCheck, 0x00);
  if (headerSize < 0x20 || headerSize > 0x4000) {
    throw new Error('Not a valid .cia file (invalid header size).');
  }
  const certSize = readUint32LE(headCheck, 0x08);
  const ticketSize = readUint32LE(headCheck, 0x0c);
  const tmdSize = readUint32LE(headCheck, 0x10);

  const certOff = alignUp64(headerSize);
  const ticketOff = alignUp64(certOff + certSize);
  const tmdOff = alignUp64(ticketOff + ticketSize);
  const contentOff = alignUp64(tmdOff + tmdSize);

  const ticket = await readFileRange(file, ticketOff, ticketSize);
  const tmd = await readFileRange(file, tmdOff, tmdSize);
  const tmdBody = tmd.length >= 4 ? getSigBlockSize(readUint32BE(tmd, 0)) : 0x140;
  const chunkRecordsStart = tmdBody + 0x9c4;
  if (tmd.length < chunkRecordsStart) {
    throw new Error('Not a valid .cia file (truncated TMD).');
  }

  const titleIdBE = tmd.subarray(tmdBody + 0x4c, tmdBody + 0x54);
  if (titleIdBE[0] === 0x00 && titleIdBE[1] === 0x04 && titleIdBE[2] === 0x80) {
    throw new Error('DSiWare/TWL .cia titles use NDS SRL binaries rather than 3DS NCCH partitions and cannot be converted to .3ds.');
  }

  const contentCount = readUint16BE(tmd, tmdBody + 0x9e);
  if (contentCount === 0 || chunkRecordsStart + contentCount * 0x30 > tmd.length) {
    throw new Error('Not a valid .cia file (invalid TMD content records).');
  }

  interface CiaChunk {
    contentId: number;
    contentIndex: number;
    contentType: number;
    size: number;
    offset: number;
    slot: number;
  }

  const chunks: CiaChunk[] = [];
  let cursor = contentOff;
  const usedSlots = new Set<number>();

  for (let i = 0; i < contentCount; i++) {
    const base = chunkRecordsStart + i * 0x30;
    const contentId = readUint32BE(tmd, base);
    const contentIndex = readUint16BE(tmd, base + 4);
    const contentType = readUint16BE(tmd, base + 6);
    const size = Number(readUint64BE(tmd, base + 8));

    let slot = contentIndex < 8 && !usedSlots.has(contentIndex) ? contentIndex : -1;
    if (slot === -1) {
      for (let s = 0; s < 8; s++) {
        if (!usedSlots.has(s)) {
          slot = s;
          break;
        }
      }
    }
    if (slot !== -1 && size > 0 && cursor + size <= file.size) {
      usedSlots.add(slot);
      chunks.push({ contentId, contentIndex, contentType, size, offset: cursor, slot });
    }
    cursor += alignUp64(size);
  }

  if (chunks.length === 0) {
    throw new Error('No NCCH content partitions found inside this .cia file.');
  }

  const tikBody = ticket.length >= 4 ? getSigBlockSize(readUint32BE(ticket, 0)) : 0x140;
  const commonKeyIdx = ticket.length > tikBody + 0xb1 ? ticket[tikBody + 0xb1] : 0;
  const encTitleKey = ticket.subarray(tikBody + 0x7f, tikBody + 0x8f);
  const ticketTitleId = ticket.subarray(tikBody + 0x9c, tikBody + 0xa4);

  // Resolve valid TitleKey for encrypted chunks (testing both NormalKey & slot0x3D KeyX+KeyY)
  const hasCbcFlagged = chunks.some((c) => (c.contentType & 0x01) !== 0);
  let decryptedTitleKey: Uint8Array | null = null;
  let forceUnencrypted = false;

  if (hasCbcFlagged) {
    const probeChunk = chunks[0];
    const probeRaw512 = await readFileRange(file, probeChunk.offset, Math.min(0x200, probeChunk.size));
    if (asciiEquals(probeRaw512, 0x100, 'NCCH')) {
      // Some tools build decrypted CIAs while leaving TMD ContentType bit 0x01 set
      forceUnencrypted = true;
    } else {
      const candidateCommonNormalKeys: bigint[] = [];
      const explicitN = keys?.commonNormalKeys?.[commonKeyIdx];
      if (explicitN !== undefined) candidateCommonNormalKeys.push(explicitN);

      const rawCommon = keys?.commonKeys?.[commonKeyIdx];
      if (keys?.keyX0x3D !== undefined && rawCommon !== undefined) {
        candidateCommonNormalKeys.push(deriveNormalKey(keys, keys.keyX0x3D, rawCommon));
      }
      if (rawCommon !== undefined) {
        candidateCommonNormalKeys.push(rawCommon);
      }

      if (candidateCommonNormalKeys.length === 0) {
        throw new Error(
          `This .cia content is encrypted (Common Key ${commonKeyIdx}). Load an aes_keys.txt / 3dskeys.txt file with commonKey${commonKeyIdx} (and slot0x3DKeyX) or common${commonKeyIdx}N, or use a decrypted .cia.`,
        );
      }

      const titleIv = new Uint8Array(16);
      titleIv.set(ticketTitleId.length === 8 ? ticketTitleId : titleIdBE, 0);
      const chunkIv = new Uint8Array(16);
      writeUint16BE(chunkIv, 0, probeChunk.contentIndex);

      for (const candCommon of candidateCommonNormalKeys) {
        const tk = new AesCbcDecryptStream(bigIntTo16Bytes(candCommon), titleIv).process(encTitleKey);
        const test512 = new AesCbcDecryptStream(tk, chunkIv).process(probeRaw512);
        if (asciiEquals(test512, 0x100, 'NCCH')) {
          decryptedTitleKey = tk;
          break;
        }
      }

      if (!decryptedTitleKey) {
        if (rawCommon !== undefined && keys?.keyX0x3D === undefined && explicitN === undefined) {
          throw new Error(
            `This .cia is encrypted (Common Key ${commonKeyIdx}), and your keys file contains commonKey${commonKeyIdx} (KeyY) without slot0x3DKeyX or common${commonKeyIdx}N. Add slot0x3DKeyX=... (or common${commonKeyIdx}N=...) to your keys file, or use a decrypted .cia.`,
          );
        }
        throw new Error(
          `Failed to decrypt Content ${probeChunk.contentIndex} in .cia (Common Key ${commonKeyIdx} did not yield a valid NCCH partition).`,
        );
      }
    }
  }

  const sectorSize = 0x200;
  const ncsdPrefixSize = 0x4000;
  let currentSector = ncsdPrefixSize / sectorSize; // 0x20

  const ncsdPrefix = new Uint8Array(ncsdPrefixSize);
  ncsdPrefix.fill(0xff, 0x300, ncsdPrefixSize);
  writeAscii(ncsdPrefix, 0x100, 'NCSD');
  ncsdPrefix[0x18c] = 0x01; // Media card type
  ncsdPrefix[0x18d] = 0x01; // Card device
  writeUint32LE(ncsdPrefix, 0x200, 0xffffffff); // Card1 writable address

  const outputParts: BlobPart[] = [toArrayBufferSlice(ncsdPrefix)];
  const totalBytes = chunks.reduce((s, c) => s + c.size, 0);
  let processedBytes = 0;

  let mainNcchHeader: Uint8Array | null = null;
  const pool = new ThreeDsWorkerPool();

  try {
    for (const chunk of chunks) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      const isEncryptedCia = !forceUnencrypted && (chunk.contentType & 0x01) !== 0;

      let first512: Uint8Array;
      if (isEncryptedCia && decryptedTitleKey) {
        const iv = new Uint8Array(16);
        writeUint16BE(iv, 0, chunk.contentIndex);
        const raw512 = await readFileRange(file, chunk.offset, Math.min(0x200, chunk.size));
        first512 = new AesCbcDecryptStream(decryptedTitleKey, iv).process(raw512);
      } else {
        first512 = await readFileRange(file, chunk.offset, Math.min(0x200, chunk.size));
      }

      if (!asciiEquals(first512, 0x100, 'NCCH')) {
        throw new Error(
          `Content ${chunk.contentIndex} in .cia is not a standard NCCH partition.`,
        );
      }

      if (!mainNcchHeader || chunk.slot === 0) {
        mainNcchHeader = first512.slice();
      }

      const paddedSize = Math.ceil(chunk.size / sectorSize) * sectorSize;
      const lenSectors = paddedSize / sectorSize;

      writeUint32LE(ncsdPrefix, 0x120 + chunk.slot * 8, currentSector);
      writeUint32LE(ncsdPrefix, 0x120 + chunk.slot * 8 + 4, lenSectors);
      ncsdPrefix.set(first512.subarray(0x108, 0x110), 0x190 + chunk.slot * 8);

      if (chunk.slot === 0) {
        ncsdPrefix.set(first512.subarray(0x108, 0x110), 0x108);
      }

      if (!isEncryptedCia) {
        outputParts.push(file.slice(chunk.offset, chunk.offset + chunk.size));
        processedBytes += chunk.size;
        onProgress?.({
          fraction: totalBytes > 0 ? Math.min(1, processedBytes / totalBytes) : 1,
          message: `Copying partition ${chunk.slot} (${Math.round(chunk.size / ONE_MB)} MB)`,
        });
      } else {
        // Parallel multi-core hardware WebCrypto AES-CBC decryption
        const initialIv = new Uint8Array(16);
        writeUint16BE(initialIv, 0, chunk.contentIndex);
        const slabCount = Math.ceil(chunk.size / WORKER_SLAB_BYTES);

        // Pre-read 16-byte boundary IVs for slabs > 0 (just 16 bytes per 8 MiB!)
        const slabIvs: Uint8Array[] = [initialIv];
        for (let s = 1; s < slabCount; s++) {
          const prevEnd = chunk.offset + s * WORKER_SLAB_BYTES;
          slabIvs.push(await readFileRange(file, prevEnd - 16, 16));
        }

        const keyBytes = decryptedTitleKey!;
        await pool.processSlabsOrdered(
          slabCount,
          signal,
          (s) => {
            const off = s * WORKER_SLAB_BYTES;
            const take = Math.min(WORKER_SLAB_BYTES, chunk.size - off);
            const ivBytes = slabIvs[s];
            return {
              payload: {
                op: 'aesCbcSlab',
                file,
                offset: chunk.offset + off,
                length: take,
                keyBytes,
                ivBytes,
              },
              fallback: async () => {
                const raw = await readFileRange(file, chunk.offset + off, take);
                const dec = new AesCbcDecryptStream(keyBytes, ivBytes).process(raw);
                return toArrayBufferSlice(dec);
              },
            };
          },
          (s, buf) => {
            const off = s * WORKER_SLAB_BYTES;
            const len = buf.byteLength;
            outputParts.push(new Blob([buf]));
            processedBytes += len;
            onProgress?.({
              fraction: totalBytes > 0 ? Math.min(1, processedBytes / totalBytes) : 1,
              message: `Decrypting CIA partition ${chunk.slot}: ${Math.round((off + len) / ONE_MB)} / ${Math.ceil(chunk.size / ONE_MB)} MB`,
            });
          },
        );
      }

      const pad = paddedSize - chunk.size;
      if (pad > 0) {
        outputParts.push(toArrayBufferSlice(new Uint8Array(pad)));
      }
      currentSector += lenSectors;
    }
  } finally {
    pool.terminate();
  }

  writeUint32LE(ncsdPrefix, 0x104, currentSector);
  if (mainNcchHeader) {
    ncsdPrefix.set(mainNcchHeader, 0x1000);
    if (readUint64LE(ncsdPrefix, 0x108) === 0n) {
      ncsdPrefix.set(mainNcchHeader.subarray(0x108, 0x110), 0x108);
    }
  }
  outputParts[0] = toArrayBufferSlice(ncsdPrefix);

  onProgress?.({ fraction: 1, message: 'Assembling .3DS image...' });
  const outputBlob = new Blob(outputParts, { type: 'application/octet-stream' });
  const dot = file.name.lastIndexOf('.');
  const stem = dot === -1 ? file.name : file.name.slice(0, dot);

  return {
    alreadyDecrypted: false,
    outputBlob,
    outputName: `${stem}.3ds`,
  };
}
