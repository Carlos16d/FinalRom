// Nintendo Switch NCA3 Cryptography Helpers
// - Pure-TS FIPS-197 AES-128 block cipher (for 16-byte key unwrapping & 0xC00 NCA header XTS)
// - Hardware-accelerated WebCrypto AES-CTR / AesCtrEx streaming decryption for GB-sized RomFS/ExeFS
// - prod.keys parser & KeyAreaKey / TitleKey derivation

const SBOX = new Uint8Array([
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]);

const INV_SBOX = new Uint8Array(256);
for (let i = 0; i < 256; i++) INV_SBOX[SBOX[i]] = i;

const RCON = new Uint8Array([0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36]);

function xtime(a: number): number {
  return ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
}

function gfMul(a: number, b: number): number {
  let res = 0;
  let aa = a;
  let bb = b;
  for (let i = 0; i < 8; i++) {
    if (bb & 1) res ^= aa;
    aa = xtime(aa);
    bb >>>= 1;
  }
  return res;
}

function expandAes128Key(key: Uint8Array): Uint8Array {
  const rk = new Uint8Array(176);
  rk.set(key.subarray(0, 16), 0);
  let bytes = 16;
  let rconIdx = 0;
  const tmp = new Uint8Array(4);
  while (bytes < 176) {
    tmp[0] = rk[bytes - 4];
    tmp[1] = rk[bytes - 3];
    tmp[2] = rk[bytes - 2];
    tmp[3] = rk[bytes - 1];
    if (bytes % 16 === 0) {
      const t = tmp[0];
      tmp[0] = SBOX[tmp[1]] ^ RCON[rconIdx++];
      tmp[1] = SBOX[tmp[2]];
      tmp[2] = SBOX[tmp[3]];
      tmp[3] = SBOX[t];
    }
    for (let i = 0; i < 4; i++) {
      rk[bytes] = rk[bytes - 16] ^ tmp[i];
      bytes++;
    }
  }
  return rk;
}

export function aes128EncryptBlock(key: Uint8Array, input: Uint8Array): Uint8Array {
  const rk = expandAes128Key(key);
  const s = new Uint8Array(input.subarray(0, 16));
  for (let i = 0; i < 16; i++) s[i] ^= rk[i];

  for (let round = 1; round <= 10; round++) {
    for (let i = 0; i < 16; i++) s[i] = SBOX[s[i]];
    // ShiftRows
    let t = s[1]; s[1] = s[5]; s[5] = s[9]; s[9] = s[13]; s[13] = t;
    t = s[2]; s[2] = s[10]; s[10] = t;
    t = s[6]; s[6] = s[14]; s[14] = t;
    t = s[15]; s[15] = s[11]; s[11] = s[7]; s[7] = s[3]; s[3] = t;

    if (round < 10) {
      for (let c = 0; c < 4; c++) {
        const i = c * 4;
        const a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
        const x = a0 ^ a1 ^ a2 ^ a3;
        s[i] ^= x ^ xtime(a0 ^ a1);
        s[i + 1] ^= x ^ xtime(a1 ^ a2);
        s[i + 2] ^= x ^ xtime(a2 ^ a3);
        s[i + 3] ^= x ^ xtime(a3 ^ a0);
      }
    }
    const rOff = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];
  }
  return s;
}

export function aes128DecryptBlock(key: Uint8Array, input: Uint8Array): Uint8Array {
  const rk = expandAes128Key(key);
  const s = new Uint8Array(input.subarray(0, 16));
  for (let i = 0; i < 16; i++) s[i] ^= rk[160 + i];

  for (let round = 9; round >= 0; round--) {
    // InvShiftRows
    let t = s[13]; s[13] = s[9]; s[9] = s[5]; s[5] = s[1]; s[1] = t;
    t = s[2]; s[2] = s[10]; s[10] = t;
    t = s[6]; s[6] = s[14]; s[14] = t;
    t = s[3]; s[3] = s[7]; s[7] = s[11]; s[11] = s[15]; s[15] = t;

    for (let i = 0; i < 16; i++) s[i] = INV_SBOX[s[i]];
    const rOff = round * 16;
    for (let i = 0; i < 16; i++) s[i] ^= rk[rOff + i];

    if (round > 0) {
      for (let c = 0; c < 4; c++) {
        const i = c * 4;
        const a0 = s[i], a1 = s[i + 1], a2 = s[i + 2], a3 = s[i + 3];
        s[i] = gfMul(a0, 0x0e) ^ gfMul(a1, 0x0b) ^ gfMul(a2, 0x0d) ^ gfMul(a3, 0x09);
        s[i + 1] = gfMul(a0, 0x09) ^ gfMul(a1, 0x0e) ^ gfMul(a2, 0x0b) ^ gfMul(a3, 0x0d);
        s[i + 2] = gfMul(a0, 0x0d) ^ gfMul(a1, 0x09) ^ gfMul(a2, 0x0e) ^ gfMul(a3, 0x0b);
        s[i + 3] = gfMul(a0, 0x0b) ^ gfMul(a1, 0x0d) ^ gfMul(a2, 0x09) ^ gfMul(a3, 0x0e);
      }
    }
  }
  return s;
}

function gf128MulAlphaLE(tweak: Uint8Array): void {
  const carry = tweak[15] & 0x80;
  for (let i = 15; i > 0; i--) {
    tweak[i] = ((tweak[i] << 1) | (tweak[i - 1] >>> 7)) & 0xff;
  }
  tweak[0] = ((tweak[0] << 1) ^ (carry ? 0x87 : 0)) & 0xff;
}

export function nintendoXtsTransformSector(
  headerKey: Uint8Array,
  sectorBytes: Uint8Array,
  sectorNum: number,
  encrypt: boolean,
): Uint8Array {
  const dataKey = headerKey.subarray(0, 16);
  const tweakKey = headerKey.subarray(16, 32);

  const rawTweak = new Uint8Array(16);
  let s = sectorNum;
  for (let i = 15; i >= 8 && s > 0; i--) {
    rawTweak[i] = s & 0xff;
    s = Math.floor(s / 256);
  }
  const T = aes128EncryptBlock(tweakKey, rawTweak);

  const out = new Uint8Array(sectorBytes.length);
  const blk = new Uint8Array(16);
  for (let off = 0; off < sectorBytes.length; off += 16) {
    for (let k = 0; k < 16; k++) blk[k] = sectorBytes[off + k] ^ T[k];
    const res = encrypt ? aes128EncryptBlock(dataKey, blk) : aes128DecryptBlock(dataKey, blk);
    for (let k = 0; k < 16; k++) out[off + k] = res[k] ^ T[k];
    gf128MulAlphaLE(T);
  }
  return out;
}

export function decryptNcaHeader(rawHeader: Uint8Array, headerKey: Uint8Array): Uint8Array {
  // Check if already plaintext NCA3/NCA2
  const plainMagic = String.fromCharCode(
    rawHeader[0x200],
    rawHeader[0x201],
    rawHeader[0x202],
    rawHeader[0x203],
  );
  if (plainMagic === 'NCA3' || plainMagic === 'NCA2') {
    return new Uint8Array(rawHeader);
  }

  const out = new Uint8Array(0xc00);
  // Decrypt sectors 0 & 1 (0x000..0x400)
  out.set(nintendoXtsTransformSector(headerKey, rawHeader.subarray(0, 0x200), 0, false), 0);
  out.set(
    nintendoXtsTransformSector(headerKey, rawHeader.subarray(0x200, 0x400), 1, false),
    0x200,
  );

  const magic = String.fromCharCode(out[0x200], out[0x201], out[0x202], out[0x203]);
  if (magic !== 'NCA3' && magic !== 'NCA2') {
    throw new Error('Failed to decrypt NCA header — check that prod.keys matches this title.');
  }

  const isNca2 = magic === 'NCA2';
  for (let sec = 2; sec < 6; sec++) {
    const off = sec * 0x200;
    out.set(
      nintendoXtsTransformSector(
        headerKey,
        rawHeader.subarray(off, off + 0x200),
        isNca2 ? 0 : sec,
        false,
      ),
      off,
    );
  }
  return out;
}

export function encryptNca3Header(plainHeader: Uint8Array, headerKey: Uint8Array): Uint8Array {
  const out = new Uint8Array(0xc00);
  for (let sec = 0; sec < 6; sec++) {
    const off = sec * 0x200;
    out.set(
      nintendoXtsTransformSector(headerKey, plainHeader.subarray(off, off + 0x200), sec, true),
      off,
    );
  }
  return out;
}

// ---------------------------------------------------------------------------
// prod.keys Parsing & Key Area / TitleKey Derivation
// ---------------------------------------------------------------------------

export type ProdKeysMap = Map<string, Uint8Array>;

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function parseProdKeysMap(text: string): ProdKeysMap {
  const map: ProdKeysMap = new Map();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim().toLowerCase();
    const v = line.slice(eq + 1).trim();
    if (/^[0-9a-fA-F]+$/.test(v) && v.length % 2 === 0) {
      map.set(k, hexToBytes(v));
    }
  }
  return map;
}

function generateKek(
  src: Uint8Array,
  masterKey: Uint8Array,
  aesKekGenSrc: Uint8Array,
  aesKeyGenSrc?: Uint8Array,
): Uint8Array {
  const kek = aes128DecryptBlock(masterKey, aesKekGenSrc);
  const srcKek = aes128DecryptBlock(kek, src);
  return aesKeyGenSrc ? aes128DecryptBlock(srcKek, aesKeyGenSrc) : srcKek;
}

export function deriveKeyAreaKey(
  keys: ProdKeysMap,
  kaekIndex: number,
  masterKeyIndex: number,
): Uint8Array {
  const typeName =
    kaekIndex === 0 ? 'application' : kaekIndex === 1 ? 'ocean' : 'system';
  const suffix = masterKeyIndex.toString(16).padStart(2, '0');
  const direct = keys.get(`key_area_key_${typeName}_${suffix}`);
  if (direct && direct.length >= 16) return direct.subarray(0, 16);

  const master = keys.get(`master_key_${suffix}`);
  const src = keys.get(`key_area_key_${typeName}_source`);
  const kekGen = keys.get('aes_kek_generation_source');
  const keyGen = keys.get('aes_key_generation_source');
  if (!master || !src || !kekGen || !keyGen) {
    throw new Error(
      `Missing key_area_key_${typeName}_${suffix} (or master_key_${suffix}) in prod.keys.`,
    );
  }
  return generateKek(src, master, kekGen, keyGen);
}

export function deriveTitleKek(keys: ProdKeysMap, masterKeyIndex: number): Uint8Array {
  const suffix = masterKeyIndex.toString(16).padStart(2, '0');
  const direct = keys.get(`titlekek_${suffix}`);
  if (direct && direct.length >= 16) return direct.subarray(0, 16);

  const master = keys.get(`master_key_${suffix}`);
  const src = keys.get('titlekek_source');
  if (!master || !src) {
    throw new Error(`Missing titlekek_${suffix} (or master_key_${suffix}) in prod.keys.`);
  }
  return aes128DecryptBlock(master, src);
}

// ---------------------------------------------------------------------------
// Hardware WebCrypto AES-CTR / AesCtrEx Decryption
// ---------------------------------------------------------------------------

export async function importAesCtrKey(rawKey16: Uint8Array): Promise<CryptoKey> {
  const copy = new Uint8Array(16);
  copy.set(rawKey16.subarray(0, 16));
  return crypto.subtle.importKey('raw', copy.buffer, { name: 'AES-CTR' }, false, [
    'decrypt',
    'encrypt',
  ]);
}

export function makeNcaCtrIv(
  upperNonce8: Uint8Array,
  ncaAbsOffset: number,
  generationOverride?: number,
): Uint8Array<ArrayBuffer> {
  const ivBuf = new ArrayBuffer(16);
  const iv = new Uint8Array(ivBuf);
  // Nintendo stores sectionCtr LE in FS header: bytes 0x147..0x140 -> counter[0..7]
  if (generationOverride !== undefined) {
    iv[0] = upperNonce8[7];
    iv[1] = upperNonce8[6];
    iv[2] = upperNonce8[5];
    iv[3] = upperNonce8[4];
    const dv = new DataView(ivBuf);
    dv.setUint32(4, generationOverride, false);
  } else {
    for (let i = 0; i < 8; i++) {
      iv[i] = upperNonce8[7 - i];
    }
  }
  const blockIdx = BigInt(Math.floor(ncaAbsOffset / 16));
  new DataView(ivBuf).setBigUint64(8, blockIdx, false);
  return iv;
}

export async function decryptNcaCtrRange(
  file: File,
  ncaFileStart: number,
  ctrKey: CryptoKey,
  upperNonce8: Uint8Array,
  relStartInNca: number,
  length: number,
  generationOverride?: number,
): Promise<Uint8Array> {
  if (length <= 0) return new Uint8Array(0);
  const padFront = relStartInNca % 16;
  const alignedRelStart = relStartInNca - padFront;
  const totalRead = padFront + length;
  const absSliceStart = ncaFileStart + alignedRelStart;
  const sliceBuf = await file.slice(absSliceStart, absSliceStart + totalRead).arrayBuffer();
  const iv = makeNcaCtrIv(upperNonce8, alignedRelStart, generationOverride);
  const decBuf = await crypto.subtle.decrypt(
    { name: 'AES-CTR', counter: iv, length: 128 },
    ctrKey,
    sliceBuf,
  );
  return new Uint8Array(decBuf, padFront, length);
}

export async function sha256Bytes(data: Uint8Array | ArrayBuffer): Promise<Uint8Array> {
  const buf = data instanceof ArrayBuffer ? data : (data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return new Uint8Array(digest);
}
