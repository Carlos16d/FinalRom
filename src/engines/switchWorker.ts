// Multi-core Web Worker for Nintendo Switch ExeFS+RomFS <-> NSP acceleration
// - Slicing-by-8 CRC32
// - Contiguous 8 MiB slab hardware WebCrypto AES-CTR decryption + ZIP LFH packing
// - Large/multi-segment streaming decryption
// - Parallel batched hardware WebCrypto SHA-256 for IVFC RomFS tree generation

import { Crc32 } from './hasher';

export interface SlabEntrySpec {
  entryIndex: number;
  nameBytes: Uint8Array;
  relInSlab: number; // byte offset inside the decrypted [alignedStart .. slabEnd] buffer
  size: number;
  zip64: boolean;
}

export interface SlabDecryptJob {
  kind: 'slab';
  jobId: number;
  slotIdx: number;
  file: File;
  ncaFileStart: number;
  rawKey16: Uint8Array | null; // null => unencrypted NCA section
  upperNonce8: Uint8Array;
  generation?: number;
  alignedRelInNca: number; // 16-byte aligned NCA-relative start offset
  readLength: number; // total bytes to read & decrypt
  outByteSize: number; // sum of LFH + entry payload sizes
  entries: SlabEntrySpec[];
}

export interface SegmentSliceSpec {
  file: File;
  ncaFileStart: number;
  rawKey16: Uint8Array | null;
  upperNonce8: Uint8Array;
  generation?: number;
  relInNca: number;
  length: number;
}

export interface FileStreamDecryptJob {
  kind: 'fileStream';
  jobId: number;
  slotIdx: number;
  entryIndex: number;
  nameBytes: Uint8Array;
  totalSize: number;
  zip64: boolean;
  segments: SegmentSliceSpec[];
}

export interface Sha256BatchJob {
  kind: 'sha256Batch';
  jobId: number;
  blockOffset: number;
  blockSize: number;
  buffer: ArrayBuffer;
  totalBytes: number;
  padLastBlock?: boolean;
}

export type SwitchWorkerJob = SlabDecryptJob | FileStreamDecryptJob | Sha256BatchJob;

export type SwitchWorkerResponse =
  | {
      kind: 'slabResult';
      jobId: number;
      slotIdx: number;
      packedBuffer: ArrayBuffer;
      crcEntries: Array<{ entryIndex: number; crc32: number }>;
      bytesDone: number;
    }
  | {
      kind: 'fileStreamResult';
      jobId: number;
      slotIdx: number;
      entryIndex: number;
      crc32: number;
      buffers: ArrayBuffer[];
      bytesDone: number;
    }
  | {
      kind: 'sha256Result';
      jobId: number;
      blockOffset: number;
      hashesBuffer: ArrayBuffer;
    }
  | {
      kind: 'error';
      jobId: number;
      message: string;
    };

const keyCache = new Map<string, Promise<CryptoKey>>();

function getCachedCtrKey(rawKey16: Uint8Array): Promise<CryptoKey> {
  let hex = '';
  for (let i = 0; i < 16; i++) hex += rawKey16[i].toString(16).padStart(2, '0');
  let p = keyCache.get(hex);
  if (!p) {
    const copy = new Uint8Array(16);
    copy.set(rawKey16.subarray(0, 16));
    p = crypto.subtle.importKey('raw', copy.buffer, { name: 'AES-CTR' }, false, ['decrypt']);
    keyCache.set(hex, p);
  }
  return p;
}

function makeCtrIv(
  upperNonce8: Uint8Array,
  ncaAbsOffset: number,
  generationOverride?: number,
): Uint8Array<ArrayBuffer> {
  const ivBuf = new ArrayBuffer(16);
  const iv = new Uint8Array(ivBuf);
  if (generationOverride !== undefined) {
    iv[0] = upperNonce8[7];
    iv[1] = upperNonce8[6];
    iv[2] = upperNonce8[5];
    iv[3] = upperNonce8[4];
    new DataView(ivBuf).setUint32(4, generationOverride, false);
  } else {
    for (let i = 0; i < 8; i++) iv[i] = upperNonce8[7 - i];
  }
  const blockIdx = BigInt(Math.floor(ncaAbsOffset / 16));
  new DataView(ivBuf).setBigUint64(8, blockIdx, false);
  return iv;
}

async function readAndDecrypt(
  file: File,
  ncaFileStart: number,
  rawKey16: Uint8Array | null,
  upperNonce8: Uint8Array,
  relInNca: number,
  length: number,
  generation?: number,
): Promise<Uint8Array<ArrayBuffer>> {
  if (length <= 0) return new Uint8Array(0);
  if (!rawKey16) {
    const abs = ncaFileStart + relInNca;
    const buf = await file.slice(abs, abs + length).arrayBuffer();
    return new Uint8Array(buf);
  }
  const padFront = relInNca % 16;
  const alignedRel = relInNca - padFront;
  const abs = ncaFileStart + alignedRel;
  const totalRead = padFront + length;
  const [sliceBuf, ctrKey] = await Promise.all([
    file.slice(abs, abs + totalRead).arrayBuffer(),
    getCachedCtrKey(rawKey16),
  ]);
  const iv = makeCtrIv(upperNonce8, alignedRel, generation);
  const decBuf = await crypto.subtle.decrypt(
    { name: 'AES-CTR', counter: iv, length: 128 },
    ctrKey,
    sliceBuf,
  );
  if (padFront === 0 && decBuf.byteLength === length) {
    return new Uint8Array(decBuf);
  }
  return new Uint8Array(decBuf, padFront, length);
}

function writeLfhInto(
  dst: Uint8Array,
  pos: number,
  nameBytes: Uint8Array,
  size: number,
  crcVal: number,
  zip64: boolean,
): number {
  const MAX_U32 = 0xffffffff;
  const extraLen = zip64 ? 20 : 0;
  const dv = new DataView(dst.buffer, dst.byteOffset + pos, 30 + nameBytes.length + extraLen);
  dv.setUint32(0, 0x04034b50, true);
  dv.setUint16(4, zip64 ? 45 : 20, true);
  dv.setUint16(6, 0x0800, true);
  dv.setUint16(8, 0, true); // STORE
  dv.setUint32(14, crcVal >>> 0, true);
  dv.setUint32(18, zip64 ? MAX_U32 : size, true);
  dv.setUint32(22, zip64 ? MAX_U32 : size, true);
  dv.setUint16(26, nameBytes.length, true);
  dv.setUint16(28, extraLen, true);
  dst.set(nameBytes, pos + 30);
  if (zip64) {
    const ex = 30 + nameBytes.length;
    dv.setUint16(ex, 0x0001, true);
    dv.setUint16(ex + 2, 16, true);
    dv.setBigUint64(ex + 4, BigInt(size), true);
    dv.setBigUint64(ex + 12, BigInt(size), true);
  }
  return pos + 30 + nameBytes.length + extraLen;
}

async function handleSlabJob(job: SlabDecryptJob): Promise<void> {
  const decSlab = await readAndDecrypt(
    job.file,
    job.ncaFileStart,
    job.rawKey16,
    job.upperNonce8,
    job.alignedRelInNca,
    job.readLength,
    job.generation,
  );

  const outBuf = new ArrayBuffer(job.outByteSize);
  const out = new Uint8Array(outBuf);
  const crcEntries: Array<{ entryIndex: number; crc32: number }> = new Array(job.entries.length);
  let cursor = 0;
  let bytesDone = 0;

  for (let i = 0; i < job.entries.length; i++) {
    const e = job.entries[i];
    const start = e.relInSlab;
    const end = start + e.size;
    const crc = new Crc32();
    if (e.size > 0) crc.update(decSlab, start, end);
    const crcVal = crc.value;
    crcEntries[i] = { entryIndex: e.entryIndex, crc32: crcVal };
    cursor = writeLfhInto(out, cursor, e.nameBytes, e.size, crcVal, e.zip64);
    if (e.size > 0) {
      out.set(decSlab.subarray(start, end), cursor);
      cursor += e.size;
      bytesDone += e.size;
    }
  }

  const msg: SwitchWorkerResponse = {
    kind: 'slabResult',
    jobId: job.jobId,
    slotIdx: job.slotIdx,
    packedBuffer: outBuf,
    crcEntries,
    bytesDone,
  };
  self.postMessage(msg, { transfer: [outBuf] });
}

async function handleFileStreamJob(job: FileStreamDecryptJob): Promise<void> {
  const CHUNK_SIZE = 8 * 1024 * 1024;
  const crc = new Crc32();
  const payloadBuffers: ArrayBuffer[] = [];

  for (const seg of job.segments) {
    let pos = 0;
    while (pos < seg.length) {
      const take = Math.min(CHUNK_SIZE, seg.length - pos);
      const dec = await readAndDecrypt(
        seg.file,
        seg.ncaFileStart,
        seg.rawKey16,
        seg.upperNonce8,
        seg.relInNca + pos,
        take,
        seg.generation,
      );
      crc.update(dec);
      if (dec.byteOffset === 0 && dec.byteLength === dec.buffer.byteLength) {
        payloadBuffers.push(dec.buffer);
      } else {
        payloadBuffers.push(dec.slice().buffer);
      }
      pos += take;
    }
  }

  const lfhSize = 30 + job.nameBytes.length + (job.zip64 ? 20 : 0);
  const lfhBuf = new ArrayBuffer(lfhSize);
  writeLfhInto(new Uint8Array(lfhBuf), 0, job.nameBytes, job.totalSize, crc.value, job.zip64);

  const buffers = [lfhBuf, ...payloadBuffers];
  const msg: SwitchWorkerResponse = {
    kind: 'fileStreamResult',
    jobId: job.jobId,
    slotIdx: job.slotIdx,
    entryIndex: job.entryIndex,
    crc32: crc.value,
    buffers,
    bytesDone: job.totalSize,
  };
  self.postMessage(msg, { transfer: buffers });
}

async function handleSha256Batch(job: Sha256BatchJob): Promise<void> {
  const { blockSize, totalBytes, buffer } = job;
  const blockCount = Math.ceil(totalBytes / blockSize);
  const src = new Uint8Array(buffer);
  const digestPromises: Array<Promise<ArrayBuffer>> = new Array(blockCount);

  for (let b = 0; b < blockCount; b++) {
    const start = b * blockSize;
    const end = Math.min(totalBytes, start + blockSize);
    if (end - start === blockSize || job.padLastBlock === false) {
      digestPromises[b] = crypto.subtle.digest('SHA-256', src.subarray(start, end));
    } else {
      const padded = new Uint8Array(blockSize);
      padded.set(src.subarray(start, end));
      digestPromises[b] = crypto.subtle.digest('SHA-256', padded);
    }
  }

  const digests = await Promise.all(digestPromises);
  const outBuf = new ArrayBuffer(blockCount * 32);
  const out = new Uint8Array(outBuf);
  for (let b = 0; b < blockCount; b++) {
    out.set(new Uint8Array(digests[b]), b * 32);
  }

  const msg: SwitchWorkerResponse = {
    kind: 'sha256Result',
    jobId: job.jobId,
    blockOffset: job.blockOffset,
    hashesBuffer: outBuf,
  };
  self.postMessage(msg, { transfer: [outBuf] });
}

self.onmessage = async (ev: MessageEvent<SwitchWorkerJob>) => {
  const job = ev.data;
  try {
    if (job.kind === 'slab') {
      await handleSlabJob(job);
    } else if (job.kind === 'fileStream') {
      await handleFileStreamJob(job);
    } else if (job.kind === 'sha256Batch') {
      await handleSha256Batch(job);
    }
  } catch (err) {
    const msg: SwitchWorkerResponse = {
      kind: 'error',
      jobId: job.jobId,
      message: err instanceof Error ? err.message : String(err),
    };
    self.postMessage(msg);
  }
};
