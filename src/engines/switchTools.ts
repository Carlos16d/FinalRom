// Switch NSP (PFS0) / XCI (HFS0) Merger, ExeFS+RomFS Extractor (with BKTR Update support),
// ExeFS+RomFS -> NSP Packer, and Inspector.

import { Crc32, Sha256Digest } from './hasher';
import {
  aes128DecryptBlock,
  decryptNcaCtrRange,
  decryptNcaHeader,
  deriveKeyAreaKey,
  deriveTitleKek,
  encryptNca3Header,
  importAesCtrKey,
  parseProdKeysMap,
  ProdKeysMap,
  sha256Bytes,
} from './switchCrypto';
import type {
  SegmentSliceSpec,
  SlabEntrySpec,
  SwitchWorkerJob,
  SwitchWorkerResponse,
} from './switchWorker';

export interface SwitchContainerEntry {
  name: string;
  offset: number; // absolute offset in source File
  size: number;
}

export interface SwitchMergeResult {
  outputBlob: Blob;
  outputName: string;
  memberCount: number;
  sourceCount: number;
}

export interface SwitchFolderExportResult {
  outputBlob: Blob;
  outputName: string;
  entryCount: number;
  totalBytes: number;
  appliedUpdate: boolean;
  updateVersion?: number;
  displayVersion?: string;
}

export interface SwitchFolderPackResult {
  outputBlob: Blob;
  outputName: string;
  entryCount: number;
  totalBytes: number;
  mode: 'exefs-romfs' | 'pfs0';
}

export type SwitchSplitTarget = 'all' | 'base' | 'update' | 'dlc';

export interface SwitchSplitPackageInfo {
  id: string;
  kind: 'base' | 'update' | 'dlc';
  titleIdHex: string;
  version: number;
  title: string;
  outputName: string;
  totalBytes: number;
  memberCount: number;
}

export interface SwitchSplitOutputItem {
  outputBlob: Blob;
  outputName: string;
  kind: 'base' | 'update' | 'dlc';
  titleIdHex: string;
  version: number;
  memberCount: number;
}

export interface SwitchSplitResult {
  outputs: SwitchSplitOutputItem[];
  totalMembers: number;
}

function readU16LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8)) & 0xffff;
}

function readU32LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
}

function readU64LE(b: Uint8Array, off: number): number {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return Number(dv.getBigUint64(off, true));
}

function readU64LEBigInt(b: Uint8Array, off: number): bigint {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  return dv.getBigUint64(off, true);
}

function writeU16LE(b: Uint8Array, off: number, val: number): void {
  b[off] = val & 0xff;
  b[off + 1] = (val >>> 8) & 0xff;
}

function writeU32LE(b: Uint8Array, off: number, val: number): void {
  b[off] = val & 0xff;
  b[off + 1] = (val >>> 8) & 0xff;
  b[off + 2] = (val >>> 16) & 0xff;
  b[off + 3] = (val >>> 24) & 0xff;
}

function writeU64LE(b: Uint8Array, off: number, val: number | bigint): void {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  dv.setBigUint64(off, typeof val === 'bigint' ? val : BigInt(val), true);
}

function readCString(table: Uint8Array, offset: number): string {
  let end = offset;
  while (end < table.length && table[end] !== 0) end++;
  return new TextDecoder('utf-8').decode(table.subarray(offset, end));
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function alignUp(n: number, align: number): number {
  const rem = n % align;
  return rem === 0 ? n : n + (align - rem);
}

export async function readPfs0Entries(file: File): Promise<SwitchContainerEntry[]> {
  if (file.size < 0x10) throw new Error('File too small to be a PFS0/NSP container.');
  const hdr = new Uint8Array(await file.slice(0, 0x10).arrayBuffer());
  const magic = String.fromCharCode(hdr[0], hdr[1], hdr[2], hdr[3]);
  if (magic !== 'PFS0') throw new Error('Not a valid PFS0/NSP container (bad magic).');

  const fileCount = readU32LE(hdr, 0x04);
  const stringTableSize = readU32LE(hdr, 0x08);
  const entryTableSize = fileCount * 0x18;
  const stringTableOffset = 0x10 + entryTableSize;
  const dataRegionOffset = stringTableOffset + stringTableSize;

  const metaBuf = new Uint8Array(
    await file.slice(0x10, dataRegionOffset).arrayBuffer(),
  );
  const entryBytes = metaBuf.subarray(0, entryTableSize);
  const stringBytes = metaBuf.subarray(entryTableSize);

  const entries: SwitchContainerEntry[] = [];
  for (let i = 0; i < fileCount; i++) {
    const base = i * 0x18;
    const relOff = readU64LE(entryBytes, base);
    const size = readU64LE(entryBytes, base + 0x08);
    const nameOff = readU32LE(entryBytes, base + 0x10);
    entries.push({
      name: readCString(stringBytes, nameOff),
      offset: dataRegionOffset + relOff,
      size,
    });
  }
  return entries;
}

async function readHfs0Entries(
  file: File,
  startOffset: number,
): Promise<{ entries: SwitchContainerEntry[]; dataRegionOffset: number }> {
  const baseHdr = new Uint8Array(await file.slice(startOffset, startOffset + 16).arrayBuffer());
  const magic = String.fromCharCode(baseHdr[0], baseHdr[1], baseHdr[2], baseHdr[3]);
  if (magic !== 'HFS0') throw new Error('Invalid HFS0 magic.');

  const fileCount = readU32LE(baseHdr, 4);
  const stringTableSize = readU32LE(baseHdr, 8);
  const entryTableSize = fileCount * 64;
  const headerSize = 16 + entryTableSize + stringTableSize;
  const rest = new Uint8Array(
    await file.slice(startOffset + 16, startOffset + headerSize).arrayBuffer(),
  );
  const entryBytes = rest.subarray(0, entryTableSize);
  const stringBytes = rest.subarray(entryTableSize);
  const dataRegionOffset = startOffset + headerSize;

  const entries: SwitchContainerEntry[] = [];
  for (let i = 0; i < fileCount; i++) {
    const base = i * 64;
    const relOff = readU64LE(entryBytes, base);
    const size = readU64LE(entryBytes, base + 8);
    const nameOff = readU32LE(entryBytes, base + 16);
    entries.push({
      name: readCString(stringBytes, nameOff),
      offset: dataRegionOffset + relOff,
      size,
    });
  }
  return { entries, dataRegionOffset };
}

export async function readXciEntries(file: File): Promise<SwitchContainerEntry[]> {
  let headOffset = -1;
  const m100 = new Uint8Array(await file.slice(0x100, 0x104).arrayBuffer());
  if (String.fromCharCode(...m100) === 'HEAD') {
    headOffset = 0x100;
  } else {
    const m1100 = new Uint8Array(await file.slice(0x1100, 0x1104).arrayBuffer());
    if (String.fromCharCode(...m1100) === 'HEAD') headOffset = 0x1100;
  }
  if (headOffset === -1) {
    throw new Error('Not a valid XCI container (bad header magic).');
  }
  const offBuf = new Uint8Array(await file.slice(headOffset + 0x30, headOffset + 0x38).arrayBuffer());
  const hfs0Offset = readU64LE(offBuf, 0);
  const root = await readHfs0Entries(file, hfs0Offset);
  const secure = root.entries.find((e) => e.name === 'secure');
  if (!secure) throw new Error('Secure partition not found in XCI.');
  const secureHfs0 = await readHfs0Entries(file, secure.offset);
  return secureHfs0.entries;
}

function buildAlignedPfs0Header(
  members: Array<{ name: string; size: number }>,
): Uint8Array {
  const enc = new TextEncoder();
  const encodedNames: Uint8Array[] = [];
  const nameOffsets: number[] = [];
  let stringLen = 0;
  for (const m of members) {
    nameOffsets.push(stringLen);
    const b = enc.encode(m.name);
    encodedNames.push(b);
    stringLen += b.length + 1;
  }

  const unpaddedHeader = 0x10 + members.length * 0x18 + stringLen;
  const rem = unpaddedHeader % 0x20;
  const alignPadding = rem === 0 ? 0x20 : 0x20 - rem;
  const stringTableSize = stringLen + alignPadding;
  const headerTotal = 0x10 + members.length * 0x18 + stringTableSize;
  const headerBuf = new Uint8Array(headerTotal);

  headerBuf[0] = 0x50;
  headerBuf[1] = 0x46;
  headerBuf[2] = 0x53;
  headerBuf[3] = 0x30; // PFS0
  writeU32LE(headerBuf, 0x04, members.length);
  writeU32LE(headerBuf, 0x08, stringTableSize);
  writeU32LE(headerBuf, 0x0c, 0);

  let runningOffset = 0;
  for (let i = 0; i < members.length; i++) {
    const base = 0x10 + i * 0x18;
    writeU64LE(headerBuf, base + 0x00, runningOffset);
    writeU64LE(headerBuf, base + 0x08, members[i].size);
    writeU32LE(headerBuf, base + 0x10, nameOffsets[i]);
    writeU32LE(headerBuf, base + 0x14, 0);
    runningOffset += members[i].size;
  }

  let strPos = 0x10 + members.length * 0x18;
  for (const b of encodedNames) {
    headerBuf.set(b, strPos);
    strPos += b.length + 1;
  }

  return headerBuf;
}

export async function mergeSwitchPackages(
  files: File[],
  onProgress?: (msg: string, fraction: number) => void,
  signal?: AbortSignal,
): Promise<SwitchMergeResult> {
  if (files.length < 2) {
    throw new Error('Merging needs at least two NSP/XCI inputs.');
  }

  const seenNames = new Set<string>();
  const members: Array<{ name: string; file: File; offset: number; size: number }> = [];

  for (let i = 0; i < files.length; i++) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const file = files[i];
    onProgress?.(`Reading ${file.name}`, (i / files.length) * 0.5);
    const isXci = file.name.toLowerCase().endsWith('.xci');
    const entries = isXci ? await readXciEntries(file) : await readPfs0Entries(file);
    for (const entry of entries) {
      if (seenNames.has(entry.name)) continue;
      seenNames.add(entry.name);
      members.push({ name: entry.name, file, offset: entry.offset, size: entry.size });
    }
  }

  onProgress?.('Building merged PFS0 header...', 0.75);
  const headerBuf = buildAlignedPfs0Header(members);

  const blobParts: BlobPart[] = [headerBuf.buffer as ArrayBuffer];
  for (let i = 0; i < members.length; i++) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const m = members[i];
    blobParts.push(m.file.slice(m.offset, m.offset + m.size));
    onProgress?.(`Assembling ${m.name}`, 0.75 + ((i + 1) / members.length) * 0.25);
  }

  const baseFile = files[0].name;
  const dot = baseFile.lastIndexOf('.');
  const stem = dot === -1 ? baseFile : baseFile.slice(0, dot);

  return {
    outputBlob: new Blob(blobParts, { type: 'application/octet-stream' }),
    outputName: `${stem}-merged.nsp`,
    memberCount: members.length,
    sourceCount: files.length,
  };
}

// ---------------------------------------------------------------------------
// NCA3 + ExeFS (PFS0) + RomFS (IVFC) + BKTR Update Reader
// ---------------------------------------------------------------------------

interface NcaSectionInfo {
  index: number;
  startOffset: number;
  endOffset: number;
  fsType: number; // 0 = RomFS, 1 = PFS0
  hashType: number; // 2 = HierarchicalSha256, 3 = HierarchicalIntegrity (IVFC)
  encryptionType: number; // 1 = None, 3 = AesCtr, 4 = AesCtrEx (BKTR)
  pfs0Offset: number;
  pfs0Size: number;
  ivfcRelOffset: number;
  ivfcDataSize: number;
  indirectOffset: number;
  indirectSize: number;
  aesCtrExOffset: number;
  aesCtrExSize: number;
  upperNonce8: Uint8Array;
}

interface ParsedNcaInfo {
  file: File;
  ncaFileStart: number;
  ncaSize: number;
  contentType: number;
  titleIdHex: string;
  rawCtrKey: Uint8Array | null;
  ctrKey: CryptoKey | null;
  exefsSection: NcaSectionInfo | null;
  romfsSection: NcaSectionInfo | null;
  isUpdateBktr: boolean;
}

function parseNcaSection(header: Uint8Array, i: number): NcaSectionInfo | null {
  const tblOff = 0x240 + i * 16;
  const startSec = readU32LE(header, tblOff);
  const endSec = readU32LE(header, tblOff + 4);
  if (startSec === 0 && endSec === 0) return null;

  const fsHdr = header.subarray(0x400 + i * 0x200, 0x400 + (i + 1) * 0x200);
  const fsType = fsHdr[0x02];
  const hashType = fsHdr[0x03];
  const encryptionType = fsHdr[0x04];

  let pfs0Offset = 0;
  let pfs0Size = 0;
  let ivfcRelOffset = 0;
  let ivfcDataSize = 0;

  if (fsType === 1 && hashType === 2) {
    // HierarchicalSha256 (ExeFS)
    pfs0Offset = readU64LE(fsHdr, 0x40);
    pfs0Size = readU64LE(fsHdr, 0x48);
  } else if (fsType === 0 && hashType === 3) {
    // HierarchicalIntegrity (IVFC / RomFS)
    const numLevels = readU32LE(fsHdr, 0x14);
    const dataLevelIdx = Math.max(0, Math.min(5, numLevels - 2));
    const lvlOff = 0x18 + dataLevelIdx * 0x18;
    ivfcRelOffset = readU64LE(fsHdr, lvlOff);
    ivfcDataSize = readU64LE(fsHdr, lvlOff + 8);
  }

  const indirectOffset = readU64LE(fsHdr, 0x100);
  const indirectSize = readU64LE(fsHdr, 0x108);
  const aesCtrExOffset = readU64LE(fsHdr, 0x120);
  const aesCtrExSize = readU64LE(fsHdr, 0x128);
  const upperNonce8 = fsHdr.slice(0x140, 0x148);

  return {
    index: i,
    startOffset: startSec * 0x200,
    endOffset: endSec * 0x200,
    fsType,
    hashType,
    encryptionType,
    pfs0Offset,
    pfs0Size,
    ivfcRelOffset,
    ivfcDataSize,
    indirectOffset,
    indirectSize,
    aesCtrExOffset,
    aesCtrExSize,
    upperNonce8,
  };
}

async function parseSwitchNca(
  file: File,
  ncaFileStart: number,
  ncaSize: number,
  prodKeys: ProdKeysMap,
  headerKey: Uint8Array,
  ticketMap: Map<string, Uint8Array>,
): Promise<ParsedNcaInfo | null> {
  if (ncaSize < 0xc00) return null;
  const rawHeader = new Uint8Array(
    await file.slice(ncaFileStart, ncaFileStart + 0xc00).arrayBuffer(),
  );
  const header = decryptNcaHeader(rawHeader, headerKey);
  const contentType = header[0x205];
  if (contentType !== 0 && contentType !== 1 && contentType !== 2) return null; // Program (0), Meta (1), Control (2) NCAs

  const kaekIndex = header[0x207];
  const titleIdHex = readU64LEBigInt(header, 0x210).toString(16).padStart(16, '0');
  const masterKeyIdx = Math.max(0, Math.max(header[0x206], header[0x220]) - 1);
  const rightsId = header.subarray(0x230, 0x240);
  const hasRightsId = rightsId.some((b) => b !== 0);

  let exefsSection: NcaSectionInfo | null = null;
  let romfsSection: NcaSectionInfo | null = null;
  for (let i = 0; i < 4; i++) {
    const sec = parseNcaSection(header, i);
    if (!sec) continue;
    if (sec.fsType === 1 && sec.hashType === 2 && !exefsSection) exefsSection = sec;
    else if (sec.fsType === 0 && sec.hashType === 3 && !romfsSection) romfsSection = sec;
  }

  const needsCrypto =
    (exefsSection && exefsSection.encryptionType !== 1) ||
    (romfsSection && romfsSection.encryptionType !== 1);

  let rawCtrKey: Uint8Array | null = null;
  if (needsCrypto) {
    if (hasRightsId) {
      const rightsHex = bytesToHex(rightsId);
      const encTitleKey = ticketMap.get(rightsHex);
      if (!encTitleKey) {
        if (contentType === 1 || contentType === 2) return null;
        throw new Error(
          `Missing .tik ticket for title rights ID ${rightsHex}. Make sure the full NSP is provided.`,
        );
      }
      const titleKek = deriveTitleKek(prodKeys, masterKeyIdx);
      rawCtrKey = aes128DecryptBlock(titleKek, encTitleKey);
    } else {
      const kaek = deriveKeyAreaKey(prodKeys, kaekIndex, masterKeyIdx);
      const encKeyArea2 = header.subarray(0x320, 0x330);
      rawCtrKey = aes128DecryptBlock(kaek, encKeyArea2);
    }
  }

  const ctrKey = needsCrypto && rawCtrKey ? await importAesCtrKey(rawCtrKey) : null;

  return {
    file,
    ncaFileStart,
    ncaSize,
    contentType,
    titleIdHex,
    rawCtrKey: needsCrypto ? rawCtrKey : null,
    ctrKey,
    exefsSection,
    romfsSection,
    isUpdateBktr:
      romfsSection?.encryptionType === 4 || (romfsSection?.indirectSize ?? 0) >= 0x4000,
  };
}

async function readNcaSectionSlice(
  nca: ParsedNcaInfo,
  sec: NcaSectionInfo,
  relOffsetInSec: number,
  length: number,
  generationOverride?: number,
): Promise<Uint8Array> {
  if (length <= 0) return new Uint8Array(0);
  const relInNca = sec.startOffset + relOffsetInSec;
  if (sec.encryptionType === 1 || !nca.ctrKey) {
    const abs = nca.ncaFileStart + relInNca;
    return new Uint8Array(await nca.file.slice(abs, abs + length).arrayBuffer());
  }
  return decryptNcaCtrRange(
    nca.file,
    nca.ncaFileStart,
    nca.ctrKey,
    sec.upperNonce8,
    relInNca,
    length,
    generationOverride,
  );
}

interface IndirectBucketEntry {
  virtualOffset: number;
  physicalOffset: number;
  isPatch: boolean;
}

interface AesCtrExBucketEntry {
  offset: number;
  generation: number;
}

interface BktrBucket<T> {
  startOffset: number;
  entries: T[];
}

async function parseBktrIndirectBuckets(
  nca: ParsedNcaInfo,
  sec: NcaSectionInfo,
): Promise<BktrBucket<IndirectBucketEntry>[]> {
  if (sec.indirectSize < 0x4000) return [];
  const tableBytes = await readNcaSectionSlice(nca, sec, sec.indirectOffset, sec.indirectSize);
  const bucketCount = readU32LE(tableBytes, 0x04);
  const bucketStarts: number[] = [];
  for (let i = 0; i < bucketCount; i++) {
    bucketStarts.push(readU64LE(tableBytes, 0x10 + i * 8));
  }
  const buckets: BktrBucket<IndirectBucketEntry>[] = [];
  for (let b = 0; b < bucketCount; b++) {
    const base = 0x4000 + b * 0x4000;
    if (base + 16 > tableBytes.length) break;
    const count = readU32LE(tableBytes, base + 4);
    const entries: IndirectBucketEntry[] = [];
    for (let e = 0; e < count; e++) {
      const eOff = base + 16 + e * 20;
      if (eOff + 20 > tableBytes.length) break;
      entries.push({
        virtualOffset: readU64LE(tableBytes, eOff),
        physicalOffset: readU64LE(tableBytes, eOff + 8),
        isPatch: readU32LE(tableBytes, eOff + 16) !== 0,
      });
    }
    buckets.push({ startOffset: bucketStarts[b] ?? 0, entries });
  }
  return buckets;
}

async function parseBktrAesCtrExBuckets(
  nca: ParsedNcaInfo,
  sec: NcaSectionInfo,
): Promise<BktrBucket<AesCtrExBucketEntry>[]> {
  if (sec.aesCtrExSize < 0x4000) return [];
  const tableBytes = await readNcaSectionSlice(nca, sec, sec.aesCtrExOffset, sec.aesCtrExSize);
  const bucketCount = readU32LE(tableBytes, 0x04);
  const bucketStarts: number[] = [];
  for (let i = 0; i < bucketCount; i++) {
    bucketStarts.push(readU64LE(tableBytes, 0x10 + i * 8));
  }
  const buckets: BktrBucket<AesCtrExBucketEntry>[] = [];
  for (let b = 0; b < bucketCount; b++) {
    const base = 0x4000 + b * 0x4000;
    if (base + 16 > tableBytes.length) break;
    const count = readU32LE(tableBytes, base + 4);
    const entries: AesCtrExBucketEntry[] = [];
    for (let e = 0; e < count; e++) {
      const eOff = base + 16 + e * 16;
      if (eOff + 16 > tableBytes.length) break;
      entries.push({
        offset: readU64LE(tableBytes, eOff),
        generation: readU32LE(tableBytes, eOff + 12),
      });
    }
    buckets.push({ startOffset: bucketStarts[b] ?? 0, entries });
  }
  return buckets;
}

function findInBucketTree<T>(
  buckets: BktrBucket<T>[],
  getOffset: (item: T) => number,
  targetOffset: number,
): { entry: T; nextOffset: number } | null {
  if (buckets.length === 0) return null;
  let bIdx = 0;
  for (let i = 0; i < buckets.length; i++) {
    if (buckets[i].startOffset <= targetOffset) bIdx = i;
    else break;
  }
  const bucket = buckets[bIdx];
  const entries = bucket.entries;
  if (entries.length === 0) return null;

  let lo = 0;
  let hi = entries.length - 1;
  let found = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (getOffset(entries[mid]) <= targetOffset) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  let nextOffset = Number.MAX_SAFE_INTEGER;
  if (found + 1 < entries.length) {
    nextOffset = getOffset(entries[found + 1]);
  } else if (bIdx + 1 < buckets.length && buckets[bIdx + 1].entries.length > 0) {
    nextOffset = getOffset(buckets[bIdx + 1].entries[0]);
  }
  return { entry: entries[found], nextOffset };
}

type RomfsRangeReader = (romfsOffset: number, length: number) => Promise<Uint8Array>;

function createRomfsReader(
  baseNca: ParsedNcaInfo | null,
  updateNca: ParsedNcaInfo | null,
  indirectBuckets: BktrBucket<IndirectBucketEntry>[],
  ctrExBuckets: BktrBucket<AesCtrExBucketEntry>[],
): RomfsRangeReader {
  if (!updateNca || !updateNca.isUpdateBktr || !updateNca.romfsSection) {
    const nca = updateNca ?? baseNca!;
    const sec = nca.romfsSection!;
    return async (romfsOffset: number, length: number) =>
      readNcaSectionSlice(nca, sec, sec.ivfcRelOffset + romfsOffset, length);
  }

  if (!baseNca || !baseNca.romfsSection) {
    throw new Error('Update NCA requires the Base game NSP/XCI to extract RomFS.');
  }

  const baseSec = baseNca.romfsSection;
  const updSec = updateNca.romfsSection;
  const updRomfsBase = updSec.ivfcRelOffset;

  return async (romfsOffset: number, length: number) => {
    const out = new Uint8Array(length);
    let pos = 0;
    while (pos < length) {
      const curVirt = updRomfsBase + romfsOffset + pos;
      const ind = findInBucketTree(indirectBuckets, (e) => e.virtualOffset, curVirt);
      if (!ind) {
        const chunk = await readNcaSectionSlice(
          baseNca,
          baseSec,
          baseSec.ivfcRelOffset + romfsOffset + pos,
          length - pos,
        );
        out.set(chunk, pos);
        break;
      }
      const delta = curVirt - ind.entry.virtualOffset;
      const avail = Math.min(length - pos, ind.nextOffset - curVirt);
      if (avail <= 0) break;
      if (!ind.entry.isPatch) {
        const chunk = await readNcaSectionSlice(
          baseNca,
          baseSec,
          ind.entry.physicalOffset + delta,
          avail,
        );
        if (chunk.length === 0) break;
        out.set(chunk, pos);
        pos += chunk.length;
      } else {
        const secRel = ind.entry.physicalOffset + delta;
        const genHit = findInBucketTree(ctrExBuckets, (e) => e.offset, secRel);
        const subLen = genHit ? Math.min(avail, genHit.nextOffset - secRel) : avail;
        if (subLen <= 0) break;
        const generation = genHit ? genHit.entry.generation : 0;
        const chunk = await readNcaSectionSlice(
          updateNca,
          updSec,
          secRel,
          subLen,
          generation,
        );
        if (chunk.length === 0) break;
        out.set(chunk, pos);
        pos += chunk.length;
      }
    }
    return out;
  };
}

// ---------------------------------------------------------------------------
// Multi-Core Switch Worker Pool (fast parallel decrypt/CRC32/SHA-256)
// ---------------------------------------------------------------------------

class SwitchWorkerPool {
  private workers: Worker[] = [];
  private busy: boolean[] = [];
  private queue: Array<{
    job: SwitchWorkerJob;
    transfer: Transferable[];
    resolve: (res: SwitchWorkerResponse) => void;
    reject: (err: Error) => void;
  }> = [];
  private inflight = new Map<
    number,
    { workerIdx: number; resolve: (res: SwitchWorkerResponse) => void; reject: (err: Error) => void }
  >();
  private nextJobId = 1;
  private terminated = false;

  constructor(count: number) {
    for (let i = 0; i < count; i++) {
      const w = new Worker(new URL('./switchWorker.ts', import.meta.url), { type: 'module' });
      w.onmessage = (ev: MessageEvent<SwitchWorkerResponse>) => {
        const res = ev.data;
        const entry = this.inflight.get(res.jobId);
        if (!entry) return;
        this.inflight.delete(res.jobId);
        this.busy[entry.workerIdx] = false;
        if (res.kind === 'error') {
          entry.reject(new Error(res.message));
        } else {
          entry.resolve(res);
        }
        this.pump();
      };
      w.onerror = (err) => {
        const msg = err instanceof ErrorEvent ? err.message : 'Switch worker error';
        for (const [id, entry] of this.inflight) {
          if (entry.workerIdx === i) {
            this.inflight.delete(id);
            entry.reject(new Error(msg));
          }
        }
        this.busy[i] = false;
        this.pump();
      };
      this.workers.push(w);
      this.busy.push(false);
    }
  }

  get size(): number {
    return this.workers.length;
  }

  private pump(): void {
    if (this.terminated) return;
    for (let i = 0; i < this.workers.length; i++) {
      if (this.busy[i] || this.queue.length === 0) continue;
      const item = this.queue.shift()!;
      this.busy[i] = true;
      this.inflight.set(item.job.jobId, {
        workerIdx: i,
        resolve: item.resolve,
        reject: item.reject,
      });
      this.workers[i].postMessage(item.job, item.transfer);
    }
  }

  run(job: SwitchWorkerJob, transfer: Transferable[] = []): Promise<SwitchWorkerResponse> {
    if (this.terminated) {
      return Promise.reject(new DOMException('Cancelled', 'AbortError'));
    }
    job.jobId = this.nextJobId++;
    return new Promise((resolve, reject) => {
      this.queue.push({ job, transfer, resolve, reject });
      this.pump();
    });
  }

  terminate(): void {
    if (this.terminated) return;
    this.terminated = true;
    for (const w of this.workers) w.terminate();
    this.workers = [];
    for (const q of this.queue) q.reject(new DOMException('Cancelled', 'AbortError'));
    this.queue = [];
    for (const entry of this.inflight.values()) {
      entry.reject(new DOMException('Cancelled', 'AbortError'));
    }
    this.inflight.clear();
  }
}

function getDesiredWorkerCount(): number {
  const hc = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  return Math.max(2, Math.min(4, hc));
}

function buildZipLfh(nameBytes: Uint8Array, size: number, crcVal: number, zip64: boolean): Uint8Array<ArrayBuffer> {
  const MAX_U32 = 0xffffffff;
  const extraLen = zip64 ? 20 : 0;
  const lfh = new Uint8Array(30 + nameBytes.length + extraLen);
  writeU32LE(lfh, 0, 0x04034b50);
  writeU16LE(lfh, 4, zip64 ? 45 : 20);
  writeU16LE(lfh, 6, 0x0800);
  writeU16LE(lfh, 8, 0);
  writeU32LE(lfh, 14, crcVal);
  writeU32LE(lfh, 18, zip64 ? MAX_U32 : size);
  writeU32LE(lfh, 22, zip64 ? MAX_U32 : size);
  writeU16LE(lfh, 26, nameBytes.length);
  writeU16LE(lfh, 28, extraLen);
  lfh.set(nameBytes, 30);
  if (zip64) {
    const ex = 30 + nameBytes.length;
    writeU16LE(lfh, ex, 0x0001);
    writeU16LE(lfh, ex + 2, 16);
    writeU64LE(lfh, ex + 4, size);
    writeU64LE(lfh, ex + 12, size);
  }
  return lfh;
}

function resolveRomfsSegments(
  romfsOffset: number,
  length: number,
  baseNca: ParsedNcaInfo | null,
  updateNca: ParsedNcaInfo | null,
  indirectBuckets: BktrBucket<IndirectBucketEntry>[],
  ctrExBuckets: BktrBucket<AesCtrExBucketEntry>[],
): SegmentSliceSpec[] {
  if (length <= 0) return [];
  if (!updateNca || !updateNca.isUpdateBktr || !updateNca.romfsSection) {
    const nca = updateNca ?? baseNca!;
    const sec = nca.romfsSection!;
    return [
      {
        file: nca.file,
        ncaFileStart: nca.ncaFileStart,
        rawKey16: sec.encryptionType === 1 ? null : nca.rawCtrKey,
        upperNonce8: sec.upperNonce8,
        relInNca: sec.startOffset + sec.ivfcRelOffset + romfsOffset,
        length,
      },
    ];
  }

  const baseSec = baseNca!.romfsSection!;
  const updSec = updateNca.romfsSection;
  const updRomfsBase = updSec.ivfcRelOffset;
  const segs: SegmentSliceSpec[] = [];
  let pos = 0;

  while (pos < length) {
    const curVirt = updRomfsBase + romfsOffset + pos;
    const ind = findInBucketTree(indirectBuckets, (e) => e.virtualOffset, curVirt);
    if (!ind) {
      const rem = length - pos;
      segs.push({
        file: baseNca!.file,
        ncaFileStart: baseNca!.ncaFileStart,
        rawKey16: baseSec.encryptionType === 1 ? null : baseNca!.rawCtrKey,
        upperNonce8: baseSec.upperNonce8,
        relInNca: baseSec.startOffset + baseSec.ivfcRelOffset + romfsOffset + pos,
        length: rem,
      });
      break;
    }
    const delta = curVirt - ind.entry.virtualOffset;
    const avail = Math.min(length - pos, ind.nextOffset - curVirt);
    if (avail <= 0) break;
    if (!ind.entry.isPatch) {
      segs.push({
        file: baseNca!.file,
        ncaFileStart: baseNca!.ncaFileStart,
        rawKey16: baseSec.encryptionType === 1 ? null : baseNca!.rawCtrKey,
        upperNonce8: baseSec.upperNonce8,
        relInNca: baseSec.startOffset + ind.entry.physicalOffset + delta,
        length: avail,
      });
      pos += avail;
    } else {
      const secRel = ind.entry.physicalOffset + delta;
      const genHit = findInBucketTree(ctrExBuckets, (e) => e.offset, secRel);
      const subLen = genHit ? Math.min(avail, genHit.nextOffset - secRel) : avail;
      if (subLen <= 0) break;
      const generation = genHit ? genHit.entry.generation : 0;
      segs.push({
        file: updateNca.file,
        ncaFileStart: updateNca.ncaFileStart,
        rawKey16: updSec.encryptionType === 1 ? null : updateNca.rawCtrKey,
        upperNonce8: updSec.upperNonce8,
        generation,
        relInNca: updSec.startOffset + secRel,
        length: subLen,
      });
      pos += subLen;
    }
  }
  return segs;
}

/**
 * Extracts ExeFS (`exefs/...`) and RomFS (`romfs/...`) from a Base .nsp/.xci
 * (with optional Update .nsp BKTR patch applied!) into a fast STORE ZIP64 archive.
 */
export async function extractSwitchExeFsRomFsZip(
  files: File[],
  prodKeysText: string,
  onProgress?: (msg: string, fraction: number) => void,
  signal?: AbortSignal,
  extractTarget: 'both' | 'exefs' | 'romfs' | 'nca' = 'both',
): Promise<SwitchFolderExportResult> {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
  if (files.length === 0) throw new Error('No Switch NSP/XCI files provided.');
  const wantNca = extractTarget === 'nca';
  const wantExefs = !wantNca && extractTarget !== 'romfs';
  const wantRomfs = !wantNca && extractTarget !== 'exefs';

  const baseName = files[0].name;
  const dot = baseName.lastIndexOf('.');
  const stem = dot === -1 ? baseName : baseName.slice(0, dot);

  interface PlannedZipEntry {
    archivePath: string;
    size: number;
    segments: SegmentSliceSpec[];
  }
  const plannedEntries: PlannedZipEntry[] = [];
  let updateNca: ParsedNcaInfo | null = null;
  let bestUpdVer = -1;
  let displayVersion = '';

  if (wantNca) {
    onProgress?.('Listing container entries...', 0.05);
    const ncaMap = new Map<string, PlannedZipEntry>();
    const ZERO8 = new Uint8Array(8);
    for (const file of files) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      const isXci = file.name.toLowerCase().endsWith('.xci');
      const entries = isXci ? await readXciEntries(file) : await readPfs0Entries(file);
      for (const e of entries) {
        const clean = e.name.replace(/\\/g, '/');
        const slash = clean.lastIndexOf('/');
        const leaf = slash >= 0 ? clean.slice(slash + 1) : clean;
        if (!leaf) continue;
        ncaMap.set(leaf.toLowerCase(), {
          archivePath: leaf,
          size: e.size,
          segments:
            e.size > 0
              ? [
                  {
                    file,
                    ncaFileStart: 0,
                    rawKey16: null,
                    upperNonce8: ZERO8,
                    relInNca: e.offset,
                    length: e.size,
                  },
                ]
              : [],
        });
      }
    }
    plannedEntries.push(...ncaMap.values());
    if (plannedEntries.length === 0) {
      throw new Error('No files found inside the selected Switch NSP/XCI.');
    }
  } else {
  const prodKeys = parseProdKeysMap(prodKeysText);
  const headerKey = prodKeys.get('header_key');
  if (!headerKey || headerKey.length < 32) {
    throw new Error('header_key missing or invalid in prod.keys.');
  }

  onProgress?.('Scanning containers & tickets...', 0.04);

  const ticketMap = new Map<string, Uint8Array>();
  const ncaRefs: Array<{ file: File; offset: number; size: number; name: string }> = [];

  for (const file of files) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const isXci = file.name.toLowerCase().endsWith('.xci');
    const entries = isXci ? await readXciEntries(file) : await readPfs0Entries(file);

    for (const e of entries) {
      const lower = e.name.toLowerCase();
      if (lower.endsWith('.tik') && e.size >= 0x2c0) {
        const tikBuf = new Uint8Array(await file.slice(e.offset, e.offset + 0x2c0).arrayBuffer());
        const rightsHex = bytesToHex(tikBuf.subarray(0x2a0, 0x2b0));
        ticketMap.set(rightsHex, tikBuf.slice(0x180, 0x190));
      } else if (lower.endsWith('.nca')) {
        ncaRefs.push({ file, offset: e.offset, size: e.size, name: e.name });
      }
    }
  }

  const programNcas: ParsedNcaInfo[] = [];
  const controlNcas: ParsedNcaInfo[] = [];
  const metaNcas: ParsedNcaInfo[] = [];
  const ncaByLowerName = new Map<string, ParsedNcaInfo>();
  for (const ref of ncaRefs) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const parsed = await parseSwitchNca(
      ref.file,
      ref.offset,
      ref.size,
      prodKeys,
      headerKey,
      ticketMap,
    );
    if (!parsed) continue;
    ncaByLowerName.set(ref.name.toLowerCase(), parsed);
    if (parsed.contentType === 0) programNcas.push(parsed);
    else if (parsed.contentType === 1) metaNcas.push(parsed);
    else if (parsed.contentType === 2 && parsed.romfsSection) controlNcas.push(parsed);
  }

  if (programNcas.length === 0) {
    throw new Error('No Program NCA found inside the selected NSP/XCI files.');
  }

  let cnmtBaseProg: ParsedNcaInfo | null = null;
  let cnmtBaseCtrl: ParsedNcaInfo | null = null;
  let cnmtUpdProg: ParsedNcaInfo | null = null;
  let cnmtUpdCtrl: ParsedNcaInfo | null = null;

  for (const m of metaNcas) {
    if (!m.exefsSection) continue;
    try {
      const pfsSec = m.exefsSection;
      const pfsPrefix = await readNcaSectionSlice(m, pfsSec, pfsSec.pfs0Offset, 0x10);
      if (String.fromCharCode(pfsPrefix[0], pfsPrefix[1], pfsPrefix[2], pfsPrefix[3]) !== 'PFS0') continue;
      const fCount = readU32LE(pfsPrefix, 4);
      const strSize = readU32LE(pfsPrefix, 8);
      const tblSize = fCount * 0x18 + strSize;
      const tbl = await readNcaSectionSlice(m, pfsSec, pfsSec.pfs0Offset + 0x10, tblSize);
      const strBytes = tbl.subarray(fCount * 0x18);
      const dataBase = pfsSec.pfs0Offset + 0x10 + tblSize;
      let cnmtBytes: Uint8Array | null = null;
      for (let i = 0; i < fCount; i++) {
        const fOff = readU64LE(tbl, i * 0x18);
        const fSz = readU64LE(tbl, i * 0x18 + 8);
        const nOff = readU32LE(tbl, i * 0x18 + 16);
        const fn = readCString(strBytes, nOff);
        if (fn.toLowerCase().endsWith('.cnmt') && fSz >= 0x20) {
          cnmtBytes = await readNcaSectionSlice(m, pfsSec, dataBase + fOff, fSz);
          break;
        }
      }
      if (!cnmtBytes || cnmtBytes.length < 0x20) continue;

      const tid = readU64LEBigInt(cnmtBytes, 0x00);
      const ver = readU32LE(cnmtBytes, 0x08);
      const rawType = cnmtBytes[0x0c];
      const extSize = readU16LE(cnmtBytes, 0x0e);
      const cnt = readU16LE(cnmtBytes, 0x10);
      const kind = classifyCnmtKind(rawType, tid);
      if (kind !== 'base' && kind !== 'update') continue;

      let foundProg: ParsedNcaInfo | null = null;
      let foundCtrl: ParsedNcaInfo | null = null;
      const tblOff = 0x20 + extSize;
      for (let c = 0; c < cnt; c++) {
        const recOff = tblOff + c * 0x38;
        if (recOff + 0x38 > cnmtBytes.length) break;
        const cid = bytesToHex(cnmtBytes.subarray(recOff + 0x20, recOff + 0x30));
        const recType = cnmtBytes[recOff + 0x36];
        const hit = ncaByLowerName.get(`${cid}.nca`);
        if (!hit) continue;
        if (recType === 1 && !foundProg) foundProg = hit;
        else if (recType === 3 && !foundCtrl) foundCtrl = hit;
      }
      if (kind === 'base' && foundProg && !cnmtBaseProg) {
        cnmtBaseProg = foundProg;
        cnmtBaseCtrl = foundCtrl;
      } else if (kind === 'update' && foundProg && ver >= bestUpdVer) {
        bestUpdVer = ver;
        cnmtUpdProg = foundProg;
        cnmtUpdCtrl = foundCtrl;
      }
    } catch {
      // Ignore optional .cnmt parse issues and fall back to NCA headers
    }
  }

  let baseNca: ParsedNcaInfo | null = cnmtBaseProg;
  updateNca = cnmtUpdProg;
  for (const n of programNcas) {
    const looksPatch = n.isUpdateBktr || n.titleIdHex.endsWith('800');
    if (!looksPatch && !baseNca) baseNca = n;
    else if (looksPatch) {
      const matchesBase = !baseNca || n.titleIdHex.slice(0, 13) === baseNca.titleIdHex.slice(0, 13);
      if (!updateNca || (!cnmtUpdProg && matchesBase && (n.isUpdateBktr || !updateNca.isUpdateBktr))) {
        updateNca = n;
      }
    }
  }
  if (baseNca === updateNca) baseNca = null;
  if (!baseNca && updateNca) {
    baseNca = programNcas.find((n) => n !== updateNca) ?? null;
  }
  if (updateNca?.isUpdateBktr && !baseNca) {
    throw new Error(
      'Only an Update NCA was detected. Please include the Base game NSP/XCI along with the Update NSP.',
    );
  }

  const activeExeFsNca = updateNca?.exefsSection ? updateNca : baseNca!;

  // 1. Plan ExeFS (PFS0) entries
  if (wantExefs && activeExeFsNca?.exefsSection) {
    const sec = activeExeFsNca.exefsSection;
    onProgress?.('Reading ExeFS...', 0.08);
    const pfsHdrPrefix = await readNcaSectionSlice(activeExeFsNca, sec, sec.pfs0Offset, 0x10);
    if (String.fromCharCode(pfsHdrPrefix[0], pfsHdrPrefix[1], pfsHdrPrefix[2], pfsHdrPrefix[3]) === 'PFS0') {
      const fCount = readU32LE(pfsHdrPrefix, 4);
      const strSize = readU32LE(pfsHdrPrefix, 8);
      const metaSize = fCount * 0x18 + strSize;
      const metaBuf = await readNcaSectionSlice(activeExeFsNca, sec, sec.pfs0Offset + 0x10, metaSize);
      const dataBase = sec.pfs0Offset + 0x10 + metaSize;

      for (let i = 0; i < fCount; i++) {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        const off = readU64LE(metaBuf, i * 0x18);
        const size = readU64LE(metaBuf, i * 0x18 + 8);
        const nameOff = readU32LE(metaBuf, i * 0x18 + 16);
        const fName = readCString(metaBuf.subarray(fCount * 0x18), nameOff);
        plannedEntries.push({
          archivePath: `exefs/${fName}`,
          size,
          segments:
            size > 0
              ? [
                  {
                    file: activeExeFsNca.file,
                    ncaFileStart: activeExeFsNca.ncaFileStart,
                    rawKey16: sec.encryptionType === 1 ? null : activeExeFsNca.rawCtrKey,
                    upperNonce8: sec.upperNonce8,
                    relInNca: sec.startOffset + dataBase + off,
                    length: size,
                  },
                ]
              : [],
        });
      }
    }
  }

  // 2. Plan RomFS (falls back to Base RomFS cleanly when Update is ExeFS-only)
  const activeRomfsUpd = updateNca?.romfsSection ? updateNca : null;
  const targetRomfsNca = activeRomfsUpd ?? baseNca!;
  if (wantRomfs && targetRomfsNca?.romfsSection) {
    onProgress?.(activeRomfsUpd ? 'Applying Update & indexing RomFS...' : 'Indexing RomFS...', 0.14);
    let indirectBuckets: BktrBucket<IndirectBucketEntry>[] = [];
    let ctrExBuckets: BktrBucket<AesCtrExBucketEntry>[] = [];

    if (activeRomfsUpd?.isUpdateBktr && activeRomfsUpd.romfsSection) {
      indirectBuckets = await parseBktrIndirectBuckets(activeRomfsUpd, activeRomfsUpd.romfsSection);
      ctrExBuckets = await parseBktrAesCtrExBuckets(activeRomfsUpd, activeRomfsUpd.romfsSection);
    }

    const readRomfs = createRomfsReader(baseNca, activeRomfsUpd, indirectBuckets, ctrExBuckets);
    const hdr = await readRomfs(0, 0x50);
    const dirMetaOff = readU64LE(hdr, 0x18);
    const dirMetaSize = readU64LE(hdr, 0x20);
    const fileMetaOff = readU64LE(hdr, 0x38);
    const fileMetaSize = readU64LE(hdr, 0x40);
    const dataOffset = readU64LE(hdr, 0x48);

    const [dirTable, fileTable] = await Promise.all([
      readRomfs(dirMetaOff, dirMetaSize),
      readRomfs(fileMetaOff, fileMetaSize),
    ]);

    const collectedFiles: Array<{ relPath: string; offset: number; size: number }> = [];
    const utf8 = new TextDecoder('utf-8');

    const walkDir = (dirOff: number, prefix: string) => {
      let cur = dirOff;
      while (cur !== 0xffffffff && cur + 0x18 <= dirTable.length) {
        const nextSibling = readU32LE(dirTable, cur + 0x04);
        const firstChild = readU32LE(dirTable, cur + 0x08);
        const firstFile = readU32LE(dirTable, cur + 0x0c);
        const nameSize = readU32LE(dirTable, cur + 0x14);
        const dirName =
          nameSize > 0
            ? utf8.decode(dirTable.subarray(cur + 0x18, cur + 0x18 + nameSize))
            : '';
        const dirPath = prefix ? (dirName ? `${prefix}/${dirName}` : prefix) : dirName;

        let fCur = firstFile;
        while (fCur !== 0xffffffff && fCur + 0x20 <= fileTable.length) {
          const fNext = readU32LE(fileTable, fCur + 0x04);
          const fOffset = readU64LE(fileTable, fCur + 0x08);
          const fSize = readU64LE(fileTable, fCur + 0x10);
          const fNameSize = readU32LE(fileTable, fCur + 0x1c);
          const fName = utf8.decode(fileTable.subarray(fCur + 0x20, fCur + 0x20 + fNameSize));
          collectedFiles.push({
            relPath: dirPath ? `${dirPath}/${fName}` : fName,
            offset: dataOffset + fOffset,
            size: fSize,
          });
          fCur = fNext;
        }

        if (firstChild !== 0xffffffff) {
          walkDir(firstChild, dirPath);
        }
        cur = dirOff === 0 ? 0xffffffff : nextSibling;
      }
    };

    walkDir(0, '');
    collectedFiles.sort((a, b) => a.offset - b.offset);

    for (const rf of collectedFiles) {
      plannedEntries.push({
        archivePath: `romfs/${rf.relPath}`,
        size: rf.size,
        segments: resolveRomfsSegments(
          rf.offset,
          rf.size,
          baseNca,
          activeRomfsUpd,
          indirectBuckets,
          ctrExBuckets,
        ),
      });
    }
  }

  // 2b. Plan Control NCA entries (control.nacp + icon_*.dat) & read DisplayVersion
  let ctrlNca = cnmtUpdCtrl ?? cnmtBaseCtrl;
  if (!ctrlNca && controlNcas.length > 0) {
    ctrlNca = controlNcas[0];
    if (updateNca) {
      const fromUpdateFile = controlNcas.find((c) => c.file === updateNca!.file);
      ctrlNca = fromUpdateFile ?? controlNcas[controlNcas.length - 1];
    }
  }
  if (ctrlNca) {
    const cSec = ctrlNca.romfsSection;
    if (cSec) {
      try {
        const cRead = createRomfsReader(ctrlNca, null, [], []);
        const cHdr = await cRead(0, 0x50);
        const cDirOff = readU64LE(cHdr, 0x18);
        const cDirSz = readU64LE(cHdr, 0x20);
        const cFileOff = readU64LE(cHdr, 0x38);
        const cFileSz = readU64LE(cHdr, 0x40);
        const cDataOff = readU64LE(cHdr, 0x48);
        const [cDirTbl, cFileTbl] = await Promise.all([
          cRead(cDirOff, cDirSz),
          cRead(cFileOff, cFileSz),
        ]);
        const utf8 = new TextDecoder('utf-8');
        let nacpVerPromise: Promise<void> | null = null;
        const walkCtrl = (dirOff: number, prefix: string) => {
          let cur = dirOff;
          while (cur !== 0xffffffff && cur + 0x18 <= cDirTbl.length) {
            const nextSibling = readU32LE(cDirTbl, cur + 0x04);
            const firstChild = readU32LE(cDirTbl, cur + 0x08);
            const firstFile = readU32LE(cDirTbl, cur + 0x0c);
            const nameSize = readU32LE(cDirTbl, cur + 0x14);
            const dirName =
              nameSize > 0 ? utf8.decode(cDirTbl.subarray(cur + 0x18, cur + 0x18 + nameSize)) : '';
            const dirPath = prefix ? (dirName ? `${prefix}/${dirName}` : prefix) : dirName;

            let fCur = firstFile;
            while (fCur !== 0xffffffff && fCur + 0x20 <= cFileTbl.length) {
              const fNext = readU32LE(cFileTbl, fCur + 0x04);
              const fOff = readU64LE(cFileTbl, fCur + 0x08);
              const fSz = readU64LE(cFileTbl, fCur + 0x10);
              const fNameSize = readU32LE(cFileTbl, fCur + 0x1c);
              const fName = utf8.decode(cFileTbl.subarray(fCur + 0x20, fCur + 0x20 + fNameSize));
              const relPath = dirPath ? `${dirPath}/${fName}` : fName;
              if (fName.toLowerCase() === 'control.nacp' && fSz >= 0x3070 && !nacpVerPromise) {
                nacpVerPromise = cRead(cDataOff + fOff + 0x3060, 16).then((verBytes) => {
                  const nul = verBytes.indexOf(0);
                  const slice = nul >= 0 ? verBytes.subarray(0, nul) : verBytes;
                  displayVersion = utf8.decode(slice).trim();
                });
              }
              if (wantExefs && wantRomfs) {
                plannedEntries.push({
                  archivePath: `control/${relPath}`,
                  size: fSz,
                  segments:
                    fSz > 0
                      ? [
                          {
                            file: ctrlNca.file,
                            ncaFileStart: ctrlNca.ncaFileStart,
                            rawKey16: cSec.encryptionType === 1 ? null : ctrlNca.rawCtrKey,
                            upperNonce8: cSec.upperNonce8,
                            relInNca: cSec.startOffset + cSec.ivfcRelOffset + cDataOff + fOff,
                            length: fSz,
                          },
                        ]
                      : [],
                });
              }
              fCur = fNext;
            }
            if (firstChild !== 0xffffffff) walkCtrl(firstChild, dirPath);
            cur = dirOff === 0 ? 0xffffffff : nextSibling;
          }
        };
        walkCtrl(0, '');
        if (nacpVerPromise) await nacpVerPromise;
      } catch {
        // Ignore non-fatal Control NCA parsing failures
      }
    }
  }
  }

  // 3. Pre-compute deterministic ZIP64 offsets so all workers can run concurrently
  const MAX_U32 = 0xffffffff;
  const enc = new TextEncoder();
  let zipOffset = 0;
  let needsZip64 = false;
  let totalExportedBytes = 0;

  interface CdMeta {
    nameBytes: Uint8Array;
    size: number;
    sizeNeeds64: boolean;
    offsetNeeds64: boolean;
    localOffset: number;
    lfhSize: number;
    crc32: number;
  }

  const cdMetas: CdMeta[] = new Array(plannedEntries.length);
  for (let i = 0; i < plannedEntries.length; i++) {
    const entry = plannedEntries[i];
    const nameBytes = enc.encode(`${stem}/${entry.archivePath}`);
    const sizeNeeds64 = entry.size >= MAX_U32;
    const offsetNeeds64 = zipOffset >= MAX_U32;
    if (sizeNeeds64 || offsetNeeds64) needsZip64 = true;
    const lfhSize = 30 + nameBytes.length + (sizeNeeds64 ? 20 : 0);
    const localOffset = zipOffset;
    zipOffset += lfhSize + entry.size;
    totalExportedBytes += entry.size;
    cdMetas[i] = {
      nameBytes,
      size: entry.size,
      sizeNeeds64,
      offsetNeeds64,
      localOffset,
      lfhSize,
      crc32: 0,
    };
  }

  // 4. Coalesce small consecutive entries into 8 MiB contiguous decrypt+pack slabs
  const SLAB_MAX_READ = 8 * 1024 * 1024;
  const SLAB_MAX_GAP = 128 * 1024;
  const SLAB_ENTRY_LIMIT = 4 * 1024 * 1024;

  const jobs: SwitchWorkerJob[] = [];
  let idx = 0;
  let slotIdx = 0;

  while (idx < plannedEntries.length) {
    const first = plannedEntries[idx];
    const firstMeta = cdMetas[idx];

    if (first.segments.length === 1 && first.size <= SLAB_ENTRY_LIMIT) {
      const seg0 = first.segments[0];
      const slabAlignedStart = seg0.relInNca - (seg0.relInNca % 16);
      let slabDataEnd = seg0.relInNca + seg0.length;
      let outByteSize = firstMeta.lfhSize + first.size;

      const slabEntries: SlabEntrySpec[] = [
        {
          entryIndex: idx,
          nameBytes: firstMeta.nameBytes,
          relInSlab: seg0.relInNca - slabAlignedStart,
          size: first.size,
          zip64: firstMeta.sizeNeeds64,
        },
      ];
      idx++;

      while (idx < plannedEntries.length) {
        const next = plannedEntries[idx];
        const nextMeta = cdMetas[idx];
        if (next.size === 0) {
          slabEntries.push({
            entryIndex: idx,
            nameBytes: nextMeta.nameBytes,
            relInSlab: 0,
            size: 0,
            zip64: nextMeta.sizeNeeds64,
          });
          outByteSize += nextMeta.lfhSize;
          idx++;
          continue;
        }
        if (next.segments.length !== 1 || next.size > SLAB_ENTRY_LIMIT) break;
        const nSeg = next.segments[0];
        if (
          nSeg.file !== seg0.file ||
          nSeg.ncaFileStart !== seg0.ncaFileStart ||
          nSeg.rawKey16 !== seg0.rawKey16 ||
          nSeg.upperNonce8 !== seg0.upperNonce8 ||
          nSeg.generation !== seg0.generation
        ) {
          break;
        }
        if (nSeg.relInNca < slabDataEnd) break;
        if (nSeg.relInNca - slabDataEnd > SLAB_MAX_GAP) break;
        const candidateEnd = nSeg.relInNca + nSeg.length;
        if (candidateEnd - slabAlignedStart > SLAB_MAX_READ) break;

        slabEntries.push({
          entryIndex: idx,
          nameBytes: nextMeta.nameBytes,
          relInSlab: nSeg.relInNca - slabAlignedStart,
          size: next.size,
          zip64: nextMeta.sizeNeeds64,
        });
        slabDataEnd = candidateEnd;
        outByteSize += nextMeta.lfhSize + next.size;
        idx++;
      }

      jobs.push({
        kind: 'slab',
        jobId: 0,
        slotIdx: slotIdx++,
        file: seg0.file,
        ncaFileStart: seg0.ncaFileStart,
        rawKey16: seg0.rawKey16,
        upperNonce8: seg0.upperNonce8,
        generation: seg0.generation,
        alignedRelInNca: slabAlignedStart,
        readLength: slabDataEnd - slabAlignedStart,
        outByteSize,
        entries: slabEntries,
      });
    } else {
      jobs.push({
        kind: 'fileStream',
        jobId: 0,
        slotIdx: slotIdx++,
        entryIndex: idx,
        nameBytes: firstMeta.nameBytes,
        totalSize: first.size,
        zip64: firstMeta.sizeNeeds64,
        segments: first.segments,
      });
      idx++;
    }
  }

  // 5. Execute all slab/stream jobs concurrently across worker pool (with safe non-worker fallback)
  const dataParts: BlobPart[] = new Array(slotIdx);
  let processedBytes = 0;
  let completedJobs = 0;
  let lastUiUpdate = 0;
  const totalJobs = Math.max(1, jobs.length);

  const reportProgress = (force = false) => {
    const now = Date.now();
    if (!force && now - lastUiUpdate < 100) return;
    lastUiUpdate = now;
    const frac =
      totalExportedBytes > 0
        ? Math.min(0.98, 0.16 + (processedBytes / totalExportedBytes) * 0.82)
        : 0.16 + (completedJobs / totalJobs) * 0.82;
    onProgress?.(
      `${completedJobs}/${jobs.length} · ${Math.round((processedBytes / Math.max(1, totalExportedBytes)) * 100)}%`,
      frac,
    );
  };

  if (typeof Worker !== 'undefined' && jobs.length > 0) {
    const pool = new SwitchWorkerPool(Math.min(getDesiredWorkerCount(), jobs.length));
    const onAbort = () => pool.terminate();
    signal?.addEventListener('abort', onAbort, { once: true });

    try {
      await Promise.all(
        jobs.map(async (job) => {
          const res = await pool.run(job);
          if (res.kind === 'slabResult') {
            dataParts[res.slotIdx] = new Blob([res.packedBuffer]);
            for (const c of res.crcEntries) {
              cdMetas[c.entryIndex].crc32 = c.crc32;
            }
            processedBytes += res.bytesDone;
          } else if (res.kind === 'fileStreamResult') {
            dataParts[res.slotIdx] = new Blob(res.buffers);
            cdMetas[res.entryIndex].crc32 = res.crc32;
            processedBytes += res.bytesDone;
          }
          completedJobs++;
          reportProgress();
        }),
      );
    } finally {
      signal?.removeEventListener('abort', onAbort);
      pool.terminate();
    }
  } else {
    // Fallback when Worker is unavailable (runs coalesced slabs on main thread)
    const keyCache = new Map<string, CryptoKey>();
    const decryptSeg = async (seg: SegmentSliceSpec, off: number, len: number): Promise<Uint8Array> => {
      if (len <= 0) return new Uint8Array(0);
      if (!seg.rawKey16) {
        return new Uint8Array(
          await seg.file.slice(seg.ncaFileStart + off, seg.ncaFileStart + off + len).arrayBuffer(),
        );
      }
      const hex = bytesToHex(seg.rawKey16);
      let key = keyCache.get(hex);
      if (!key) {
        key = await importAesCtrKey(seg.rawKey16);
        keyCache.set(hex, key);
      }
      return decryptNcaCtrRange(seg.file, seg.ncaFileStart, key, seg.upperNonce8, off, len, seg.generation);
    };

    for (const job of jobs) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      if (job.kind === 'slab') {
        const dec = await decryptSeg(
          {
            file: job.file,
            ncaFileStart: job.ncaFileStart,
            rawKey16: job.rawKey16,
            upperNonce8: job.upperNonce8,
            generation: job.generation,
            relInNca: job.alignedRelInNca,
            length: job.readLength,
          },
          job.alignedRelInNca,
          job.readLength,
        );
        const out = new Uint8Array(job.outByteSize);
        let cur = 0;
        for (const e of job.entries) {
          const crc = new Crc32();
          if (e.size > 0) crc.update(dec, e.relInSlab, e.relInSlab + e.size);
          cdMetas[e.entryIndex].crc32 = crc.value;
          const lfh = buildZipLfh(e.nameBytes, e.size, crc.value, e.zip64);
          out.set(lfh, cur);
          cur += lfh.length;
          if (e.size > 0) {
            out.set(dec.subarray(e.relInSlab, e.relInSlab + e.size), cur);
            cur += e.size;
            processedBytes += e.size;
          }
        }
        dataParts[job.slotIdx] = new Blob([out.buffer]);
      } else if (job.kind === 'fileStream') {
        const crc = new Crc32();
        const bufs: BlobPart[] = [];
        for (const seg of job.segments) {
          for (let p = 0; p < seg.length; p += SLAB_MAX_READ) {
            const take = Math.min(SLAB_MAX_READ, seg.length - p);
            const dec = await decryptSeg(seg, seg.relInNca + p, take);
            crc.update(dec);
            bufs.push(dec.slice().buffer);
          }
        }
        cdMetas[job.entryIndex].crc32 = crc.value;
        const lfh = buildZipLfh(job.nameBytes, job.totalSize, crc.value, job.zip64);
        dataParts[job.slotIdx] = new Blob([lfh.buffer, ...bufs]);
        processedBytes += job.totalSize;
      }
      completedJobs++;
      reportProgress();
    }
  }

  reportProgress(true);
  onProgress?.('Finalizing archive...', 0.99);

  // 6. Write Central Directory + ZIP64 / EOCD
  const cdStartOffset = zipOffset;
  if (cdStartOffset >= MAX_U32 || cdMetas.length >= 0xffff) {
    needsZip64 = true;
  }

  let cdTotalSize = 0;
  const cdRecords: ArrayBuffer[] = new Array(cdMetas.length);
  for (let i = 0; i < cdMetas.length; i++) {
    const m = cdMetas[i];
    const cdZip64Fields: number[] = [];
    if (m.sizeNeeds64) cdZip64Fields.push(m.size, m.size);
    if (m.offsetNeeds64) cdZip64Fields.push(m.localOffset);
    const cdExtraLen = cdZip64Fields.length > 0 ? 4 + cdZip64Fields.length * 8 : 0;

    const cd = new Uint8Array(46 + m.nameBytes.length + cdExtraLen);
    writeU32LE(cd, 0, 0x02014b50);
    writeU16LE(cd, 4, 45);
    writeU16LE(cd, 6, m.sizeNeeds64 || m.offsetNeeds64 ? 45 : 20);
    writeU16LE(cd, 8, 0x0800);
    writeU16LE(cd, 10, 0);
    writeU32LE(cd, 16, m.crc32);
    writeU32LE(cd, 20, m.sizeNeeds64 ? MAX_U32 : m.size);
    writeU32LE(cd, 24, m.sizeNeeds64 ? MAX_U32 : m.size);
    writeU16LE(cd, 28, m.nameBytes.length);
    writeU16LE(cd, 30, cdExtraLen);
    writeU32LE(cd, 42, m.offsetNeeds64 ? MAX_U32 : m.localOffset);
    cd.set(m.nameBytes, 46);
    if (cdExtraLen > 0) {
      const exOff = 46 + m.nameBytes.length;
      writeU16LE(cd, exOff, 0x0001);
      writeU16LE(cd, exOff + 2, cdZip64Fields.length * 8);
      for (let k = 0; k < cdZip64Fields.length; k++) {
        writeU64LE(cd, exOff + 4 + k * 8, cdZip64Fields[k]);
      }
    }
    cdRecords[i] = cd.buffer;
    cdTotalSize += cd.length;
  }

  const tailParts: BlobPart[] = [new Blob(cdRecords)];
  if (needsZip64) {
    const zip64EocdOffset = cdStartOffset + cdTotalSize;
    const z64Eocd = new Uint8Array(56);
    writeU32LE(z64Eocd, 0, 0x06064b50);
    writeU64LE(z64Eocd, 4, 44);
    writeU16LE(z64Eocd, 12, 45);
    writeU16LE(z64Eocd, 14, 45);
    writeU64LE(z64Eocd, 24, cdMetas.length);
    writeU64LE(z64Eocd, 32, cdMetas.length);
    writeU64LE(z64Eocd, 40, cdTotalSize);
    writeU64LE(z64Eocd, 48, cdStartOffset);
    tailParts.push(z64Eocd.buffer);

    const z64Loc = new Uint8Array(20);
    writeU32LE(z64Loc, 0, 0x07064b50);
    writeU64LE(z64Loc, 8, zip64EocdOffset);
    writeU32LE(z64Loc, 16, 1);
    tailParts.push(z64Loc.buffer);
  }

  const eocd = new Uint8Array(22);
  writeU32LE(eocd, 0, 0x06054b50);
  writeU16LE(eocd, 8, cdMetas.length >= 0xffff ? 0xffff : cdMetas.length);
  writeU16LE(eocd, 10, cdMetas.length >= 0xffff ? 0xffff : cdMetas.length);
  writeU32LE(eocd, 12, cdTotalSize >= MAX_U32 ? MAX_U32 : cdTotalSize);
  writeU32LE(eocd, 16, cdStartOffset >= MAX_U32 ? MAX_U32 : cdStartOffset);
  tailParts.push(eocd.buffer);

  const outputBlob = new Blob([...dataParts, ...tailParts], { type: 'application/zip' });
  return {
    outputBlob,
    outputName: `${stem}_folder.zip`,
    entryCount: plannedEntries.length,
    totalBytes: totalExportedBytes,
    appliedUpdate: Boolean(updateNca),
    updateVersion: updateNca && bestUpdVer > 0 ? bestUpdVer : undefined,
    displayVersion: displayVersion || undefined,
  };
}

// ---------------------------------------------------------------------------
// Fast Folder (ExeFS + RomFS OR raw NCA folder) -> .NSP Packer
// ---------------------------------------------------------------------------

function calcRomfsHash(parentOffset: number, nameBytes: Uint8Array): number {
  let hash = (parentOffset ^ 123456789) >>> 0;
  for (let i = 0; i < nameBytes.length; i++) {
    hash = (((hash >>> 5) | (hash << 27)) ^ nameBytes[i]) >>> 0;
  }
  return hash;
}

function getHashTableSize(entryCount: number): number {
  if (entryCount < 3) return 3;
  if (entryCount < 19) return entryCount | 1;
  let size = entryCount;
  while (
    size % 2 === 0 ||
    size % 3 === 0 ||
    size % 5 === 0 ||
    size % 7 === 0 ||
    size % 11 === 0 ||
    size % 13 === 0 ||
    size % 17 === 0
  ) {
    size++;
  }
  return size;
}

async function computeBlobSha256Blocks(
  parts: BlobPart[],
  totalSize: number,
  blockSize: number,
  onSlice?: (done: number, total: number) => void,
  signal?: AbortSignal,
  padLastBlock = true,
): Promise<Uint8Array> {
  if (totalSize === 0) return new Uint8Array(0);
  const fullBlob = new Blob(parts);
  const blockCount = Math.ceil(totalSize / blockSize);
  const hashes = new Uint8Array(blockCount * 32);
  const batchBlocks = 256; // 256 * 16 KiB = 4 MiB hardware-batched per worker

  interface HashBatchDesc {
    bStart: number;
    byteStart: number;
    byteEnd: number;
  }
  const batches: HashBatchDesc[] = [];
  for (let bStart = 0; bStart < blockCount; bStart += batchBlocks) {
    const bEnd = Math.min(blockCount, bStart + batchBlocks);
    batches.push({
      bStart,
      byteStart: bStart * blockSize,
      byteEnd: Math.min(totalSize, bEnd * blockSize),
    });
  }

  let completedBytes = 0;
  let lastReport = 0;

  if (typeof Worker !== 'undefined' && batches.length > 1) {
    const pool = new SwitchWorkerPool(Math.min(getDesiredWorkerCount(), batches.length));
    const onAbort = () => pool.terminate();
    signal?.addEventListener('abort', onAbort, { once: true });

    try {
      // Bound in-flight reads to 4 concurrent 4 MiB buffers (<= 16 MiB RAM peak)
      let nextIdx = 0;
      const runLane = async () => {
        while (nextIdx < batches.length) {
          if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
          const batch = batches[nextIdx++];
          const buf = await fullBlob.slice(batch.byteStart, batch.byteEnd).arrayBuffer();
          const res = await pool.run(
            {
              kind: 'sha256Batch',
              jobId: 0,
              blockOffset: batch.bStart,
              blockSize,
              buffer: buf,
              totalBytes: buf.byteLength,
              padLastBlock,
            },
            [buf],
          );
          if (res.kind === 'sha256Result') {
            hashes.set(new Uint8Array(res.hashesBuffer), res.blockOffset * 32);
          }
          completedBytes += batch.byteEnd - batch.byteStart;
          const now = Date.now();
          if (now - lastReport >= 100 || completedBytes >= totalSize) {
            lastReport = now;
            onSlice?.(completedBytes, totalSize);
          }
        }
      };

      const lanes = Array.from({ length: pool.size }, () => runLane());
      await Promise.all(lanes);
    } finally {
      signal?.removeEventListener('abort', onAbort);
      pool.terminate();
    }
    return hashes;
  }

  // Fallback: parallel Promise.all within 4 MiB chunks on current thread
  for (const batch of batches) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const rawBuf = await fullBlob.slice(batch.byteStart, batch.byteEnd).arrayBuffer();
    const src = new Uint8Array(rawBuf);
    const localCount = Math.ceil(src.length / blockSize);
    const promises: Array<Promise<ArrayBuffer>> = new Array(localCount);
    for (let b = 0; b < localCount; b++) {
      const start = b * blockSize;
      const end = Math.min(src.length, start + blockSize);
      if (end - start === blockSize || !padLastBlock) {
        promises[b] = crypto.subtle.digest('SHA-256', src.subarray(start, end));
      } else {
        const padded = new Uint8Array(blockSize);
        padded.set(src.subarray(start, end));
        promises[b] = crypto.subtle.digest('SHA-256', padded);
      }
    }
    const digests = await Promise.all(promises);
    for (let b = 0; b < localCount; b++) {
      hashes.set(new Uint8Array(digests[b]), (batch.bStart + b) * 32);
    }
    completedBytes += batch.byteEnd - batch.byteStart;
    onSlice?.(completedBytes, totalSize);
  }
  return hashes;
}

interface RomfsInputItem {
  relPath: string;
  size: number;
  part: BlobPart;
}

function buildRomfsMetadata(romfsFiles: RomfsInputItem[]): {
  headerBuf: Uint8Array;
  fileParts: BlobPart[];
  tailMetaBuf: Uint8Array;
  totalRomfsSize: number;
} {
  interface DirNode {
    name: string;
    nameBytes: Uint8Array;
    parentIdx: number;
    metaOffset: number;
    children: number[];
    files: number[];
  }
  interface FileNode {
    name: string;
    nameBytes: Uint8Array;
    parentDirIdx: number;
    metaOffset: number;
    dataOffset: number;
    size: number;
  }

  const enc = new TextEncoder();
  const dirs: DirNode[] = [
    { name: '', nameBytes: new Uint8Array(0), parentIdx: 0, metaOffset: 0, children: [], files: [] },
  ];
  const dirMap = new Map<string, number>([['', 0]]);
  const files: FileNode[] = [];

  const ensureDir = (dirPath: string): number => {
    if (!dirPath) return 0;
    const hit = dirMap.get(dirPath);
    if (hit !== undefined) return hit;
    const slash = dirPath.lastIndexOf('/');
    const parentPath = slash === -1 ? '' : dirPath.slice(0, slash);
    const baseName = slash === -1 ? dirPath : dirPath.slice(slash + 1);
    const parentIdx = ensureDir(parentPath);
    const idx = dirs.length;
    dirs.push({
      name: baseName,
      nameBytes: enc.encode(baseName),
      parentIdx,
      metaOffset: 0,
      children: [],
      files: [],
    });
    dirs[parentIdx].children.push(idx);
    dirMap.set(dirPath, idx);
    return idx;
  };

  let dataCursor = 0;
  const fileParts: BlobPart[] = [];
  for (const rf of romfsFiles) {
    const clean = rf.relPath.replace(/^\/+/, '');
    const slash = clean.lastIndexOf('/');
    const dirPath = slash === -1 ? '' : clean.slice(0, slash);
    const baseName = slash === -1 ? clean : clean.slice(slash + 1);
    const parentDirIdx = ensureDir(dirPath);
    const alignedOffset = alignUp(dataCursor, 16);
    if (alignedOffset > dataCursor) {
      fileParts.push(new Uint8Array(alignedOffset - dataCursor).buffer);
    }
    const fIdx = files.length;
    files.push({
      name: baseName,
      nameBytes: enc.encode(baseName),
      parentDirIdx,
      metaOffset: 0,
      dataOffset: alignedOffset,
      size: rf.size,
    });
    dirs[parentDirIdx].files.push(fIdx);
    fileParts.push(rf.part);
    dataCursor = alignedOffset + rf.size;
  }

  const dataEndAligned = alignUp(dataCursor, 4);
  if (dataEndAligned > dataCursor) {
    fileParts.push(new Uint8Array(dataEndAligned - dataCursor).buffer);
  }

  // Assign dir & file meta offsets
  let dirMetaLen = 0;
  for (const d of dirs) {
    d.metaOffset = dirMetaLen;
    dirMetaLen += alignUp(0x18 + d.nameBytes.length, 4);
  }
  let fileMetaLen = 0;
  for (const f of files) {
    f.metaOffset = fileMetaLen;
    fileMetaLen += alignUp(0x20 + f.nameBytes.length, 4);
  }

  const dirHashCount = getHashTableSize(dirs.length);
  const fileHashCount = getHashTableSize(files.length);
  const dirHashTable = new Uint8Array(dirHashCount * 4);
  dirHashTable.fill(0xff);
  const fileHashTable = new Uint8Array(fileHashCount * 4);
  fileHashTable.fill(0xff);

  const dirMetaBuf = new Uint8Array(dirMetaLen);
  for (let i = 0; i < dirs.length; i++) {
    const d = dirs[i];
    const off = d.metaOffset;
    const parentOff = dirs[d.parentIdx].metaOffset;
    const siblings = dirs[d.parentIdx].children;
    const myPos = siblings.indexOf(i);
    const nextSiblingOff =
      i === 0 || myPos === -1 || myPos + 1 >= siblings.length
        ? 0xffffffff
        : dirs[siblings[myPos + 1]].metaOffset;
    const firstChildOff = d.children.length > 0 ? dirs[d.children[0]].metaOffset : 0xffffffff;
    const firstFileOff = d.files.length > 0 ? files[d.files[0]].metaOffset : 0xffffffff;

    const hBucket = calcRomfsHash(parentOff, d.nameBytes) % dirHashCount;
    const prevHead = readU32LE(dirHashTable, hBucket * 4);
    writeU32LE(dirHashTable, hBucket * 4, off);

    writeU32LE(dirMetaBuf, off + 0x00, parentOff);
    writeU32LE(dirMetaBuf, off + 0x04, nextSiblingOff);
    writeU32LE(dirMetaBuf, off + 0x08, firstChildOff);
    writeU32LE(dirMetaBuf, off + 0x0c, firstFileOff);
    writeU32LE(dirMetaBuf, off + 0x10, prevHead);
    writeU32LE(dirMetaBuf, off + 0x14, d.nameBytes.length);
    dirMetaBuf.set(d.nameBytes, off + 0x18);
  }

  const fileMetaBuf = new Uint8Array(fileMetaLen);
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const off = f.metaOffset;
    const parentOff = dirs[f.parentDirIdx].metaOffset;
    const siblings = dirs[f.parentDirIdx].files;
    const myPos = siblings.indexOf(i);
    const nextSiblingOff =
      myPos === -1 || myPos + 1 >= siblings.length
        ? 0xffffffff
        : files[siblings[myPos + 1]].metaOffset;

    const hBucket = calcRomfsHash(parentOff, f.nameBytes) % fileHashCount;
    const prevHead = readU32LE(fileHashTable, hBucket * 4);
    writeU32LE(fileHashTable, hBucket * 4, off);

    writeU32LE(fileMetaBuf, off + 0x00, parentOff);
    writeU32LE(fileMetaBuf, off + 0x04, nextSiblingOff);
    writeU64LE(fileMetaBuf, off + 0x08, f.dataOffset);
    writeU64LE(fileMetaBuf, off + 0x10, f.size);
    writeU32LE(fileMetaBuf, off + 0x18, prevHead);
    writeU32LE(fileMetaBuf, off + 0x1c, f.nameBytes.length);
    fileMetaBuf.set(f.nameBytes, off + 0x20);
  }

  const DATA_OFFSET = 0x200;
  const dirHashOff = DATA_OFFSET + dataEndAligned;
  const dirMetaOff = dirHashOff + dirHashTable.length;
  const fileHashOff = dirMetaOff + dirMetaBuf.length;
  const fileMetaOff = fileHashOff + fileHashTable.length;
  const rawRomfsSize = fileMetaOff + fileMetaBuf.length;
  const totalRomfsSize = alignUp(rawRomfsSize, 0x4000);
  const tailZeroAlign = totalRomfsSize - rawRomfsSize;

  const headerBuf = new Uint8Array(DATA_OFFSET);
  writeU64LE(headerBuf, 0x00, 0x50);
  writeU64LE(headerBuf, 0x08, dirHashOff);
  writeU64LE(headerBuf, 0x10, dirHashTable.length);
  writeU64LE(headerBuf, 0x18, dirMetaOff);
  writeU64LE(headerBuf, 0x20, dirMetaBuf.length);
  writeU64LE(headerBuf, 0x28, fileHashOff);
  writeU64LE(headerBuf, 0x30, fileHashTable.length);
  writeU64LE(headerBuf, 0x38, fileMetaOff);
  writeU64LE(headerBuf, 0x40, fileMetaBuf.length);
  writeU64LE(headerBuf, 0x48, DATA_OFFSET);

  const tailMetaBuf = new Uint8Array(
    dirHashTable.length + dirMetaBuf.length + fileHashTable.length + fileMetaBuf.length + tailZeroAlign,
  );
  let tPos = 0;
  tailMetaBuf.set(dirHashTable, tPos); tPos += dirHashTable.length;
  tailMetaBuf.set(dirMetaBuf, tPos); tPos += dirMetaBuf.length;
  tailMetaBuf.set(fileHashTable, tPos); tPos += fileHashTable.length;
  tailMetaBuf.set(fileMetaBuf, tPos);

  return { headerBuf, fileParts, tailMetaBuf, totalRomfsSize };
}

function buildNca3BaseHeader(
  contentType: number,
  titleId: bigint,
  ncaSize: number,
): Uint8Array {
  const hdr = new Uint8Array(0xc00);
  hdr[0x200] = 0x4e; hdr[0x201] = 0x43; hdr[0x202] = 0x41; hdr[0x203] = 0x33; // NCA3
  hdr[0x204] = 0; // Download distribution
  hdr[0x205] = contentType;
  hdr[0x206] = 0; // KeyGenerationOld
  hdr[0x207] = 0; // KeyAreaEncryptionKeyIndex
  writeU64LE(hdr, 0x208, ncaSize); // ContentSize
  writeU64LE(hdr, 0x210, titleId); // ProgramId
  writeU32LE(hdr, 0x218, 0); // ContentIndex
  writeU32LE(hdr, 0x21c, 0x000c1100); // SdkAddonVersion
  hdr[0x220] = 0; // KeyGeneration
  return hdr;
}

async function populateNca3SectionHashes(plainHeader: Uint8Array): Promise<void> {
  for (let i = 0; i < 4; i++) {
    const tblOff = 0x240 + i * 16;
    const startSec = readU32LE(plainHeader, tblOff);
    const endSec = readU32LE(plainHeader, tblOff + 4);
    const enabled = readU32LE(plainHeader, tblOff + 8);
    if (enabled !== 0 || startSec !== 0 || endSec !== 0) {
      const fsHdr = plainHeader.subarray(0x400 + i * 0x200, 0x400 + (i + 1) * 0x200);
      plainHeader.set(await sha256Bytes(fsHdr), 0x280 + i * 0x20);
    }
  }
}

async function sha256Blob(blob: Blob, signal?: AbortSignal): Promise<Uint8Array> {
  const hasher = new Sha256Digest();
  const CHUNK = 4 * 1024 * 1024;
  for (let pos = 0; pos < blob.size; pos += CHUNK) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const buf = new Uint8Array(await blob.slice(pos, Math.min(blob.size, pos + CHUNK)).arrayBuffer());
    hasher.update(buf);
  }
  return hasher.digest();
}

function buildSynthesizedNacp(title: string, titleId: bigint): Uint8Array {
  const nacp = new Uint8Array(0x4000);
  const enc = new TextEncoder();
  const safeTitle = title.trim() || 'Switch Title';
  const titleBytes = enc.encode(safeTitle).subarray(0, 0x1ff);
  const pubBytes = enc.encode('FinalROM');
  for (let lang = 0; lang < 16; lang++) {
    const base = lang * 0x300;
    nacp.set(titleBytes, base);
    nacp.set(pubBytes, base + 0x200);
  }
  nacp[0x3025] = 0; // StartupUserAccount = None
  writeU32LE(nacp, 0x302c, 0x0000ffff); // SupportedLanguageFlag (all 16)
  nacp[0x3034] = 0; // Screenshot = Allow
  nacp[0x3035] = 2; // VideoCapture = Enable
  writeU64LE(nacp, 0x3038, titleId); // PresenceGroupId
  nacp.fill(0xff, 0x3040, 0x3060); // RatingAge = -1 (unrated)
  nacp.set(enc.encode('1.0.0'), 0x3060); // DisplayVersion
  const baseTitleId = titleId & 0xfffffffffffff000n;
  writeU64LE(nacp, 0x3070, baseTitleId + 0x1000n); // AddOnContentBaseId
  writeU64LE(nacp, 0x3078, titleId); // SaveDataOwnerId
  writeU64LE(nacp, 0x3080, 0x400000); // UserAccountSaveDataSize (4 MiB)
  writeU64LE(nacp, 0x3088, 0x400000); // UserAccountSaveDataJournalSize (4 MiB)
  writeU64LE(nacp, 0x30b0, titleId); // LocalCommunicationId[0]
  nacp[0x30f0] = 2; // LogoType = Nintendo
  nacp[0x30f1] = 0; // LogoHandling = Auto
  return nacp;
}

async function buildSmallPfs0NcaBlob(
  contentType: number,
  titleId: bigint,
  entries: Array<{ name: string; data: Uint8Array }>,
  headerKey?: Uint8Array,
  signal?: AbortSignal,
): Promise<Blob> {
  const pfsHdr = buildAlignedPfs0Header(entries.map((e) => ({ name: e.name, size: e.data.length })));
  const pfsParts: BlobPart[] = [
    pfsHdr.buffer as ArrayBuffer,
    ...entries.map((e) => {
      if (e.data.byteOffset === 0 && e.data.byteLength === e.data.buffer.byteLength) {
        return e.data.buffer as ArrayBuffer;
      }
      return e.data.slice().buffer as ArrayBuffer;
    }),
  ];
  const pfsSize = pfsHdr.length + entries.reduce((s, e) => s + e.data.length, 0);
  const hashTbl = await computeBlobSha256Blocks(pfsParts, pfsSize, 0x10000, undefined, signal, false);
  const hashPadLen = alignUp(hashTbl.length, 0x200);
  const hashBlk = new Uint8Array(hashPadLen);
  hashBlk.set(hashTbl);

  const secPad = alignUp(hashPadLen + pfsSize, 0x200);
  const ncaSize = 0xc00 + secPad;
  const plainHdr = buildNca3BaseHeader(contentType, titleId, ncaSize);
  writeU32LE(plainHdr, 0x240, 0xc00 / 0x200);
  writeU32LE(plainHdr, 0x244, ncaSize / 0x200);
  writeU32LE(plainHdr, 0x248, 1);

  const fsHdr = plainHdr.subarray(0x400, 0x600);
  writeU16LE(fsHdr, 0x00, 2);
  fsHdr[0x02] = 1; // PFS0
  fsHdr[0x03] = 2; // HierarchicalSha256
  fsHdr[0x04] = 1; // None
  fsHdr.set(await sha256Bytes(hashTbl), 0x08);
  writeU32LE(fsHdr, 0x28, 0x10000);
  writeU32LE(fsHdr, 0x2c, 2);
  writeU64LE(fsHdr, 0x30, 0);
  writeU64LE(fsHdr, 0x38, hashTbl.length);
  writeU64LE(fsHdr, 0x40, hashPadLen);
  writeU64LE(fsHdr, 0x48, pfsSize);
  await populateNca3SectionHashes(plainHdr);

  const finalHdr =
    headerKey && headerKey.length >= 32
      ? encryptNca3Header(plainHdr, headerKey)
      : plainHdr;
  const trailLen = secPad - (hashPadLen + pfsSize);
  const ncaParts: BlobPart[] = [
    finalHdr.buffer as ArrayBuffer,
    hashBlk.buffer as ArrayBuffer,
    ...pfsParts,
  ];
  if (trailLen > 0) ncaParts.push(new Uint8Array(trailLen).buffer);
  return new Blob(ncaParts);
}

function cleanSwitchTitleForNacp(raw: string): string {
  let cleaned = (raw || '').trim();
  let prev: string;
  do {
    prev = cleaned;
    cleaned = cleaned
      .replace(/(?:\s*\[[^\]]+\])+$/i, '')
      .replace(/(?:_(?:merged|folder|split|out))+$/i, '')
      .trim();
  } while (cleaned !== prev);
  return cleaned || 'Switch Title';
}

async function buildSmallRomfsNcaBlob(
  contentType: number,
  titleId: bigint,
  entries: Array<{ name: string; data: Uint8Array }>,
  headerKey?: Uint8Array,
  signal?: AbortSignal,
): Promise<Blob> {
  const IVFC_BLOCK = 0x4000;
  const { headerBuf, fileParts, tailMetaBuf, totalRomfsSize } = buildRomfsMetadata(
    entries.map((e) => ({
      relPath: e.name,
      size: e.data.length,
      part:
        e.data.byteOffset === 0 && e.data.byteLength === e.data.buffer.byteLength
          ? (e.data.buffer as ArrayBuffer)
          : (e.data.slice().buffer as ArrayBuffer),
    })),
  );

  const lvl5RawParts: BlobPart[] = [
    headerBuf.buffer as ArrayBuffer,
    ...fileParts,
    tailMetaBuf.buffer as ArrayBuffer,
  ];
  const lvl5PaddedSize = alignUp(totalRomfsSize, IVFC_BLOCK);
  if (lvl5PaddedSize > totalRomfsSize) {
    lvl5RawParts.push(new Uint8Array(lvl5PaddedSize - totalRomfsSize).buffer);
  }

  const lvl4Hashes = await computeBlobSha256Blocks(
    lvl5RawParts,
    totalRomfsSize,
    IVFC_BLOCK,
    undefined,
    signal,
    true,
  );
  const padLevel = (raw: Uint8Array): Uint8Array => {
    const out = new Uint8Array(Math.max(IVFC_BLOCK, alignUp(raw.length, IVFC_BLOCK)));
    out.set(raw);
    return out;
  };
  const hashLevel = async (raw: Uint8Array): Promise<Uint8Array> => {
    const count = Math.ceil(raw.length / IVFC_BLOCK);
    const out = new Uint8Array(count * 32);
    for (let i = 0; i < count; i++) {
      const s = raw.subarray(i * IVFC_BLOCK, Math.min(raw.length, (i + 1) * IVFC_BLOCK));
      const d =
        s.length === IVFC_BLOCK
          ? await sha256Bytes(s)
          : await sha256Bytes((() => { const z = new Uint8Array(IVFC_BLOCK); z.set(s); return z; })());
      out.set(d, i * 32);
    }
    return out;
  };

  const lvl4Padded = padLevel(lvl4Hashes);
  const lvl3Padded = padLevel(await hashLevel(lvl4Padded));
  const lvl2Padded = padLevel(await hashLevel(lvl3Padded));
  const lvl1Padded = padLevel(await hashLevel(lvl2Padded));
  const lvl0Padded = padLevel(await hashLevel(lvl1Padded));
  const masterHash = await sha256Bytes(lvl0Padded);
  const levels = [lvl0Padded, lvl1Padded, lvl2Padded, lvl3Padded, lvl4Padded];

  let logOff = 0;
  for (const lv of levels) logOff += lv.length;
  const totalSecLen = alignUp(logOff + lvl5PaddedSize, 0x200);
  const ncaSize = 0xc00 + totalSecLen;

  const plainHdr = buildNca3BaseHeader(contentType, titleId, ncaSize);
  writeU32LE(plainHdr, 0x240, 0xc00 / 0x200);
  writeU32LE(plainHdr, 0x244, ncaSize / 0x200);
  writeU32LE(plainHdr, 0x248, 1);

  const fsHdr = plainHdr.subarray(0x400, 0x600);
  writeU16LE(fsHdr, 0x00, 2);
  fsHdr[0x02] = 0; // RomFS
  fsHdr[0x03] = 3; // HierarchicalIntegrity
  fsHdr[0x04] = 1; // None
  fsHdr[0x08] = 0x49; fsHdr[0x09] = 0x56; fsHdr[0x0a] = 0x46; fsHdr[0x0b] = 0x43; // IVFC
  writeU32LE(fsHdr, 0x0c, 0x20000);
  writeU32LE(fsHdr, 0x10, 0x20);
  writeU32LE(fsHdr, 0x14, 7);

  let curOff = 0;
  for (let l = 0; l < levels.length; l++) {
    const lvlOff = 0x18 + l * 0x18;
    writeU64LE(fsHdr, lvlOff, curOff);
    writeU64LE(fsHdr, lvlOff + 8, levels[l].length);
    writeU32LE(fsHdr, lvlOff + 16, 14);
    curOff += levels[l].length;
  }
  const lvl5HdrOff = 0x18 + 5 * 0x18;
  writeU64LE(fsHdr, lvl5HdrOff, curOff);
  writeU64LE(fsHdr, lvl5HdrOff + 8, totalRomfsSize);
  writeU32LE(fsHdr, lvl5HdrOff + 16, 14);
  fsHdr.set(masterHash, 0xc0);
  await populateNca3SectionHashes(plainHdr);

  const finalHdr =
    headerKey && headerKey.length >= 32
      ? encryptNca3Header(plainHdr, headerKey)
      : plainHdr;
  const trailLen = totalSecLen - (logOff + lvl5PaddedSize);
  const parts: BlobPart[] = [
    finalHdr.buffer as ArrayBuffer,
    ...levels.map((lv) => lv.buffer as ArrayBuffer),
    ...lvl5RawParts,
  ];
  if (trailLen > 0) parts.push(new Uint8Array(trailLen).buffer);
  return new Blob(parts);
}

export async function packFolderToNsp(
  files: File[],
  folderName: string,
  onProgress?: (msg: string, fraction: number) => void,
  signal?: AbortSignal,
  prodKeysText?: string,
): Promise<SwitchFolderPackResult> {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');

  const ignoredNames = new Set(['.ds_store', 'thumbs.db', 'desktop.ini']);
  const exefsFiles: Array<{ name: string; file: File }> = [];
  const romfsFiles: Array<{ relPath: string; file: File }> = [];
  const controlFiles: Array<{ name: string; file: File }> = [];
  const rawMembers: Array<{ name: string; file: File; size: number }> = [];
  const seenRaw = new Set<string>();

  for (const f of files) {
    const baseName = f.name;
    if (!baseName || baseName.startsWith('._') || ignoredNames.has(baseName.toLowerCase())) {
      continue;
    }
    const rel = (f.webkitRelativePath || baseName).replace(/\\/g, '/');
    const parts = rel.split('/').filter(Boolean);
    const exIdx = parts.findIndex((p) => p.toLowerCase() === 'exefs');
    const rmIdx = parts.findIndex((p) => p.toLowerCase() === 'romfs');
    const ctIdx = parts.findIndex((p) => p.toLowerCase() === 'control');

    if (exIdx !== -1 && exIdx + 1 < parts.length) {
      exefsFiles.push({ name: parts.slice(exIdx + 1).join('/'), file: f });
    } else if (rmIdx !== -1 && rmIdx + 1 < parts.length) {
      romfsFiles.push({ relPath: parts.slice(rmIdx + 1).join('/'), file: f });
    } else if ((ctIdx !== -1 && ctIdx + 1 < parts.length) || baseName.toLowerCase() === 'control.nacp') {
      const cname = ctIdx !== -1 && ctIdx + 1 < parts.length ? parts.slice(ctIdx + 1).join('/') : baseName;
      controlFiles.push({ name: cname, file: f });
    }
    if (!seenRaw.has(baseName)) {
      seenRaw.add(baseName);
      rawMembers.push({ name: baseName, file: f, size: f.size });
    }
  }

  const rawStem = (folderName || 'switch-game').replace(/_folder$/i, '').trim() || 'switch-game';

  // If no ExeFS/RomFS subfolders, fall back to standard flat PFS0 NSP packing
  if (exefsFiles.length === 0 && romfsFiles.length === 0) {
    if (rawMembers.length === 0) {
      throw new Error('No Switch files found inside the selected folder.');
    }
    rawMembers.sort((a, b) => a.name.localeCompare(b.name));
    onProgress?.('Building PFS0 header...', 0.35);
    const headerBuf = buildAlignedPfs0Header(rawMembers);
    const parts: BlobPart[] = [headerBuf.buffer as ArrayBuffer];
    let totalBytes = 0;
    for (let i = 0; i < rawMembers.length; i++) {
      if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      const m = rawMembers[i];
      parts.push(m.file);
      totalBytes += m.size;
      onProgress?.(`${m.name} (${i + 1}/${rawMembers.length})`, 0.35 + ((i + 1) / rawMembers.length) * 0.65);
    }
    return {
      outputBlob: new Blob(parts, { type: 'application/octet-stream' }),
      outputName: `${rawStem}.nsp`,
      entryCount: rawMembers.length,
      totalBytes,
      mode: 'pfs0',
    };
  }

  // Build Program NCA3 from ExeFS + RomFS
  let titleId = 0x0100000000010000n;
  const npdm = exefsFiles.find((f) => f.name.toLowerCase() === 'main.npdm');
  if (npdm && npdm.file.size >= 0x80) {
    const npdmBytes = new Uint8Array(await npdm.file.slice(0, Math.min(npdm.file.size, 0x400)).arrayBuffer());
    if (String.fromCharCode(npdmBytes[0], npdmBytes[1], npdmBytes[2], npdmBytes[3]) === 'META') {
      const aciOff = readU32LE(npdmBytes, 0x70);
      if (aciOff + 0x18 <= npdmBytes.length && String.fromCharCode(npdmBytes[aciOff], npdmBytes[aciOff + 1], npdmBytes[aciOff + 2], npdmBytes[aciOff + 3]) === 'ACI0') {
        titleId = readU64LEBigInt(npdmBytes, aciOff + 0x10);
      }
    }
  }

  const sectionParts: BlobPart[] = [];
  const plainHeader = buildNca3BaseHeader(0, titleId, 0);
  let cursor = 0xc00;

  // Section 0: ExeFS (PFS0 + HierarchicalSha256)
  if (exefsFiles.length > 0) {
    onProgress?.('Building ExeFS...', 0.12);
    exefsFiles.sort((a, b) => a.name.localeCompare(b.name));
    const exefsPfs0Hdr = buildAlignedPfs0Header(
      exefsFiles.map((e) => ({ name: e.name, size: e.file.size })),
    );
    const exefsPfs0Parts: BlobPart[] = [
      exefsPfs0Hdr.buffer as ArrayBuffer,
      ...exefsFiles.map((e) => e.file),
    ];
    const exefsPfs0Size = exefsPfs0Hdr.length + exefsFiles.reduce((s, e) => s + e.file.size, 0);
    const hashTable = await computeBlobSha256Blocks(exefsPfs0Parts, exefsPfs0Size, 0x10000, undefined, signal, false);
    const hashPad = alignUp(hashTable.length, 0x200);
    const hashBlock = new Uint8Array(hashPad);
    hashBlock.set(hashTable);
    const masterHash = await sha256Bytes(hashTable);

    const secStart = cursor;
    const secRawSize = hashPad + exefsPfs0Size;
    const secEndPad = alignUp(secRawSize, 0x200);
    const secEnd = secStart + secEndPad;

    sectionParts.push(hashBlock.buffer as ArrayBuffer, ...exefsPfs0Parts);
    if (secEndPad > secRawSize) {
      sectionParts.push(new Uint8Array(secEndPad - secRawSize).buffer);
    }

    writeU32LE(plainHeader, 0x240, secStart / 0x200);
    writeU32LE(plainHeader, 0x244, secEnd / 0x200);
    writeU32LE(plainHeader, 0x248, 1);

    const fsHdr = plainHeader.subarray(0x400, 0x600);
    writeU16LE(fsHdr, 0x00, 2);
    fsHdr[0x02] = 1; // PFS0
    fsHdr[0x03] = 2; // HierarchicalSha256
    fsHdr[0x04] = 1; // None (zero-copy plaintext section)
    fsHdr.set(masterHash, 0x08);
    writeU32LE(fsHdr, 0x28, 0x10000);
    writeU32LE(fsHdr, 0x2c, 2);
    writeU64LE(fsHdr, 0x30, 0);
    writeU64LE(fsHdr, 0x38, hashTable.length);
    writeU64LE(fsHdr, 0x40, hashPad);
    writeU64LE(fsHdr, 0x48, exefsPfs0Size);

    cursor = secEnd;
  }

  // Section 1: RomFS (zero-copy File BlobParts + 7-level IVFC hash tree)
  if (romfsFiles.length > 0) {
    onProgress?.('Indexing RomFS & computing IVFC hashes...', 0.25);
    romfsFiles.sort((a, b) => a.relPath.localeCompare(b.relPath));
    const { headerBuf, fileParts, tailMetaBuf, totalRomfsSize } = buildRomfsMetadata(
      romfsFiles.map((rf) => ({ relPath: rf.relPath, size: rf.file.size, part: rf.file })),
    );

    const IVFC_BLOCK = 0x4000;
    const lvl5RawParts: BlobPart[] = [
      headerBuf.buffer as ArrayBuffer,
      ...fileParts,
      tailMetaBuf.buffer as ArrayBuffer,
    ];
    const lvl5PaddedSize = alignUp(totalRomfsSize, IVFC_BLOCK);
    if (lvl5PaddedSize > totalRomfsSize) {
      lvl5RawParts.push(new Uint8Array(lvl5PaddedSize - totalRomfsSize).buffer);
    }

    const lvl4Hashes = await computeBlobSha256Blocks(
      lvl5RawParts,
      totalRomfsSize,
      IVFC_BLOCK,
      (done, tot) => onProgress?.('Hashing RomFS...', 0.28 + (done / Math.max(1, tot)) * 0.58),
      signal,
      true,
    );

    const padLevel = (raw: Uint8Array): Uint8Array => {
      const out = new Uint8Array(alignUp(raw.length, IVFC_BLOCK));
      out.set(raw);
      return out;
    };
    const hashLevel = async (raw: Uint8Array): Promise<Uint8Array> => {
      const count = Math.ceil(raw.length / IVFC_BLOCK);
      const promises: Array<Promise<ArrayBuffer>> = new Array(count);
      for (let i = 0; i < count; i++) {
        const s = raw.subarray(i * IVFC_BLOCK, Math.min(raw.length, (i + 1) * IVFC_BLOCK));
        if (s.length === IVFC_BLOCK) {
          promises[i] = crypto.subtle.digest('SHA-256', s as Uint8Array<ArrayBuffer>);
        } else {
          const z = new Uint8Array(IVFC_BLOCK);
          z.set(s);
          promises[i] = crypto.subtle.digest('SHA-256', z);
        }
      }
      const digests = await Promise.all(promises);
      const out = new Uint8Array(count * 32);
      for (let i = 0; i < count; i++) {
        out.set(new Uint8Array(digests[i]), i * 32);
      }
      return out;
    };

    const lvl4Padded = padLevel(lvl4Hashes);
    const lvl3Raw = await hashLevel(lvl4Padded);
    const lvl3Padded = padLevel(lvl3Raw);
    const lvl2Raw = await hashLevel(lvl3Padded);
    const lvl2Padded = padLevel(lvl2Raw);
    const lvl1Raw = await hashLevel(lvl2Padded);
    const lvl1Padded = padLevel(lvl1Raw);
    const lvl0Raw = await hashLevel(lvl1Padded);
    const lvl0Padded = padLevel(lvl0Raw);
    const masterHash = await sha256Bytes(lvl0Padded);

    const secIdx = exefsFiles.length > 0 ? 1 : 0;
    const secStart = cursor;
    const levels = [lvl0Padded, lvl1Padded, lvl2Padded, lvl3Padded, lvl4Padded];
    let logOff = 0;
    const secHdrTbl = plainHeader.subarray(0x240 + secIdx * 16, 0x240 + (secIdx + 1) * 16);
    const fsHdr = plainHeader.subarray(0x400 + secIdx * 0x200, 0x400 + (secIdx + 1) * 0x200);

    writeU16LE(fsHdr, 0x00, 2);
    fsHdr[0x02] = 0; // RomFS
    fsHdr[0x03] = 3; // HierarchicalIntegrity (IVFC)
    fsHdr[0x04] = 1; // None
    fsHdr[0x08] = 0x49; fsHdr[0x09] = 0x56; fsHdr[0x0a] = 0x46; fsHdr[0x0b] = 0x43; // IVFC
    writeU32LE(fsHdr, 0x0c, 0x20000);
    writeU32LE(fsHdr, 0x10, 0x20);
    writeU32LE(fsHdr, 0x14, 7);

    for (let l = 0; l < levels.length; l++) {
      const lvlOff = 0x18 + l * 0x18;
      writeU64LE(fsHdr, lvlOff, logOff);
      writeU64LE(fsHdr, lvlOff + 8, levels[l].length);
      writeU32LE(fsHdr, lvlOff + 16, 14); // log2(16384)
      sectionParts.push(levels[l].buffer as ArrayBuffer);
      logOff += levels[l].length;
    }
    const lvl5HdrOff = 0x18 + 5 * 0x18;
    writeU64LE(fsHdr, lvl5HdrOff, logOff);
    writeU64LE(fsHdr, lvl5HdrOff + 8, totalRomfsSize);
    writeU32LE(fsHdr, lvl5HdrOff + 16, 14);
    fsHdr.set(masterHash, 0xc0);

    sectionParts.push(...lvl5RawParts);
    const totalSecLen = alignUp(logOff + lvl5PaddedSize, 0x200);
    const secEnd = secStart + totalSecLen;
    writeU32LE(secHdrTbl, 0, secStart / 0x200);
    writeU32LE(secHdrTbl, 4, secEnd / 0x200);
    writeU32LE(secHdrTbl, 8, 1);

    cursor = secEnd;
  }

  onProgress?.('Assembling Program, Control & CNMT NCAs...', 0.90);
  writeU64LE(plainHeader, 0x208, cursor); // ContentSize
  await populateNca3SectionHashes(plainHeader);

  const prodKeys = prodKeysText ? parseProdKeysMap(prodKeysText) : null;
  const headerKey = prodKeys?.get('header_key');
  const finalProgHeader =
    headerKey && headerKey.length >= 32
      ? encryptNca3Header(plainHeader, headerKey)
      : plainHeader;

  const progNcaBlob = new Blob([finalProgHeader.buffer as ArrayBuffer, ...sectionParts]);
  const progFullHash = await sha256Blob(progNcaBlob, signal);
  const progIdBytes = progFullHash.subarray(0, 16);
  const progNcaName = `${bytesToHex(progIdBytes)}.nca`;

  // Build Control NCA (ContentType = 2) with control.nacp (and optional icons)
  const ctrlEntries: Array<{ name: string; data: Uint8Array }> = [];
  let hasNacp = false;
  controlFiles.sort((a, b) => a.name.localeCompare(b.name));
  for (const cf of controlFiles) {
    if (cf.file.size <= 0 || cf.file.size > 4 * 1024 * 1024) continue;
    let bytes = new Uint8Array(await cf.file.arrayBuffer());
    let cname = cf.name;
    if (cname.toLowerCase() === 'control.nacp') {
      hasNacp = true;
      cname = 'control.nacp';
      if (bytes.length !== 0x4000) {
        const padded = new Uint8Array(0x4000);
        padded.set(bytes.subarray(0, 0x4000));
        bytes = padded;
      }
    }
    ctrlEntries.push({ name: cname, data: bytes });
  }
  if (!hasNacp) {
    ctrlEntries.unshift({
      name: 'control.nacp',
      data: buildSynthesizedNacp(cleanSwitchTitleForNacp(rawStem), titleId),
    });
  }
  const ctrlNcaBlob = await buildSmallRomfsNcaBlob(2, titleId, ctrlEntries, headerKey, signal);
  const ctrlFullHash = await sha256Blob(ctrlNcaBlob, signal);
  const ctrlIdBytes = ctrlFullHash.subarray(0, 16);
  const ctrlNcaName = `${bytesToHex(ctrlIdBytes)}.nca`;

  // Build ContentMeta (.cnmt) NCA (ContentType = 1) with full hashes, ContentIds & digest footer
  const cnmtBuf = new Uint8Array(0x20 + 0x10 + 2 * 0x38 + 0x20);
  writeU64LE(cnmtBuf, 0x00, titleId);
  writeU32LE(cnmtBuf, 0x08, 0); // Version 0
  cnmtBuf[0x0c] = 0x80; // Application
  writeU16LE(cnmtBuf, 0x0e, 0x10); // Extended header size
  writeU16LE(cnmtBuf, 0x10, 2); // 2 content entries (Program + Control)
  writeU16LE(cnmtBuf, 0x12, 0); // ContentMetaCount

  const baseTitleId = titleId & 0xfffffffffffff000n;
  writeU64LE(cnmtBuf, 0x20, baseTitleId + 0x800n); // PatchId

  const rec0 = 0x30;
  cnmtBuf.set(progFullHash, rec0 + 0x00);
  cnmtBuf.set(progIdBytes, rec0 + 0x20);
  writeU32LE(cnmtBuf, rec0 + 0x30, progNcaBlob.size & 0xffffffff);
  writeU16LE(cnmtBuf, rec0 + 0x34, Math.floor(progNcaBlob.size / 0x100000000));
  cnmtBuf[rec0 + 0x36] = 1; // ContentType: Program

  const rec1 = 0x30 + 0x38;
  cnmtBuf.set(ctrlFullHash, rec1 + 0x00);
  cnmtBuf.set(ctrlIdBytes, rec1 + 0x20);
  writeU32LE(cnmtBuf, rec1 + 0x30, ctrlNcaBlob.size & 0xffffffff);
  writeU16LE(cnmtBuf, rec1 + 0x34, Math.floor(ctrlNcaBlob.size / 0x100000000));
  cnmtBuf[rec1 + 0x36] = 3; // ContentType: Control

  const digestOff = 0x30 + 2 * 0x38;
  cnmtBuf.set(await sha256Bytes(cnmtBuf.subarray(0, digestOff)), digestOff);

  const cnmtName = `Application_${titleId.toString(16).padStart(16, '0')}.cnmt`;
  const cnmtNcaBlob = await buildSmallPfs0NcaBlob(
    1,
    titleId,
    [{ name: cnmtName, data: cnmtBuf }],
    headerKey,
    signal,
  );
  const cnmtFullHash = await sha256Blob(cnmtNcaBlob, signal);
  const cnmtNcaName = `${bytesToHex(cnmtFullHash.subarray(0, 16))}.cnmt.nca`;

  const nspHeader = buildAlignedPfs0Header([
    { name: progNcaName, size: progNcaBlob.size },
    { name: ctrlNcaName, size: ctrlNcaBlob.size },
    { name: cnmtNcaName, size: cnmtNcaBlob.size },
  ]);

  const outputBlob = new Blob(
    [nspHeader.buffer as ArrayBuffer, progNcaBlob, ctrlNcaBlob, cnmtNcaBlob],
    { type: 'application/octet-stream' },
  );

  onProgress?.(`${rawStem}.nsp`, 1);

  return {
    outputBlob,
    outputName: `${rawStem}.nsp`,
    entryCount: exefsFiles.length + romfsFiles.length,
    totalBytes: outputBlob.size,
    mode: 'exefs-romfs',
  };
}

function classifyCnmtKind(rawMetaType: number, titleId: bigint): 'base' | 'update' | 'dlc' {
  if (rawMetaType === 0x80) return 'base';
  if (rawMetaType === 0x81) return 'update';
  if (rawMetaType === 0x82) return 'dlc';
  const low = titleId & 0xfffn;
  if (low === 0n) return 'base';
  if (low === 0x800n) return 'update';
  return 'dlc';
}

function extractTitleFromNacpBytes(nacp: Uint8Array): string {
  const dec = new TextDecoder('utf-8');
  for (let lang = 0; lang < 16 && lang * 0x300 + 0x200 <= nacp.length; lang++) {
    const base = lang * 0x300;
    let end = base;
    while (end < base + 0x200 && nacp[end] !== 0) end++;
    if (end > base) {
      const s = dec.decode(nacp.subarray(base, end)).trim();
      if (s) return s;
    }
  }
  return '';
}

function sanitizeSafeName(name: string): string {
  return (name || 'switch-game').replace(/[\\/:*?"<>|]/g, '_').trim() || 'switch-game';
}

interface ScannedSplitGroup extends SwitchSplitPackageInfo {
  titleId: bigint;
  members: SwitchContainerEntry[];
}

async function scanSwitchSplitPackages(
  file: File,
  prodKeysText: string,
  signal?: AbortSignal,
): Promise<ScannedSplitGroup[]> {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
  const prodKeys = prodKeysText ? parseProdKeysMap(prodKeysText) : new Map<string, Uint8Array>();
  const headerKey = prodKeys.get('header_key');

  const entries = await readPfs0Entries(file);

  const entryByLowerName = new Map<string, SwitchContainerEntry>();
  const tikByRights = new Map<string, SwitchContainerEntry>();
  const rightsByTikStem = new Map<string, string>();
  const certByStem = new Map<string, SwitchContainerEntry>();
  const ncaEntries: SwitchContainerEntry[] = [];

  for (const e of entries) {
    const lower = e.name.toLowerCase();
    entryByLowerName.set(lower, e);
    if (lower.endsWith('.tik') && e.size >= 0x2c0) {
      const tik = new Uint8Array(await file.slice(e.offset, e.offset + 0x2c0).arrayBuffer());
      const rightsHex = bytesToHex(tik.subarray(0x2a0, 0x2b0));
      tikByRights.set(rightsHex, e);
      rightsByTikStem.set(lower.slice(0, -4), rightsHex);
    } else if (lower.endsWith('.cert')) {
      certByStem.set(lower.slice(0, -5), e);
    } else if (lower.endsWith('.nca') && e.size >= 0xc00) {
      ncaEntries.push(e);
    }
  }

  interface SplitNcaMeta {
    entry: SwitchContainerEntry;
    decHdr: Uint8Array;
    contentType: number;
    titleId: bigint;
    kaekIdx: number;
    mKeyIdx: number;
    rightsHex: string | null;
  }

  const ncaByLowerName = new Map<string, SplitNcaMeta>();
  const metaNcas: SplitNcaMeta[] = [];
  const ctrlNcas: SplitNcaMeta[] = [];

  for (const e of ncaEntries) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const rawHdr = new Uint8Array(await file.slice(e.offset, e.offset + 0xc00).arrayBuffer());
    const plainMagic = String.fromCharCode(rawHdr[0x200], rawHdr[0x201], rawHdr[0x202], rawHdr[0x203]);
    let decHdr: Uint8Array;
    if (plainMagic === 'NCA3' || plainMagic === 'NCA2') {
      decHdr = rawHdr;
    } else {
      if (!headerKey || headerKey.length < 32) {
        throw new Error('prod.keys (header_key) is required to split encrypted .nsp packages.');
      }
      decHdr = decryptNcaHeader(rawHdr, headerKey);
    }
    const contentType = decHdr[0x205];
    const titleId = readU64LEBigInt(decHdr, 0x210);
    const kaekIdx = decHdr[0x207];
    const mKeyIdx = Math.max(0, Math.max(decHdr[0x206], decHdr[0x220]) - 1);
    const rightsSlice = decHdr.subarray(0x230, 0x240);
    const rightsHex = rightsSlice.some((b) => b !== 0) ? bytesToHex(rightsSlice) : null;
    const meta: SplitNcaMeta = { entry: e, decHdr, contentType, titleId, kaekIdx, mKeyIdx, rightsHex };
    ncaByLowerName.set(e.name.toLowerCase(), meta);
    if (contentType === 1 || e.name.toLowerCase().endsWith('.cnmt.nca')) metaNcas.push(meta);
    else if (contentType === 2) ctrlNcas.push(meta);
  }

  const getNcaCtrKey = async (meta: SplitNcaMeta, encType: number): Promise<CryptoKey | null> => {
    if (encType === 1) return null;
    if (meta.rightsHex) {
      const tikE = tikByRights.get(meta.rightsHex);
      if (!tikE) throw new Error(`Missing .tik for rights ID ${meta.rightsHex}`);
      const tik = new Uint8Array(await file.slice(tikE.offset, tikE.offset + 0x2c0).arrayBuffer());
      const rawKey = aes128DecryptBlock(deriveTitleKek(prodKeys, meta.mKeyIdx), tik.subarray(0x180, 0x190));
      return importAesCtrKey(rawKey);
    }
    const kaek = deriveKeyAreaKey(prodKeys, meta.kaekIdx, meta.mKeyIdx);
    const rawKey = aes128DecryptBlock(kaek, meta.decHdr.subarray(0x320, 0x330));
    return importAesCtrKey(rawKey);
  };

  const ctrlTitleByLowerName = new Map<string, string>();
  let detectedTitle = '';
  for (const ctrl of ctrlNcas) {
    try {
      let rSec: NcaSectionInfo | null = null;
      for (let s = 0; s < 4; s++) {
        const sec = parseNcaSection(ctrl.decHdr, s);
        if (sec && sec.fsType === 0 && sec.hashType === 3) { rSec = sec; break; }
      }
      if (!rSec) continue;
      const ctrKey = await getNcaCtrKey(ctrl, rSec.encryptionType);
      const romBase = rSec.startOffset + rSec.ivfcRelOffset;
      const readRange = async (off: number, len: number) =>
        ctrKey
          ? decryptNcaCtrRange(file, ctrl.entry.offset, ctrKey, rSec!.upperNonce8, romBase + off, len)
          : new Uint8Array(await file.slice(ctrl.entry.offset + romBase + off, ctrl.entry.offset + romBase + off + len).arrayBuffer());
      const rHdr = await readRange(0, 0x50);
      const dOff = readU64LE(rHdr, 0x18);
      const dSz = readU64LE(rHdr, 0x20);
      const fOff = readU64LE(rHdr, 0x38);
      const fSz = readU64LE(rHdr, 0x40);
      const dStart = readU64LE(rHdr, 0x48);
      const [dTbl, fTbl] = await Promise.all([readRange(dOff, dSz), readRange(fOff, fSz)]);
      const utf8 = new TextDecoder('utf-8');
      const walk = async (dirOff: number) => {
        let cur = dirOff;
        while (cur !== 0xffffffff && cur + 0x18 <= dTbl.length) {
          const firstChild = readU32LE(dTbl, cur + 0x08);
          const firstFile = readU32LE(dTbl, cur + 0x0c);
          let fCur = firstFile;
          while (fCur !== 0xffffffff && fCur + 0x20 <= fTbl.length) {
            const fNext = readU32LE(fTbl, fCur + 0x04);
            const fDataOff = readU64LE(fTbl, fCur + 0x08);
            const fDataSz = readU64LE(fTbl, fCur + 0x10);
            const fNameSz = readU32LE(fTbl, fCur + 0x1c);
            const fName = utf8.decode(fTbl.subarray(fCur + 0x20, fCur + 0x20 + fNameSz));
            if (fName.toLowerCase() === 'control.nacp' && fDataSz >= 0x300) {
              const nacp = await readRange(dStart + fDataOff, 0x300);
              const cand = extractTitleFromNacpBytes(nacp);
              if (cand) {
                ctrlTitleByLowerName.set(ctrl.entry.name.toLowerCase(), cand);
                if (!detectedTitle) detectedTitle = cand;
                return;
              }
            }
            fCur = fNext;
          }
          if (firstChild !== 0xffffffff) await walk(firstChild);
          if (dirOff === 0) break;
          cur = readU32LE(dTbl, cur + 0x04);
        }
      };
      await walk(0);
    } catch {
      // Ignore optional title probe failure
    }
  }

  const dot = file.name.lastIndexOf('.');
  const stem = dot === -1 ? file.name : file.name.slice(0, dot);
  const baseDisplayName = sanitizeSafeName(detectedTitle || cleanSwitchTitleForNacp(stem));
  const usedNames = new Set<string>();
  const allPackages: ScannedSplitGroup[] = [];

  for (const meta of metaNcas) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    let pfsSec: NcaSectionInfo | null = null;
    for (let s = 0; s < 4; s++) {
      const sec = parseNcaSection(meta.decHdr, s);
      if (sec && sec.fsType === 1 && sec.hashType === 2) { pfsSec = sec; break; }
    }
    if (!pfsSec) continue;

    const ctrKey = await getNcaCtrKey(meta, pfsSec.encryptionType);
    const pfsBase = pfsSec.startOffset + pfsSec.pfs0Offset;
    const readPfsRange = async (off: number, len: number) =>
      ctrKey
        ? decryptNcaCtrRange(file, meta.entry.offset, ctrKey, pfsSec!.upperNonce8, pfsBase + off, len)
        : new Uint8Array(await file.slice(meta.entry.offset + pfsBase + off, meta.entry.offset + pfsBase + off + len).arrayBuffer());

    const pfsPrefix = await readPfsRange(0, 0x10);
    if (String.fromCharCode(pfsPrefix[0], pfsPrefix[1], pfsPrefix[2], pfsPrefix[3]) !== 'PFS0') continue;

    const fCount = readU32LE(pfsPrefix, 4);
    const strSize = readU32LE(pfsPrefix, 8);
    const tblSize = fCount * 0x18 + strSize;
    const tbl = await readPfsRange(0x10, tblSize);
    const strBytes = tbl.subarray(fCount * 0x18);
    const dataBase = 0x10 + tblSize;

    let cnmtBytes: Uint8Array | null = null;
    for (let i = 0; i < fCount; i++) {
      const fOff = readU64LE(tbl, i * 0x18);
      const fSz = readU64LE(tbl, i * 0x18 + 8);
      const nOff = readU32LE(tbl, i * 0x18 + 16);
      const fn = readCString(strBytes, nOff);
      if (fn.toLowerCase().endsWith('.cnmt') && fSz >= 0x20) {
        cnmtBytes = await readPfsRange(dataBase + fOff, fSz);
        break;
      }
    }
    if (!cnmtBytes || cnmtBytes.length < 0x20) continue;

    const tid = readU64LEBigInt(cnmtBytes, 0x00);
    const version = readU32LE(cnmtBytes, 0x08);
    const rawMetaType = cnmtBytes[0x0c];
    const extSize = readU16LE(cnmtBytes, 0x0e);
    const contentCount = readU16LE(cnmtBytes, 0x10);
    const kind = classifyCnmtKind(rawMetaType, tid);

    const groupMembers = new Map<string, SwitchContainerEntry>();
    const groupRights = new Set<string>();
    if (meta.rightsHex) groupRights.add(meta.rightsHex);

    let pkgTitle = '';
    const tblOff = 0x20 + extSize;
    for (let c = 0; c < contentCount; c++) {
      const recOff = tblOff + c * 0x38;
      if (recOff + 0x38 > cnmtBytes.length) break;
      const contentId = bytesToHex(cnmtBytes.subarray(recOff + 0x20, recOff + 0x30));
      const ncaKey = `${contentId}.nca`;
      const ce = entryByLowerName.get(ncaKey);
      if (ce) {
        groupMembers.set(ce.name, ce);
        const subMeta = ncaByLowerName.get(ncaKey);
        if (subMeta?.rightsHex) groupRights.add(subMeta.rightsHex);
        const ctTitle = ctrlTitleByLowerName.get(ncaKey);
        if (!pkgTitle && ctTitle) pkgTitle = ctTitle;
      }
    }
    groupMembers.set(meta.entry.name, meta.entry);

    const tidHexLower = tid.toString(16).padStart(16, '0');
    for (const rHex of groupRights) {
      const tikE = tikByRights.get(rHex);
      if (tikE) {
        groupMembers.set(tikE.name, tikE);
        const tStem = tikE.name.toLowerCase().replace(/\.tik$/i, '');
        const certE = certByStem.get(tStem) ?? certByStem.get(rHex);
        if (certE) groupMembers.set(certE.name, certE);
      }
    }
    for (const [tStem, rHex] of rightsByTikStem) {
      if (tStem.startsWith(tidHexLower)) {
        const tikE = tikByRights.get(rHex);
        if (tikE && !groupMembers.has(tikE.name)) {
          groupMembers.set(tikE.name, tikE);
          const certE = certByStem.get(tStem);
          if (certE) groupMembers.set(certE.name, certE);
        }
      }
    }

    if (!pkgTitle) pkgTitle = baseDisplayName;
    const safePkgTitle = sanitizeSafeName(pkgTitle);
    const kindTag = kind === 'base' ? 'Base' : kind === 'update' ? 'Update' : 'DLC';
    const tidUpper = tidHexLower.toUpperCase();
    let outName = `${safePkgTitle} [${kindTag}][${tidUpper}][v${version}].nsp`;
    let dedup = 2;
    while (usedNames.has(outName.toLowerCase())) {
      outName = `${safePkgTitle} [${kindTag}][${tidUpper}][v${version}]_${dedup}.nsp`;
      dedup++;
    }
    usedNames.add(outName.toLowerCase());

    const memberArr = Array.from(groupMembers.values());
    const totalBytes = memberArr.reduce((s, m) => s + m.size, 0);

    allPackages.push({
      id: meta.entry.name,
      kind,
      titleId: tid,
      titleIdHex: tidHexLower,
      version,
      title: pkgTitle,
      outputName: outName,
      totalBytes,
      memberCount: memberArr.length,
      members: memberArr,
    });
  }

  allPackages.sort((a, b) => {
    const rank = (k: 'base' | 'update' | 'dlc') => (k === 'base' ? 0 : k === 'update' ? 1 : 2);
    const dr = rank(a.kind) - rank(b.kind);
    if (dr !== 0) return dr;
    if (a.titleId !== b.titleId) return a.titleId < b.titleId ? -1 : 1;
    return a.version - b.version;
  });

  return allPackages;
}

export async function inspectSwitchPackages(
  file: File,
  prodKeysText: string,
): Promise<SwitchSplitPackageInfo[]> {
  const groups = await scanSwitchSplitPackages(file, prodKeysText);
  return groups.map(({ titleId: _tid, members: _m, ...info }) => info);
}

export async function splitSwitchPackage(
  file: File,
  prodKeysText: string,
  splitTarget: SwitchSplitTarget | string[] = 'all',
  onProgress?: (msg: string, fraction: number) => void,
  signal?: AbortSignal,
): Promise<SwitchSplitResult> {
  onProgress?.('Scanning NSP entries...', 0.05);
  const allPackages = await scanSwitchSplitPackages(file, prodKeysText, signal);

  const selectedIdSet = Array.isArray(splitTarget)
    ? new Set(splitTarget.map((id) => id.toLowerCase()))
    : null;
  const selected = allPackages.filter((g) => {
    if (selectedIdSet) return selectedIdSet.has(g.id.toLowerCase());
    return splitTarget === 'all' || g.kind === splitTarget;
  });

  if (selected.length === 0) {
    if (selectedIdSet) throw new Error('No packages selected to extract.');
    if (splitTarget === 'base') throw new Error('No Base game found inside this .nsp.');
    if (splitTarget === 'update') throw new Error('No Update found inside this .nsp.');
    if (splitTarget === 'dlc') throw new Error('No DLC found inside this .nsp.');
    throw new Error('No valid ContentMeta (.cnmt.nca) packages found inside this .nsp.');
  }

  let totalMembers = 0;
  const outputs: SwitchSplitOutputItem[] = selected.map((pkg, idx) => {
    totalMembers += pkg.members.length;
    onProgress?.(`Building ${pkg.outputName}`, 0.5 + ((idx + 1) / selected.length) * 0.5);
    const hdr = buildAlignedPfs0Header(pkg.members.map((m) => ({ name: m.name, size: m.size })));
    const parts: BlobPart[] = [
      hdr.buffer as ArrayBuffer,
      ...pkg.members.map((m) => file.slice(m.offset, m.offset + m.size)),
    ];
    return {
      outputBlob: new Blob(parts, { type: 'application/octet-stream' }),
      outputName: pkg.outputName,
      kind: pkg.kind,
      titleIdHex: pkg.titleIdHex,
      version: pkg.version,
      memberCount: pkg.members.length,
    };
  });

  onProgress?.('Done', 1);
  return { outputs, totalMembers };
}

export function validateProdKeys(text: string): { keyCount: number; hasHeaderKey: boolean } {
  let keyCount = 0;
  let hasHeaderKey = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim().toLowerCase();
    const v = line.slice(eq + 1).trim();
    if (/^[0-9a-fA-F]+$/.test(v)) {
      keyCount++;
      if (k === 'header_key') hasHeaderKey = true;
    }
  }
  return { keyCount, hasHeaderKey };
}
