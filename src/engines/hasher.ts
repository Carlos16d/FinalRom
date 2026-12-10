// Streaming & byte-level checksums: CRC32, CRC16 (CCITT-FALSE), MD5, SHA-1, SHA-256.

const CRC32_TABLES = (() => {
  const tables = new Uint32Array(8 * 256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tables[i] = c >>> 0;
  }
  for (let t = 1; t < 8; t++) {
    const prevOff = (t - 1) * 256;
    const curOff = t * 256;
    for (let i = 0; i < 256; i++) {
      const p = tables[prevOff + i];
      tables[curOff + i] = ((p >>> 8) ^ tables[p & 0xff]) >>> 0;
    }
  }
  return tables;
})();

const CRC16_TABLE = [
  0x0000, 0x1021, 0x2042, 0x3063, 0x4084, 0x50a5, 0x60c6, 0x70e7,
  0x8108, 0x9129, 0xa14a, 0xb16b, 0xc18c, 0xd1ad, 0xe1ce, 0xf1ef,
  0x1231, 0x0210, 0x3273, 0x2252, 0x52b5, 0x4294, 0x72f7, 0x62d6,
  0x9339, 0x8318, 0xb37b, 0xa35a, 0xd3bd, 0xc39c, 0xf3ff, 0xe3de,
  0x2462, 0x3443, 0x0420, 0x1401, 0x64e6, 0x74c7, 0x44a4, 0x5485,
  0xa56a, 0xb54b, 0x8528, 0x9509, 0xe5ee, 0xf5cf, 0xc5ac, 0xd58d,
  0x3653, 0x2672, 0x1611, 0x0630, 0x76d7, 0x66f6, 0x5695, 0x46b4,
  0xb75b, 0xa77a, 0x9719, 0x8738, 0xf7df, 0xe7fe, 0xd79d, 0xc7bc,
  0x48c4, 0x58e5, 0x6886, 0x78a7, 0x0840, 0x1861, 0x2802, 0x3823,
  0xc9cc, 0xd9ed, 0xe98e, 0xf9af, 0x8948, 0x9969, 0xa90a, 0xb92b,
  0x5af5, 0x4ad4, 0x7ab7, 0x6a96, 0x1a71, 0x0a50, 0x3a33, 0x2a12,
  0xdbfd, 0xcbdc, 0xfbbf, 0xeb9e, 0x9b79, 0x8b58, 0xbb3b, 0xab1a,
  0x6ca6, 0x7c87, 0x4ce4, 0x5cc5, 0x2c22, 0x3c03, 0x0c60, 0x1c41,
  0xedae, 0xfd8f, 0xcdec, 0xddcd, 0xad2a, 0xbd0b, 0x8d68, 0x9d49,
  0x7e97, 0x6eb6, 0x5ed5, 0x4ef4, 0x3e13, 0x2e32, 0x1e51, 0x0e70,
  0xff9f, 0xefbe, 0xdfdd, 0xcffc, 0xbf1b, 0xaf3a, 0x9f59, 0x8f78,
  0x9188, 0x81a9, 0xb1ca, 0xa1eb, 0xd10c, 0xc12d, 0xf14e, 0xe16f,
  0x1080, 0x00a1, 0x30c2, 0x20e3, 0x5004, 0x4025, 0x7046, 0x6067,
  0x83b9, 0x9398, 0xa3fb, 0xb3da, 0xc33d, 0xd31c, 0xe37f, 0xf35e,
  0x02b1, 0x1290, 0x22f3, 0x32d2, 0x4235, 0x5214, 0x6277, 0x7256,
  0xb5ea, 0xa5cb, 0x95a8, 0x8589, 0xf56e, 0xe54f, 0xd52c, 0xc50d,
  0x34e2, 0x24c3, 0x14a0, 0x0481, 0x7466, 0x6447, 0x5424, 0x4405,
  0xa7db, 0xb7fa, 0x8799, 0x97b8, 0xe75f, 0xf77e, 0xc71d, 0xd73c,
  0x26d3, 0x36f2, 0x0691, 0x16b0, 0x6657, 0x7676, 0x4615, 0x5634,
  0xd94c, 0xc96d, 0xf90e, 0xe92f, 0x99c8, 0x89e9, 0xb98a, 0xa9ab,
  0x5844, 0x4865, 0x7806, 0x6827, 0x18c0, 0x08e1, 0x3882, 0x28a3,
  0xcb7d, 0xdb5c, 0xeb3f, 0xfb1e, 0x8bf9, 0x9bd8, 0xabbb, 0xbb9a,
  0x4a75, 0x5a54, 0x6a37, 0x7a16, 0x0af1, 0x1ad0, 0x2ab3, 0x3a92,
  0xfd2e, 0xed0f, 0xdd6c, 0xcd4d, 0xbdaa, 0xad8b, 0x9de8, 0x8dc9,
  0x7c26, 0x6c07, 0x5c64, 0x4c45, 0x3ca2, 0x2c83, 0x1ce0, 0x0cc1,
  0xef1f, 0xff3e, 0xcf5d, 0xdf7c, 0xaf9b, 0xbfba, 0x8fd9, 0x9ff8,
  0x6e17, 0x7e36, 0x4e55, 0x5e74, 0x2e93, 0x3eb2, 0x0ed1, 0x1ef0,
];

export class Crc32 {
  private crc = 0xffffffff;

  update(bytes: Uint8Array, start = 0, end = bytes.length): void {
    let crc = this.crc >>> 0;
    const t = CRC32_TABLES;
    let i = start;
    const limit = end - 7;
    while (i < limit) {
      const lo =
        (bytes[i] |
          (bytes[i + 1] << 8) |
          (bytes[i + 2] << 16) |
          (bytes[i + 3] << 24)) ^
        crc;
      const hi =
        bytes[i + 4] |
        (bytes[i + 5] << 8) |
        (bytes[i + 6] << 16) |
        (bytes[i + 7] << 24);
      crc =
        (t[7 * 256 + (lo & 0xff)] ^
          t[6 * 256 + ((lo >>> 8) & 0xff)] ^
          t[5 * 256 + ((lo >>> 16) & 0xff)] ^
          t[4 * 256 + ((lo >>> 24) & 0xff)] ^
          t[3 * 256 + (hi & 0xff)] ^
          t[2 * 256 + ((hi >>> 8) & 0xff)] ^
          t[1 * 256 + ((hi >>> 16) & 0xff)] ^
          t[(hi >>> 24) & 0xff]) >>>
        0;
      i += 8;
    }
    while (i < end) {
      crc = t[(crc ^ bytes[i++]) & 0xff] ^ (crc >>> 8);
    }
    this.crc = crc >>> 0;
  }

  get value(): number {
    return (this.crc ^ 0xffffffff) >>> 0;
  }

  get hex(): string {
    return this.value.toString(16).padStart(8, '0').toUpperCase();
  }
}

export function crc32Bytes(bytes: Uint8Array, start = 0, end = bytes.length): number {
  const c = new Crc32();
  c.update(bytes, start, end);
  return c.value;
}

export function crc16Calculate(data: Uint8Array): number {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc = ((crc << 8) ^ CRC16_TABLE[((crc >> 8) ^ data[i]) & 0xff]) & 0xffff;
  }
  return crc;
}

export async function crc32OfFile(file: File): Promise<number> {
  const crc = new Crc32();
  const chunkSize = 4 * 1024 * 1024;
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const slice = await file.slice(offset, Math.min(offset + chunkSize, file.size)).arrayBuffer();
    crc.update(new Uint8Array(slice));
  }
  return crc.value;
}

// ---------------------------------------------------------------------------
// Incremental MD5 (RFC 1321)
// ---------------------------------------------------------------------------

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

const MD5_K = new Uint32Array(64);
for (let i = 0; i < 64; i++) {
  MD5_K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
}

class Md5Digest {
  private h0 = 0x67452301;
  private h1 = 0xefcdab89;
  private h2 = 0x98badcfe;
  private h3 = 0x10325476;
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private totalBytes = 0;
  private m = new Uint32Array(16);

  private processBlock(block: Uint8Array, offset: number): void {
    const m = this.m;
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      m[i] =
        (block[j] |
          (block[j + 1] << 8) |
          (block[j + 2] << 16) |
          (block[j + 3] << 24)) >>>
        0;
    }

    let a = this.h0;
    let b = this.h1;
    let c = this.h2;
    let d = this.h3;

    for (let i = 0; i < 64; i++) {
      let f: number;
      let g: number;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) & 15;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) & 15;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) & 15;
      }
      const temp = d;
      d = c;
      c = b;
      const sum = (a + f + MD5_K[i] + m[g]) >>> 0;
      const s = MD5_S[i];
      b = (b + ((sum << s) | (sum >>> (32 - s)))) >>> 0;
      a = temp;
    }

    this.h0 = (this.h0 + a) >>> 0;
    this.h1 = (this.h1 + b) >>> 0;
    this.h2 = (this.h2 + c) >>> 0;
    this.h3 = (this.h3 + d) >>> 0;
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
      this.processBlock(this.buf, 0);
      this.bufLen = 0;
      i = need;
    }
    while (i + 64 <= data.length) {
      this.processBlock(data, i);
      i += 64;
    }
    if (i < data.length) {
      this.buf.set(data.subarray(i), 0);
      this.bufLen = data.length - i;
    }
  }

  hex(): string {
    const pad = new Uint8Array(64);
    pad[0] = 0x80;
    const rem = this.bufLen;
    const zeroPad = rem < 56 ? 56 - rem : 120 - rem;
    const tail = new Uint8Array(zeroPad + 8);
    tail[0] = 0x80;
    const bitLen = BigInt(this.totalBytes) * 8n;
    const dv = new DataView(tail.buffer);
    dv.setBigUint64(zeroPad, bitLen, true);
    this.update(tail);

    const out = new Uint8Array(16);
    const outView = new DataView(out.buffer);
    outView.setUint32(0, this.h0, true);
    outView.setUint32(4, this.h1, true);
    outView.setUint32(8, this.h2, true);
    outView.setUint32(12, this.h3, true);
    return Array.from(out, (b) => b.toString(16).padStart(2, '0')).join('');
  }
}

// ---------------------------------------------------------------------------
// Incremental SHA-1 (FIPS 180-4)
// ---------------------------------------------------------------------------

export class Sha1Digest {
  private h0 = 0x67452301;
  private h1 = 0xefcdab89;
  private h2 = 0x98badcfe;
  private h3 = 0x10325476;
  private h4 = 0xc3d2e1f0;
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private totalBytes = 0;
  private w = new Uint32Array(80);

  private processBlock(block: Uint8Array, offset: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      w[i] =
        ((block[j] << 24) |
          (block[j + 1] << 16) |
          (block[j + 2] << 8) |
          block[j + 3]) >>>
        0;
    }
    for (let i = 16; i < 80; i++) {
      const n = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16];
      w[i] = ((n << 1) | (n >>> 31)) >>> 0;
    }

    let a = this.h0;
    let b = this.h1;
    let c = this.h2;
    let d = this.h3;
    let e = this.h4;

    for (let i = 0; i < 80; i++) {
      let f: number;
      let k: number;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = ((b << 30) | (b >>> 2)) >>> 0;
      b = a;
      a = temp;
    }

    this.h0 = (this.h0 + a) >>> 0;
    this.h1 = (this.h1 + b) >>> 0;
    this.h2 = (this.h2 + c) >>> 0;
    this.h3 = (this.h3 + d) >>> 0;
    this.h4 = (this.h4 + e) >>> 0;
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
      this.processBlock(this.buf, 0);
      this.bufLen = 0;
      i = need;
    }
    while (i + 64 <= data.length) {
      this.processBlock(data, i);
      i += 64;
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

    const out = new Uint8Array(20);
    const outDv = new DataView(out.buffer);
    outDv.setUint32(0, this.h0, false);
    outDv.setUint32(4, this.h1, false);
    outDv.setUint32(8, this.h2, false);
    outDv.setUint32(12, this.h3, false);
    outDv.setUint32(16, this.h4, false);
    return out;
  }

  hex(): string {
    const raw = this.digest();
    return Array.from(raw, (b) => b.toString(16).padStart(2, '0')).join('');
  }
}

// ---------------------------------------------------------------------------
// Incremental SHA-256 (FIPS 180-4)
// ---------------------------------------------------------------------------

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

export class Sha256Digest {
  private h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  private buf = new Uint8Array(64);
  private bufLen = 0;
  private totalBytes = 0;
  private w = new Uint32Array(64);

  private processBlock(block: Uint8Array, offset: number): void {
    const w = this.w;
    for (let i = 0; i < 16; i++) {
      const j = offset + i * 4;
      w[i] =
        ((block[j] << 24) |
          (block[j + 1] << 16) |
          (block[j + 2] << 8) |
          block[j + 3]) >>>
        0;
    }
    for (let i = 16; i < 64; i++) {
      const v15 = w[i - 15];
      const v2 = w[i - 2];
      const s0 = ((v15 >>> 7) | (v15 << 25)) ^ ((v15 >>> 18) | (v15 << 14)) ^ (v15 >>> 3);
      const s1 = ((v2 >>> 17) | (v2 << 15)) ^ ((v2 >>> 19) | (v2 << 13)) ^ (v2 >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = this.h[0];
    let b = this.h[1];
    let c = this.h[2];
    let d = this.h[3];
    let e = this.h[4];
    let f = this.h[5];
    let g = this.h[6];
    let hh = this.h[7];

    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    this.h[0] = (this.h[0] + a) >>> 0;
    this.h[1] = (this.h[1] + b) >>> 0;
    this.h[2] = (this.h[2] + c) >>> 0;
    this.h[3] = (this.h[3] + d) >>> 0;
    this.h[4] = (this.h[4] + e) >>> 0;
    this.h[5] = (this.h[5] + f) >>> 0;
    this.h[6] = (this.h[6] + g) >>> 0;
    this.h[7] = (this.h[7] + hh) >>> 0;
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
      this.processBlock(this.buf, 0);
      this.bufLen = 0;
      i = need;
    }
    while (i + 64 <= data.length) {
      this.processBlock(data, i);
      i += 64;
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
      outDv.setUint32(i * 4, this.h[i], false);
    }
    return out;
  }

  hex(): string {
    const raw = this.digest();
    let s = '';
    for (let i = 0; i < raw.length; i++) {
      s += raw[i].toString(16).padStart(2, '0');
    }
    return s;
  }
}

export interface FileHashes {
  crc32: string;
  md5: string;
  sha1: string;
  sha256: string;
}

export async function hashFileStreaming(
  file: File,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<FileHashes> {
  const crc = new Crc32();
  const md5 = new Md5Digest();
  const sha1 = new Sha1Digest();
  const sha256 = new Sha256Digest();

  const total = file.size;
  const chunkSize = 2 * 1024 * 1024; // 2 MiB chunks

  if (total === 0) {
    onProgress?.(1);
    return {
      crc32: crc.hex,
      md5: md5.hex(),
      sha1: sha1.hex(),
      sha256: sha256.hex(),
    };
  }

  for (let offset = 0; offset < total; offset += chunkSize) {
    if (signal?.aborted) {
      throw new DOMException('Cancelled', 'AbortError');
    }
    const end = Math.min(offset + chunkSize, total);
    const buf = new Uint8Array(await file.slice(offset, end).arrayBuffer());
    crc.update(buf);
    md5.update(buf);
    sha1.update(buf);
    sha256.update(buf);
    onProgress?.(end / total);
    // Yield to browser event loop
    await new Promise((r) => setTimeout(r, 0));
  }

  return {
    crc32: crc.hex,
    md5: md5.hex(),
    sha1: sha1.hex(),
    sha256: sha256.hex(),
  };
}
