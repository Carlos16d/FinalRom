import { crc16Calculate, crc32Bytes, crc32OfFile } from './hasher';

export type CompatibilityResult = 'compatible' | 'incompatible' | 'unverifiable';
export type CheckOutcome = 'passed' | 'skipped';

export interface PatchCheck {
  label: string;
  outcome: CheckOutcome;
}

export interface PatchReport {
  format: string;
  checks: PatchCheck[];
  output: Uint8Array;
}

export class PatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PatchError';
  }
}

export const SUPPORTED_PATCH_EXTENSIONS = new Set([
  'ips',
  'ips32',
  'ups',
  'bps',
  'ppf',
  'aps',
  'ebp',
  'dps',
  'jmp',
  'xdelta',
  'xdelta3',
  'xd',
  'vcdiff',
]);

export function getExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot === -1 ? '' : filename.slice(dot + 1).toLowerCase();
}

export function isSupportedPatch(filename: string): boolean {
  return SUPPORTED_PATCH_EXTENSIONS.has(getExtension(filename));
}

export function getPatchFormatName(filename: string): string | null {
  switch (getExtension(filename)) {
    case 'ips':
      return 'IPS';
    case 'ips32':
      return 'IPS32';
    case 'ups':
      return 'UPS';
    case 'bps':
      return 'BPS';
    case 'ppf':
      return 'PPF';
    case 'aps':
      return 'APS';
    case 'ebp':
      return 'EBP';
    case 'dps':
      return 'DPS';
    case 'jmp':
      return 'JMP';
    case 'xdelta':
    case 'xdelta3':
    case 'xd':
    case 'vcdiff':
      return 'xdelta';
    default:
      return null;
  }
}

function readU32LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
}

function readU16LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8)) >>> 0;
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function startsWithAscii(bytes: Uint8Array, ascii: string): boolean {
  if (bytes.length < ascii.length) return false;
  for (let i = 0; i < ascii.length; i++) {
    if (bytes[i] !== ascii.charCodeAt(i)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Pre-patch Compatibility Verifier (port of PatchVerifier)
// ---------------------------------------------------------------------------

export async function verifyPatchCompatibility(
  patchFile: File,
  romFile: File,
): Promise<CompatibilityResult> {
  const ext = getExtension(patchFile.name);
  try {
    if (ext === 'bps' || ext === 'ups') {
      if (patchFile.size < 12) return 'unverifiable';
      const tail = new Uint8Array(
        await patchFile.slice(patchFile.size - 12, patchFile.size - 8).arrayBuffer(),
      );
      const expectedCrc = readU32LE(tail, 0);
      const actualCrc = await crc32OfFile(romFile);
      return actualCrc === expectedCrc ? 'compatible' : 'incompatible';
    }
    if (ext === 'ppf') {
      if (patchFile.size < 61) return 'unverifiable';
      const magic = new Uint8Array(await patchFile.slice(0, 5).arrayBuffer());
      if (magic[0] !== 0x50 || magic[1] !== 0x50 || magic[2] !== 0x46) return 'unverifiable';
      const version = magic[3] - 0x30;
      if (version === 2) {
        const hdr = new Uint8Array(await patchFile.slice(56, 60 + 1024).arrayBuffer());
        const romSize = readU32LE(hdr, 0);
        if (romSize !== romFile.size) return 'incompatible';
        const patchBlock = hdr.subarray(4, 1028);
        const romBlock = new Uint8Array(
          await romFile.slice(0x9320, 0x9320 + 1024).arrayBuffer(),
        );
        if (patchBlock.length === 1024 && romBlock.length === 1024) {
          return bytesEqual(patchBlock, romBlock) ? 'compatible' : 'incompatible';
        }
      } else if (version === 3) {
        const flags = new Uint8Array(await patchFile.slice(56, 58).arrayBuffer());
        const imageType = flags[0];
        const blockCheck = flags[1];
        if (blockCheck === 0x01) {
          const patchBlock = new Uint8Array(
            await patchFile.slice(60, 60 + 1024).arrayBuffer(),
          );
          const offset = imageType === 0x01 ? 0x80a0 : 0x9320;
          const romBlock = new Uint8Array(
            await romFile.slice(offset, offset + 1024).arrayBuffer(),
          );
          if (patchBlock.length === 1024 && romBlock.length === 1024) {
            return bytesEqual(patchBlock, romBlock) ? 'compatible' : 'incompatible';
          }
        }
      }
    }
    if (ext === 'jmp') {
      const head = await patchFile.slice(0, Math.min(patchFile.size, 8192)).text();
      const expectedCrc = extractJmpExpectedCrc(head);
      if (expectedCrc !== null) {
        const actualCrc = await crc32OfFile(romFile);
        return actualCrc === expectedCrc ? 'compatible' : 'incompatible';
      }
    }
  } catch {
    // ignore
  }
  return 'unverifiable';
}

// ---------------------------------------------------------------------------
// Dynamic Byte Buffer helper
// ---------------------------------------------------------------------------

class GrowableBuffer {
  private buf: Uint8Array;
  private maxWritten = 0;

  constructor(initialBytes?: Uint8Array) {
    if (initialBytes) {
      this.buf = new Uint8Array(initialBytes.length);
      this.buf.set(initialBytes);
      this.maxWritten = initialBytes.length;
    } else {
      this.buf = new Uint8Array(65536);
      this.maxWritten = 0;
    }
  }

  private ensure(end: number): void {
    if (end <= this.buf.length) return;
    let newLen = Math.max(this.buf.length * 2, end);
    const next = new Uint8Array(newLen);
    next.set(this.buf.subarray(0, this.maxWritten));
    this.buf = next;
  }

  writeAt(offset: number, data: Uint8Array): void {
    const end = offset + data.length;
    this.ensure(end);
    this.buf.set(data, offset);
    if (end > this.maxWritten) this.maxWritten = end;
  }

  fillAt(offset: number, length: number, value: number): void {
    const end = offset + length;
    this.ensure(end);
    this.buf.fill(value, offset, end);
    if (end > this.maxWritten) this.maxWritten = end;
  }

  readSlice(offset: number, length: number): Uint8Array {
    if (offset >= this.maxWritten) return new Uint8Array(0);
    return this.buf.subarray(offset, Math.min(offset + length, this.maxWritten));
  }

  truncate(length: number): void {
    this.ensure(length);
    this.maxWritten = length;
  }

  get length(): number {
    return this.maxWritten;
  }

  toUint8Array(): Uint8Array {
    return this.buf.slice(0, this.maxWritten);
  }
}

// ---------------------------------------------------------------------------
// IPS / IPS32 / EBP
// ---------------------------------------------------------------------------

function applyIps(patch: Uint8Array, rom: Uint8Array, formatOverride?: string): PatchReport {
  if (patch.length < 14) {
    throw new PatchError('Patch file is too small or corrupted.');
  }
  const isIps32 = startsWithAscii(patch, 'IPS32');
  const isIps = startsWithAscii(patch, 'PATCH');
  if (!isIps32 && !isIps) {
    throw new PatchError(
      formatOverride === 'EBP' ? 'Not a valid EBP patch.' : 'Not a valid IPS patch.',
    );
  }
  const format = formatOverride ?? (isIps32 ? 'IPS32' : 'IPS');
  const out = new GrowableBuffer(rom);
  let pos = 5;
  const eofMarker = isIps32 ? 0x45454f46 : 0x454f46;
  const offsetBytes = isIps32 ? 4 : 3;

  while (pos + offsetBytes <= patch.length) {
    let offset = 0;
    for (let i = 0; i < offsetBytes; i++) {
      offset = (offset * 256) + patch[pos++];
    }
    if (offset === eofMarker) {
      if (pos + offsetBytes <= patch.length) {
        let truncSize = 0;
        for (let i = 0; i < offsetBytes; i++) {
          truncSize = (truncSize * 256) + patch[pos++];
        }
        out.truncate(truncSize);
      }
      break;
    }
    if (pos + 2 > patch.length) break;
    let size = (patch[pos] << 8) | patch[pos + 1];
    pos += 2;
    if (size === 0) {
      if (pos + 3 > patch.length) break;
      const rleSize = (patch[pos] << 8) | patch[pos + 1];
      const val = patch[pos + 2];
      pos += 3;
      out.fillAt(offset, rleSize, val);
    } else {
      if (pos + size > patch.length) {
        size = patch.length - pos;
      }
      out.writeAt(offset, patch.subarray(pos, pos + size));
      pos += size;
    }
  }

  return { format, checks: [], output: out.toUint8Array() };
}

// ---------------------------------------------------------------------------
// BPS
// ---------------------------------------------------------------------------

function applyBps(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  if (patch.length < 19) throw new PatchError('Patch file is too small or corrupted.');
  if (!startsWithAscii(patch, 'BPS1')) throw new PatchError('Not a valid BPS patch.');

  const sourceCrc = readU32LE(patch, patch.length - 12);
  const targetCrc = readU32LE(patch, patch.length - 8);
  const patchCrc = readU32LE(patch, patch.length - 4);

  if (!ignoreChecksum) {
    if (crc32Bytes(patch, 0, patch.length - 4) !== patchCrc) {
      throw new PatchError('Patch file is corrupted (CRC mismatch).');
    }
    if (crc32Bytes(rom) !== sourceCrc) {
      throw new PatchError('ROM is not compatible with this patch.');
    }
  }

  let pOff = 4;
  const decode = (): number => {
    let offset = 0;
    let shift = 1;
    while (true) {
      if (pOff >= patch.length) throw new PatchError('Unexpected end of BPS patch.');
      const x = patch[pOff++];
      offset += (x & 0x7f) * shift;
      if ((x & 0x80) !== 0) break;
      shift *= 128;
      offset += shift;
    }
    return offset;
  };

  decode(); // source size
  const targetSize = decode();
  const metadataSize = decode();
  pOff += metadataSize;

  const out = new Uint8Array(targetSize);
  let outputPos = 0;
  let romRelOffset = 0;
  let outRelOffset = 0;

  while (pOff < patch.length - 12) {
    const raw = decode();
    const mode = raw & 3;
    const length = Math.floor(raw / 4) + 1;

    if (mode === 0) {
      out.set(rom.subarray(outputPos, outputPos + length), outputPos);
      outputPos += length;
    } else if (mode === 1) {
      out.set(patch.subarray(pOff, pOff + length), outputPos);
      pOff += length;
      outputPos += length;
    } else if (mode === 2) {
      const offRaw = decode();
      const delta = ((offRaw & 1) !== 0 ? -1 : 1) * Math.floor(offRaw / 2);
      romRelOffset += delta;
      out.set(rom.subarray(romRelOffset, romRelOffset + length), outputPos);
      romRelOffset += length;
      outputPos += length;
    } else {
      const offRaw = decode();
      const delta = ((offRaw & 1) !== 0 ? -1 : 1) * Math.floor(offRaw / 2);
      outRelOffset += delta;
      for (let k = 0; k < length; k++) {
        out[outputPos++] = out[outRelOffset++];
      }
    }
  }

  if (!ignoreChecksum) {
    if (crc32Bytes(out) !== targetCrc) {
      throw new PatchError('Wrong checksum after patching.');
    }
  }

  const outcome: CheckOutcome = ignoreChecksum ? 'skipped' : 'passed';
  return {
    format: 'BPS',
    checks: [
      { label: 'Patch (CRC32)', outcome },
      { label: 'Source ROM (CRC32)', outcome },
      { label: 'Output (CRC32)', outcome },
    ],
    output: out,
  };
}

// ---------------------------------------------------------------------------
// UPS
// ---------------------------------------------------------------------------

function applyUps(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  if (patch.length < 18) throw new PatchError('Patch file is too small or corrupted.');
  if (!startsWithAscii(patch, 'UPS1')) throw new PatchError('Not a valid UPS patch.');

  const len = patch.length;
  let inputCrc = readU32LE(patch, len - 12);
  let outputCrc = readU32LE(patch, len - 8);
  const patchCrc = readU32LE(patch, len - 4);

  if (!ignoreChecksum) {
    if (crc32Bytes(patch, 0, len - 4) !== patchCrc) {
      throw new PatchError('Patch file is corrupted (CRC mismatch).');
    }
  }

  let pPos = 4;
  const decode = (): number => {
    let offset = 0;
    let shift = 1;
    while (true) {
      if (pPos >= len) throw new PatchError('Unexpected end of UPS patch.');
      const x = patch[pPos++];
      offset += (x & 0x7f) * shift;
      if ((x & 0x80) !== 0) break;
      shift *= 128;
      offset += shift;
    }
    return offset;
  };

  let xSize = decode();
  let ySize = decode();
  const romLen = rom.length;
  const realRomCrc = crc32Bytes(rom);

  if (romLen === xSize && realRomCrc === inputCrc) {
    // forward
  } else if (romLen === ySize && realRomCrc === outputCrc) {
    [xSize, ySize] = [ySize, xSize];
    [inputCrc, outputCrc] = [outputCrc, inputCrc];
  } else if (!ignoreChecksum) {
    throw new PatchError('ROM is not compatible with this patch.');
  }

  const out = new Uint8Array(ySize);
  let outPos = 0;
  let romCursor = 0;
  let offset = 0;

  while (pPos < len - 12) {
    offset += decode();
    if (offset > ySize) continue;
    const copyLen = offset - outPos;
    if (copyLen > 0) {
      const available = romLen - romCursor;
      const n = Math.min(copyLen, Math.max(available, 0));
      if (n > 0) {
        out.set(rom.subarray(romCursor, romCursor + n), outPos);
        romCursor += n;
      }
      outPos = offset;
    }
    for (let i = offset; i < ySize; i++) {
      const x = patch[pPos++];
      offset++;
      if (x === 0x00) break;
      let y = 0;
      if (i < xSize) {
        y = romCursor < romLen ? rom[romCursor] : 0;
        romCursor++;
      }
      out[outPos++] = (x ^ y) & 0xff;
    }
  }

  const tail = ySize - outPos;
  if (tail > 0) {
    const available = romLen - romCursor;
    const n = Math.min(tail, Math.max(available, 0));
    if (n > 0) {
      out.set(rom.subarray(romCursor, romCursor + n), outPos);
    }
  }

  if (!ignoreChecksum) {
    if (crc32Bytes(out) !== outputCrc) {
      throw new PatchError('Wrong checksum after patching.');
    }
  }

  const outcome: CheckOutcome = ignoreChecksum ? 'skipped' : 'passed';
  return {
    format: 'UPS',
    checks: [
      { label: 'Patch (CRC32)', outcome },
      { label: 'Source ROM (CRC32)', outcome },
      { label: 'Output (CRC32)', outcome },
    ],
    output: out,
  };
}

// ---------------------------------------------------------------------------
// PPF (v1, v2, v3)
// ---------------------------------------------------------------------------

function applyPpf(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  if (patch.length < 61) throw new PatchError('Patch file is too small or corrupted.');
  if (!startsWithAscii(patch, 'PPF')) throw new PatchError('Not a valid PPF patch.');
  const version = patch[3] - 0x30;
  if (version < 1 || version > 3) throw new PatchError('Not a valid PPF patch.');

  const out = new GrowableBuffer(rom);
  const checks: PatchCheck[] = [];

  const getSizeFileId = (ver: number): number => {
    const off = ver === 2 ? patch.length - 8 : patch.length - 6;
    if (off < 0) return 0;
    const diz = patch.subarray(off, off + 4);
    if (diz[0] !== 0x2e || diz[1] !== 0x44 || diz[2] !== 0x49 || diz[3] !== 0x5a) return 0;
    const size = ver === 2 ? readU32LE(patch, patch.length - 4) : readU16LE(patch, patch.length - 2);
    return Math.min(size, 3072);
  };

  if (version === 1) {
    let pos = 56;
    while (pos + 5 <= patch.length) {
      const offset = readU32LE(patch, pos);
      const chunkSize = patch[pos + 4];
      pos += 5;
      if (chunkSize <= 0 || pos + chunkSize > patch.length) break;
      out.writeAt(offset, patch.subarray(pos, pos + chunkSize));
      pos += chunkSize;
    }
  } else if (version === 2) {
    const romSize = readU32LE(patch, 56);
    if (!ignoreChecksum && romSize !== rom.length) {
      throw new PatchError('ROM is not compatible with this patch.');
    }
    const patchBlock = patch.subarray(60, 1084);
    const romBlock = out.readSlice(0x9320, 1024);
    if (!ignoreChecksum && !bytesEqual(patchBlock, romBlock)) {
      throw new PatchError('ROM is not compatible with this patch.');
    }
    const outcome: CheckOutcome = ignoreChecksum ? 'skipped' : 'passed';
    checks.push({ label: 'ROM size', outcome }, { label: 'ROM data block', outcome });

    let dataEnd = patch.length;
    const fid = getSizeFileId(2);
    if (fid > 0) dataEnd -= 18 + fid + 16 + 4;
    let pos = 1084;
    while (pos + 5 <= dataEnd) {
      const offset = readU32LE(patch, pos);
      const chunkSize = patch[pos + 4];
      pos += 5;
      if (chunkSize <= 0 || pos + chunkSize > dataEnd) break;
      out.writeAt(offset, patch.subarray(pos, pos + chunkSize));
      pos += chunkSize;
    }
  } else {
    const imageType = patch[56];
    const blockCheck = patch[57];
    const undo = patch[58];
    if (blockCheck === 0x01) {
      const patchBlock = patch.subarray(60, 1084);
      const romOffset = imageType === 0x01 ? 0x80a0 : 0x9320;
      const romBlock = out.readSlice(romOffset, 1024);
      if (!ignoreChecksum && !bytesEqual(patchBlock, romBlock)) {
        throw new PatchError('ROM is not compatible with this patch.');
      }
      checks.push({
        label: 'ROM data block',
        outcome: ignoreChecksum ? 'skipped' : 'passed',
      });
    }
    let dataEnd = patch.length;
    const fid = getSizeFileId(3);
    if (fid > 0) dataEnd -= 18 + fid + 16 + 2;
    let pos = blockCheck === 0x01 ? 1084 : 60;
    const dv = new DataView(patch.buffer, patch.byteOffset, patch.byteLength);
    while (pos + 9 <= dataEnd) {
      const offset = Number(dv.getBigUint64(pos, true));
      const chunkSize = patch[pos + 8];
      pos += 9;
      if (chunkSize <= 0 || pos + chunkSize > dataEnd) break;
      out.writeAt(offset, patch.subarray(pos, pos + chunkSize));
      pos += chunkSize;
      if (undo === 0x01) pos += chunkSize;
    }
  }

  return { format: 'PPF', checks, output: out.toUint8Array() };
}

// ---------------------------------------------------------------------------
// APS (GBA & N64)
// ---------------------------------------------------------------------------

function applyAps(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  if (startsWithAscii(patch, 'APS10')) {
    return applyApsN64(patch, rom, ignoreChecksum);
  }
  if (startsWithAscii(patch, 'APS1')) {
    return applyApsGba(patch, rom, ignoreChecksum);
  }
  throw new PatchError('Not a valid APS patch.');
}

function applyApsGba(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  const out = new GrowableBuffer(rom);
  let pos = 4;
  const fileSize1 = readU32LE(patch, pos);
  const fileSize2 = readU32LE(patch, pos + 4);
  pos += 8;

  let isOriginal = false;
  let isModified = false;
  const chunkSize = 65536;

  while (pos < patch.length) {
    if (pos + 8 + chunkSize > patch.length) {
      throw new PatchError('Not a valid APS patch.');
    }
    const offset = readU32LE(patch, pos);
    const patchCrc1 = readU16LE(patch, pos + 4);
    const patchCrc2 = readU16LE(patch, pos + 6);
    pos += 8;

    const romChunk = out.readSlice(offset, chunkSize);
    const romBuf = new Uint8Array(chunkSize);
    romBuf.set(romChunk);

    const crc = crc16Calculate(romBuf);
    for (let i = 0; i < chunkSize; i++) {
      romBuf[i] ^= patch[pos + i];
    }
    pos += chunkSize;

    if (crc === patchCrc1) {
      isOriginal = true;
    } else if (crc === patchCrc2) {
      isModified = true;
    } else if (!ignoreChecksum) {
      throw new PatchError('ROM is not compatible with this patch.');
    }
    if (isOriginal && isModified) {
      throw new PatchError('Not a valid APS patch.');
    }
    out.writeAt(offset, romBuf);
  }

  if (isOriginal) out.truncate(fileSize2);
  else if (isModified) out.truncate(fileSize1);

  return {
    format: 'APS',
    checks: [{ label: 'ROM (CRC16)', outcome: ignoreChecksum ? 'skipped' : 'passed' }],
    output: out.toUint8Array(),
  };
}

function applyApsN64(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  let pos = 5;
  const patchType = patch[pos++];
  const encoding = patch[pos++];
  if ((patchType !== 0 && patchType !== 1) || encoding !== 0) {
    throw new PatchError('Not a valid APS patch.');
  }
  pos += 50; // description

  let validatesHeader = false;
  if (patchType === 1) {
    validatesHeader = true;
    const endianness = patch[pos];
    const cartId = (patch[pos + 1] << 8) | patch[pos + 2];
    const country = patch[pos + 3];
    const crc = patch.subarray(pos + 4, pos + 12);
    pos += 17;

    if (!ignoreChecksum) {
      if (rom.length < 0x40) throw new PatchError('ROM is not compatible with this patch.');
      if ((endianness === 1 && rom[0] !== 0x80) || (endianness === 0 && rom[0] !== 0x37)) {
        throw new PatchError('ROM is not compatible with this patch.');
      }
      const romCartId =
        endianness === 1
          ? (rom[0x3c] << 8) | rom[0x3d]
          : rom[0x3c] | (rom[0x3d] << 8);
      if (cartId !== romCartId) {
        throw new PatchError('ROM is not compatible with this patch.');
      }
      const romCountry = endianness === 0 ? rom[0x3f] : rom[0x3e];
      if (country !== romCountry) {
        throw new PatchError('ROM is not compatible with this patch.');
      }
      const romCrc = rom.slice(0x10, 0x18);
      if (endianness === 0) {
        for (let i = 0; i < romCrc.length; i += 2) {
          [romCrc[i], romCrc[i + 1]] = [romCrc[i + 1], romCrc[i]];
        }
      }
      if (!bytesEqual(crc, romCrc)) {
        throw new PatchError('ROM is not compatible with this patch.');
      }
    }
  }

  const outSize = readU32LE(patch, pos);
  pos += 4;
  const out = new GrowableBuffer(rom);

  while (pos + 5 <= patch.length) {
    const offset = readU32LE(patch, pos);
    pos += 4;
    const size = patch[pos++];
    if (size !== 0) {
      out.writeAt(offset, patch.subarray(pos, pos + size));
      pos += size;
    } else {
      const value = patch[pos++];
      const rleLen = patch[pos++];
      out.fillAt(offset, rleLen, value);
    }
  }

  out.truncate(outSize);
  return {
    format: 'APS',
    checks: validatesHeader
      ? [{ label: 'ROM header', outcome: ignoreChecksum ? 'skipped' : 'passed' }]
      : [],
    output: out.toUint8Array(),
  };
}

// ---------------------------------------------------------------------------
// DPS
// ---------------------------------------------------------------------------

function applyDps(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  if (patch.length < 198) throw new PatchError('Patch file is too small or corrupted.');
  if (patch[193] !== 1) throw new PatchError('Not a valid DPS patch.');
  if (!ignoreChecksum) {
    const romSize = readU32LE(patch, 194);
    if (romSize !== rom.length) throw new PatchError('ROM is not compatible with this patch.');
  }
  const out = new GrowableBuffer();
  let pos = 198;
  while (pos + 5 <= patch.length) {
    const mode = patch[pos];
    const offset = readU32LE(patch, pos + 1);
    pos += 5;
    if (mode === 0) {
      const srcOffset = readU32LE(patch, pos);
      const length = readU32LE(patch, pos + 4);
      pos += 8;
      out.writeAt(offset, rom.subarray(srcOffset, srcOffset + length));
    } else if (mode === 1) {
      const length = readU32LE(patch, pos);
      pos += 4;
      out.writeAt(offset, patch.subarray(pos, pos + length));
      pos += length;
    }
  }
  return {
    format: 'DPS',
    checks: [{ label: 'ROM size', outcome: ignoreChecksum ? 'skipped' : 'passed' }],
    output: out.toUint8Array(),
  };
}

// ---------------------------------------------------------------------------
// xdelta / VCDIFF (RFC 3284)
// ---------------------------------------------------------------------------

const VCD_DECOMPRESS = 1 << 0;
const VCD_CODETABLE = 1 << 1;
const VCD_APPHEADER = 1 << 2;
const VCD_SOURCE = 1 << 0;
const VCD_TARGET = 1 << 1;
const VCD_ADLER32 = 1 << 2;

function adler32(data: Uint8Array): number {
  let a = 1;
  let b = 0;
  for (let i = 0; i < data.length; i++) {
    a = (a + data[i]) % 65521;
    b = (b + a) % 65521;
  }
  return ((b << 16) | a) >>> 0;
}

// Default RFC 3284 code table
const DEFAULT_VCD_TABLE: Array<[number, number, number, number, number, number]> = (() => {
  // Entry: [type1, size1, mode1, type2, size2, mode2]
  // 0=NOOP, 1=ADD, 2=RUN, 3=COPY
  const t: Array<[number, number, number, number, number, number]> = [];
  t.push([2, 0, 0, 0, 0, 0]); // 0: RUN size=0
  for (let s = 0; s <= 17; s++) t.push([1, s, 0, 0, 0, 0]); // 1..18: ADD size=0..17
  for (let mode = 0; mode <= 8; mode++) {
    t.push([3, 0, mode, 0, 0, 0]);
    for (let s = 4; s <= 18; s++) t.push([3, s, mode, 0, 0, 0]);
  }
  for (let mode = 0; mode <= 5; mode++) {
    for (let s1 = 1; s1 <= 4; s1++) {
      for (let s2 = 4; s2 <= 6; s2++) {
        t.push([1, s1, 0, 3, s2, mode]);
      }
    }
  }
  for (let mode = 6; mode <= 8; mode++) {
    for (let s2 = 4; s2 <= 6; s2++) t.push([1, 1, 0, 3, s2, mode]);
  }
  for (let mode = 0; mode <= 8; mode++) {
    t.push([3, 4, mode, 1, 1, 0]);
  }
  return t;
})();

function applyXdelta(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  if (patch.length < 5 || patch[0] !== 0xd6 || patch[1] !== 0xc3 || patch[2] !== 0xc4) {
    throw new PatchError('Not a valid xdelta / VCDIFF patch.');
  }
  let pos = 4; // skip V C D \0
  const hdrInd = patch[pos++];

  const readVarInt = (): number => {
    let val = 0;
    while (true) {
      if (pos >= patch.length) throw new PatchError('Unexpected end of VCDIFF stream.');
      const b = patch[pos++];
      val = val * 128 + (b & 0x7f);
      if ((b & 0x80) === 0) return val;
    }
  };

  if (hdrInd & VCD_DECOMPRESS) {
    const compId = patch[pos++];
    if (compId !== 0) {
      throw new PatchError(
        'This xdelta3 patch uses secondary compression (LZMA/DJW/FGK), which is not supported in browser mode. Use uncompressed xdelta3 or BPS/IPS.',
      );
    }
  }
  if (hdrInd & VCD_CODETABLE) {
    throw new PatchError('Custom VCDIFF code tables are not supported.');
  }
  if (hdrInd & VCD_APPHEADER) {
    const appLen = readVarInt();
    pos += appLen;
  }

  const outChunks: Uint8Array[] = [];
  let checkedAdler = false;

  while (pos < patch.length) {
    const winInd = patch[pos++];
    let srcSegLen = 0;
    let srcSegPos = 0;
    if (winInd & (VCD_SOURCE | VCD_TARGET)) {
      srcSegLen = readVarInt();
      srcSegPos = readVarInt();
    }

    const deltaLen = readVarInt();
    const deltaEnd = pos + deltaLen;
    const targetWinLen = readVarInt();
    const deltaInd = patch[pos++];
    if (deltaInd !== 0) {
      throw new PatchError('Compressed VCDIFF window sections are not supported in browser mode.');
    }

    const dataLen = readVarInt();
    const instLen = readVarInt();
    readVarInt(); // addrLen

    let expectedAdler: number | null = null;
    if (winInd & VCD_ADLER32) {
      expectedAdler =
        ((patch[pos] << 24) |
          (patch[pos + 1] << 16) |
          (patch[pos + 2] << 8) |
          patch[pos + 3]) >>>
        0;
      pos += 4;
    }

    let dataPos = pos;
    let instPos = pos + dataLen;
    let addrPos = instPos + instLen;
    pos = deltaEnd;

    const readSectionVarInt = (pRef: { p: number }): number => {
      let val = 0;
      while (true) {
        const b = patch[pRef.p++];
        val = val * 128 + (b & 0x7f);
        if ((b & 0x80) === 0) return val;
      }
    };

    const targetWin = new Uint8Array(targetWinLen);
    let targetPos = 0;

    const near = [0, 0, 0, 0];
    const same = new Int32Array(3 * 256);
    let nextNearSlot = 0;

    const decodeAddr = (here: number, mode: number, addrRef: { p: number }): number => {
      let addr: number;
      if (mode === 0) {
        addr = readSectionVarInt(addrRef);
      } else if (mode === 1) {
        addr = here - readSectionVarInt(addrRef);
      } else if (mode >= 2 && mode <= 5) {
        addr = near[mode - 2] + readSectionVarInt(addrRef);
      } else {
        const m = mode - 6;
        addr = same[m * 256 + patch[addrRef.p++]];
      }
      near[nextNearSlot] = addr;
      nextNearSlot = (nextNearSlot + 1) & 3;
      same[(addr % (3 * 256))] = addr;
      return addr;
    };

    const instRef = { p: instPos };
    const addrRef = { p: addrPos };
    const instEnd = instPos + instLen;

    const execInst = (type: number, sizeArg: number, mode: number): void => {
      if (type === 0) return;
      const size = sizeArg === 0 ? readSectionVarInt(instRef) : sizeArg;
      if (type === 1) {
        // ADD
        targetWin.set(patch.subarray(dataPos, dataPos + size), targetPos);
        dataPos += size;
        targetPos += size;
      } else if (type === 2) {
        // RUN
        const byte = patch[dataPos++];
        targetWin.fill(byte, targetPos, targetPos + size);
        targetPos += size;
      } else if (type === 3) {
        // COPY
        const here = targetPos + srcSegLen;
        const addr = decodeAddr(here, mode, addrRef);
        if (addr < srcSegLen) {
          // Copy from source segment
          const srcBase = (winInd & VCD_SOURCE) ? rom : outChunks[outChunks.length - 1] ?? rom;
          const abs = srcSegPos + addr;
          targetWin.set(srcBase.subarray(abs, abs + size), targetPos);
          targetPos += size;
        } else {
          // Copy from target window (may overlap)
          let tIdx = addr - srcSegLen;
          for (let k = 0; k < size; k++) {
            targetWin[targetPos++] = targetWin[tIdx++];
          }
        }
      }
    };

    while (instRef.p < instEnd) {
      const code = patch[instRef.p++];
      const entry = DEFAULT_VCD_TABLE[code];
      if (!entry) throw new PatchError('Invalid VCDIFF instruction code.');
      execInst(entry[0], entry[1], entry[2]);
      execInst(entry[3], entry[4], entry[5]);
    }

    if (expectedAdler !== null) {
      checkedAdler = true;
      if (!ignoreChecksum && adler32(targetWin) !== expectedAdler) {
        throw new PatchError('xdelta output checksum (Adler-32) mismatch.');
      }
    }

    outChunks.push(targetWin);
  }

  const totalLen = outChunks.reduce((acc, c) => acc + c.length, 0);
  const output = new Uint8Array(totalLen);
  let off = 0;
  for (const chunk of outChunks) {
    output.set(chunk, off);
    off += chunk.length;
  }

  return {
    format: 'xdelta',
    checks: checkedAdler
      ? [{ label: 'Output (Adler-32)', outcome: ignoreChecksum ? 'skipped' : 'passed' }]
      : [],
    output,
  };
}

// ---------------------------------------------------------------------------
// JMP (Jay's Magic Patch)
// ---------------------------------------------------------------------------

function extractJmpExpectedCrc(text: string): number | null {
  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (/^version\s*=/i.test(trimmed)) {
      const m = trimmed.match(/\{([0-9a-fA-F]{8})\}/);
      if (m) return parseInt(m[1], 16) >>> 0;
    }
  }
  return null;
}

interface HexPatternByte {
  wildcard: boolean;
  value: number;
}

function parseHexPattern(hexStr: string, lineNo: number): HexPatternByte[] {
  const compact = hexStr.replace(/\s+/g, '');
  if (compact.length === 0 || compact.length % 2 !== 0) {
    throw new PatchError(`Invalid hex data in JMP patch (line ${lineNo}).`);
  }
  const out: HexPatternByte[] = new Array(compact.length / 2);
  for (let i = 0; i < compact.length; i += 2) {
    const pair = compact.slice(i, i + 2);
    if (pair === '??' || pair === '**') {
      out[i >> 1] = { wildcard: true, value: 0 };
    } else if (/^[0-9a-fA-F]{2}$/.test(pair)) {
      out[i >> 1] = { wildcard: false, value: parseInt(pair, 16) };
    } else {
      throw new PatchError(`Invalid hex byte "${pair}" in JMP patch (line ${lineNo}).`);
    }
  }
  return out;
}

function parseConcreteHex(hexStr: string, lineNo: number): Uint8Array {
  const compact = hexStr.replace(/\s+/g, '');
  if (compact.length === 0 || compact.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(compact)) {
    throw new PatchError(`Invalid hex bytes in JMP patch (line ${lineNo}).`);
  }
  const bytes = new Uint8Array(compact.length / 2);
  for (let i = 0; i < compact.length; i += 2) {
    bytes[i >> 1] = parseInt(compact.slice(i, i + 2), 16);
  }
  return bytes;
}

function findPatternIndex(haystack: Uint8Array, pattern: HexPatternByte[]): number {
  const pLen = pattern.length;
  if (pLen === 0 || pLen > haystack.length) return -1;
  // Find first non-wildcard byte for a fast scan
  let anchorIdx = -1;
  for (let i = 0; i < pLen; i++) {
    if (!pattern[i].wildcard) {
      anchorIdx = i;
      break;
    }
  }
  if (anchorIdx === -1) return 0;
  const anchorVal = pattern[anchorIdx].value;
  const limit = haystack.length - pLen;
  for (let pos = 0; pos <= limit; pos++) {
    if (haystack[pos + anchorIdx] !== anchorVal) continue;
    let matched = true;
    for (let j = 0; j < pLen; j++) {
      if (!pattern[j].wildcard && haystack[pos + j] !== pattern[j].value) {
        matched = false;
        break;
      }
    }
    if (matched) return pos;
  }
  return -1;
}

function applyJmp(patch: Uint8Array, rom: Uint8Array, ignoreChecksum: boolean): PatchReport {
  if (patch.length === 0) {
    throw new PatchError('Patch file is too small or corrupted.');
  }
  let text = new TextDecoder('utf-8').decode(patch);
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const expectedCrc = extractJmpExpectedCrc(text);
  const checks: PatchCheck[] = [];
  if (expectedCrc !== null) {
    if (!ignoreChecksum && crc32Bytes(rom) !== expectedCrc) {
      throw new PatchError('ROM is not compatible with this patch.');
    }
    checks.push({
      label: 'Source ROM (CRC32)',
      outcome: ignoreChecksum ? 'skipped' : 'passed',
    });
  }

  const out = new GrowableBuffer(rom);
  const lines = text.split(/\r?\n/);
  let pendingSearch: { pattern: HexPatternByte[]; lineNo: number } | null = null;
  let recordsApplied = 0;

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    let line = lines[idx];
    const commentPos = line.indexOf('#');
    if (commentPos !== -1) {
      line = line.slice(0, commentPos);
    }
    line = line.trim();
    if (!line) continue;

    // JMP header metadata (system=, game-title=, region=, version=, author=, notes=)
    if (/^[a-zA-Z][a-zA-Z0-9_-]*\s*=/.test(line)) {
      if (pendingSearch) {
        throw new PatchError(`Incomplete search/replace block in JMP patch (line ${pendingSearch.lineNo}).`);
      }
      continue;
    }

    const colonIdx = line.indexOf(':');
    if (colonIdx !== -1) {
      if (pendingSearch) {
        throw new PatchError(`Incomplete search/replace block in JMP patch (line ${pendingSearch.lineNo}).`);
      }
      const targetToken = line.slice(0, colonIdx).trim();
      const hexPayload = line.slice(colonIdx + 1).trim();
      if (/^append$/i.test(targetToken)) {
        const bytes = parseConcreteHex(hexPayload, lineNo);
        out.writeAt(out.length, bytes);
        recordsApplied++;
        continue;
      }
      const offsetHex = targetToken.replace(/^0x/i, '');
      if (!/^[0-9a-fA-F]+$/.test(offsetHex)) {
        throw new PatchError(`Invalid offset "${targetToken}" in JMP patch (line ${lineNo}).`);
      }
      const offset = parseInt(offsetHex, 16);
      if (!Number.isFinite(offset) || offset < 0) {
        throw new PatchError(`Invalid offset "${targetToken}" in JMP patch (line ${lineNo}).`);
      }
      const replacePattern = parseHexPattern(hexPayload, lineNo);
      const existing = out.readSlice(offset, replacePattern.length);
      const patched = new Uint8Array(replacePattern.length);
      for (let i = 0; i < replacePattern.length; i++) {
        patched[i] = replacePattern[i].wildcard
          ? (i < existing.length ? existing[i] : 0)
          : replacePattern[i].value;
      }
      out.writeAt(offset, patched);
      recordsApplied++;
      continue;
    }

    // Search & Replace pair: <FIND_HEX> on line A, <REPLACE_HEX> on line B
    const pattern = parseHexPattern(line, lineNo);
    if (!pendingSearch) {
      pendingSearch = { pattern, lineNo };
    } else {
      const searchPattern = pendingSearch.pattern;
      if (pattern.length !== searchPattern.length) {
        throw new PatchError(
          `Search/replace byte lengths do not match in JMP patch (lines ${pendingSearch.lineNo}–${lineNo}).`,
        );
      }
      const currentBytes = out.readSlice(0, out.length);
      const matchOffset = findPatternIndex(currentBytes, searchPattern);
      if (matchOffset === -1) {
        throw new PatchError(
          `Search pattern not found in ROM (JMP patch line ${pendingSearch.lineNo}).`,
        );
      }
      const patched = new Uint8Array(pattern.length);
      for (let i = 0; i < pattern.length; i++) {
        patched[i] = pattern[i].wildcard
          ? currentBytes[matchOffset + i]
          : pattern[i].value;
      }
      out.writeAt(matchOffset, patched);
      pendingSearch = null;
      recordsApplied++;
    }
  }

  if (pendingSearch) {
    throw new PatchError(
      `Incomplete search/replace block in JMP patch (line ${pendingSearch.lineNo}).`,
    );
  }
  if (recordsApplied === 0) {
    throw new PatchError('Not a valid JMP patch (no patch records found).');
  }

  return {
    format: 'JMP',
    checks,
    output: out.toUint8Array(),
  };
}

// ---------------------------------------------------------------------------
// Public Dispatcher
// ---------------------------------------------------------------------------

export async function applyRomPatch(
  romFile: File,
  patchFile: File,
  ignoreChecksum = false,
): Promise<PatchReport> {
  const ext = getExtension(patchFile.name);
  const patchBytes = new Uint8Array(await patchFile.arrayBuffer());
  const romBytes = new Uint8Array(await romFile.arrayBuffer());

  switch (ext) {
    case 'ips':
    case 'ips32':
      return applyIps(patchBytes, romBytes);
    case 'ebp':
      return applyIps(patchBytes, romBytes, 'EBP');
    case 'bps':
      return applyBps(patchBytes, romBytes, ignoreChecksum);
    case 'ups':
      return applyUps(patchBytes, romBytes, ignoreChecksum);
    case 'ppf':
      return applyPpf(patchBytes, romBytes, ignoreChecksum);
    case 'aps':
      return applyAps(patchBytes, romBytes, ignoreChecksum);
    case 'dps':
      return applyDps(patchBytes, romBytes, ignoreChecksum);
    case 'jmp':
      return applyJmp(patchBytes, romBytes, ignoreChecksum);
    case 'xdelta':
    case 'xdelta3':
    case 'xd':
    case 'vcdiff':
      return applyXdelta(patchBytes, romBytes, ignoreChecksum);
    default:
      throw new PatchError(`Unsupported patch format: .${ext}`);
  }
}
