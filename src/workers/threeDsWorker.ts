// Multi-core Web Worker for 3DS (.3ds <-> .cia, decrypt/encrypt)
// Accelerates AES-CTR, raw AES-CBC (via WebCrypto AES-CTR padding oracle), and pipelined SHA-256.

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

class FastSha256 {
  private h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private totalBytes = 0;
  private w = new Int32Array(64);

  private processBlocks(data: Uint8Array, start: number, end: number): void {
    const w = this.w;
    const h = this.h;
    const K = SHA256_K;
    for (let off = start; off + 64 <= end; off += 64) {
      for (let i = 0; i < 16; i++) {
        const j = off + (i << 2);
        w[i] = (data[j] << 24) | (data[j + 1] << 16) | (data[j + 2] << 8) | data[j + 3];
      }
      for (let i = 16; i < 64; i++) {
        const v15 = w[i - 15];
        const v2 = w[i - 2];
        const s0 = ((v15 >>> 7) | (v15 << 25)) ^ ((v15 >>> 18) | (v15 << 14)) ^ (v15 >>> 3);
        const s1 = ((v2 >>> 17) | (v2 << 15)) ^ ((v2 >>> 19) | (v2 << 13)) ^ (v2 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }

      let a = h[0] | 0;
      let b = h[1] | 0;
      let c = h[2] | 0;
      let d = h[3] | 0;
      let e = h[4] | 0;
      let f = h[5] | 0;
      let g = h[6] | 0;
      let hh = h[7] | 0;

      for (let i = 0; i < 64; i += 8) {
        let t1: number;
        let t2: number;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i + 1] + w[i + 1]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i + 2] + w[i + 2]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i + 3] + w[i + 3]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i + 4] + w[i + 4]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i + 5] + w[i + 5]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i + 6] + w[i + 6]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;

        t1 = (hh + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i + 7] + w[i + 7]) | 0;
        t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }

      h[0] = (h[0] + a) | 0;
      h[1] = (h[1] + b) | 0;
      h[2] = (h[2] + c) | 0;
      h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0;
      h[5] = (h[5] + f) | 0;
      h[6] = (h[6] + g) | 0;
      h[7] = (h[7] + hh) | 0;
    }
  }

  update(data: Uint8Array): void {
    let i = 0;
    this.totalBytes += data.length;
    if (this.bufLen > 0) {
      const need = 64 - this.bufLen;
      if (data.length < need) {
        this.buf.set(data, this.bufLen);
        this.bufLen += data.length;
        return;
      }
      this.buf.set(data.subarray(0, need), this.bufLen);
      this.processBlocks(this.buf, 0, 64);
      this.bufLen = 0;
      i = need;
    }
    const alignedEnd = i + (((data.length - i) >>> 6) << 6);
    if (alignedEnd > i) {
      this.processBlocks(data, i, alignedEnd);
      i = alignedEnd;
    }
    if (i < data.length) {
      this.buf.set(data.subarray(i), 0);
      this.bufLen = data.length - i;
    }
  }

  digest(): Uint8Array {
    const rem = this.bufLen;
    const zeroPad = rem < 56 ? 56 - rem : 120 - rem;
    const tail = new Uint8Array(zeroPad + 8);
    tail[0] = 0x80;
    const bitLen = BigInt(this.totalBytes) * 8n;
    const dv = new DataView(tail.buffer);
    dv.setBigUint64(zeroPad, bitLen, false);
    this.update(tail);

    const out = new Uint8Array(32);
    const outDv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) {
      outDv.setUint32(i * 4, this.h[i] >>> 0, false);
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Key Cache & Hardware WebCrypto AES-CTR / AES-CBC
// ---------------------------------------------------------------------------

const keyCache = new Map<string, Promise<{ ctr: CryptoKey; cbc: CryptoKey }>>();

function getKeyPair(keyBytes: Uint8Array): Promise<{ ctr: CryptoKey; cbc: CryptoKey }> {
  let hex = '';
  for (let i = 0; i < 16; i++) hex += keyBytes[i].toString(16).padStart(2, '0');
  let p = keyCache.get(hex);
  if (!p) {
    const raw = keyBytes.slice().buffer as ArrayBuffer;
    p = Promise.all([
      crypto.subtle.importKey('raw', raw, { name: 'AES-CTR' }, false, ['encrypt']),
      crypto.subtle.importKey('raw', raw, { name: 'AES-CBC' }, false, ['decrypt']),
    ]).then(([ctr, cbc]) => ({ ctr, cbc }));
    keyCache.set(hex, p);
  }
  return p;
}

const ZERO_BLOCK = new Uint8Array(16);

async function aesCbcDecryptRawHw(
  keyBytes: Uint8Array,
  iv: Uint8Array,
  ct: Uint8Array,
): Promise<ArrayBuffer> {
  const usable = ct.length - (ct.length % 16);
  if (usable === 0) {
    return ct.slice().buffer as ArrayBuffer;
  }
  const { ctr, cbc } = await getKeyPair(keyBytes);
  const lastBlock = ct.subarray(usable - 16, usable);
  const x = new Uint8Array(16);
  for (let i = 0; i < 16; i++) x[i] = lastBlock[i] ^ 0x10;
  const padBlock = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: 'AES-CTR', counter: x.buffer as ArrayBuffer, length: 128 },
      ctr,
      ZERO_BLOCK.buffer as ArrayBuffer,
    ),
  );
  const padded = new Uint8Array(usable + 16);
  padded.set(ct.subarray(0, usable), 0);
  padded.set(padBlock, usable);
  const dec = await crypto.subtle.decrypt(
    { name: 'AES-CBC', iv: iv.slice(0, 16).buffer as ArrayBuffer },
    cbc,
    padded.buffer as ArrayBuffer,
  );
  if (usable === ct.length) {
    return dec;
  }
  const full = new Uint8Array(ct.length);
  full.set(new Uint8Array(dec), 0);
  full.set(ct.subarray(usable), usable);
  return full.buffer as ArrayBuffer;
}

// ---------------------------------------------------------------------------
// Worker Message Protocol
// ---------------------------------------------------------------------------

type WorkerRequest =
  | {
      id: number;
      op: 'aesCtrSlab';
      file: File;
      offset: number;
      length: number;
      keyBytes: Uint8Array;
      counterBytes: Uint8Array;
    }
  | {
      id: number;
      op: 'aesCbcSlab';
      file: File;
      offset: number;
      length: number;
      keyBytes: Uint8Array;
      ivBytes: Uint8Array;
    }
  | {
      id: number;
      op: 'hashPartition';
      file: File;
      offset: number;
      length: number;
    }
  | { id: number; op: 'shaInit'; sessionId: number }
  | { id: number; op: 'shaUpdate'; sessionId: number; chunk: ArrayBuffer }
  | { id: number; op: 'shaDigest'; sessionId: number };

const shaSessions = new Map<number, FastSha256>();

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.op === 'aesCtrSlab') {
      const rawBuf = await msg.file.slice(msg.offset, msg.offset + msg.length).arrayBuffer();
      const { ctr } = await getKeyPair(msg.keyBytes);
      const outBuf = await crypto.subtle.encrypt(
        {
          name: 'AES-CTR',
          counter: msg.counterBytes.slice(0, 16).buffer as ArrayBuffer,
          length: 128,
        },
        ctr,
        rawBuf,
      );
      (self as unknown as Worker).postMessage({ id: msg.id, ok: true, buffer: outBuf }, [outBuf]);
      return;
    }

    if (msg.op === 'aesCbcSlab') {
      const rawBuf = await msg.file.slice(msg.offset, msg.offset + msg.length).arrayBuffer();
      const outBuf = await aesCbcDecryptRawHw(msg.keyBytes, msg.ivBytes, new Uint8Array(rawBuf));
      (self as unknown as Worker).postMessage({ id: msg.id, ok: true, buffer: outBuf }, [outBuf]);
      return;
    }

    if (msg.op === 'hashPartition') {
      const total = msg.length;
      if (total <= 512 * 1024 * 1024 && typeof crypto !== 'undefined' && crypto.subtle) {
        try {
          const buf = await msg.file.slice(msg.offset, msg.offset + total).arrayBuffer();
          const digest = await crypto.subtle.digest('SHA-256', buf);
          (self as unknown as Worker).postMessage({ id: msg.id, ok: true, buffer: digest }, [digest]);
          return;
        } catch {
          // Fall through to 16 MiB streaming FastSha256 if device memory is tight
        }
      }
      const chunkSz = 16 * 1024 * 1024;
      const hasher = new FastSha256();
      let nextPromise: Promise<ArrayBuffer> | null =
        total > 0
          ? msg.file.slice(msg.offset, msg.offset + Math.min(chunkSz, total)).arrayBuffer()
          : null;

      for (let off = 0; off < total; off += chunkSz) {
        const take = Math.min(chunkSz, total - off);
        const curBuf = await nextPromise!;
        const nextOff = off + take;
        if (nextOff < total) {
          const nextTake = Math.min(chunkSz, total - nextOff);
          nextPromise = msg.file
            .slice(msg.offset + nextOff, msg.offset + nextOff + nextTake)
            .arrayBuffer();
        } else {
          nextPromise = null;
        }
        hasher.update(new Uint8Array(curBuf));
        (self as unknown as Worker).postMessage({
          id: msg.id,
          progress: nextOff / total,
        });
      }
      const digest = hasher.digest();
      const outBuf = digest.buffer.slice(
        digest.byteOffset,
        digest.byteOffset + digest.byteLength,
      ) as ArrayBuffer;
      (self as unknown as Worker).postMessage({ id: msg.id, ok: true, buffer: outBuf }, [outBuf]);
      return;
    }

    if (msg.op === 'shaInit') {
      shaSessions.set(msg.sessionId, new FastSha256());
      (self as unknown as Worker).postMessage({ id: msg.id, ok: true });
      return;
    }

    if (msg.op === 'shaUpdate') {
      const s = shaSessions.get(msg.sessionId);
      if (s) s.update(new Uint8Array(msg.chunk));
      (self as unknown as Worker).postMessage({ id: msg.id, ok: true });
      return;
    }

    if (msg.op === 'shaDigest') {
      const s = shaSessions.get(msg.sessionId);
      shaSessions.delete(msg.sessionId);
      if (!s) throw new Error('SHA session not initialized');
      const digest = s.digest();
      const outBuf = digest.buffer.slice(
        digest.byteOffset,
        digest.byteOffset + digest.byteLength,
      ) as ArrayBuffer;
      (self as unknown as Worker).postMessage({ id: msg.id, ok: true, buffer: outBuf }, [outBuf]);
      return;
    }
  } catch (err) {
    (self as unknown as Worker).postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
