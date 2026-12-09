// Original Xbox XDVDFS (XISO) Inspector, Shrinker, Extractor, and Packer
import { zipSync, type Zippable } from 'fflate';

const SECTOR_SIZE = 2048;
const XBOX_MAGIC = 'MICROSOFT*XBOX*MEDIA';
const CANDIDATE_OFFSETS = [
  0x0,        // Standard XISO
  0x18300000, // XGD1 full disc dump
  0x0fd90000, // XGD2 full disc dump
  0x02080000, // XGD3 full disc dump
];

export interface XdvdfsEntry {
  path: string;
  name: string;
  isDirectory: boolean;
  size: number;
  startSector: number;
}

export interface XdvdfsInfo {
  volumeOffset: number;
  hasVideoPartition: boolean;
  imageBytes: number;
  fileCount: number;
  dirCount: number;
  filesBytes: number;
  trimmedBytes: number;
  reclaimableBytes: number;
}

export interface XdvdfsListing {
  info: XdvdfsInfo;
  entries: XdvdfsEntry[];
}

function readU16LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8)) >>> 0;
}

function readU32LE(b: Uint8Array, off: number): number {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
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

function decodeWin1252(bytes: Uint8Array): string {
  try {
    return new TextDecoder('windows-1252').decode(bytes);
  } catch {
    return String.fromCharCode(...bytes);
  }
}

function encodeWin1252(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    out[i] = code <= 0xff ? code : 0x3f;
  }
  return out;
}

function matchesMagic(buf: Uint8Array, offset: number): boolean {
  if (offset + XBOX_MAGIC.length > buf.length) return false;
  for (let i = 0; i < XBOX_MAGIC.length; i++) {
    if (buf[offset + i] !== XBOX_MAGIC.charCodeAt(i)) return false;
  }
  return true;
}

export async function probeXdvdfsVolume(file: File): Promise<number | null> {
  for (const base of CANDIDATE_OFFSETS) {
    const hdrOffset = base + 32 * SECTOR_SIZE;
    if (hdrOffset + SECTOR_SIZE > file.size) continue;
    const sec = new Uint8Array(
      await file.slice(hdrOffset, hdrOffset + SECTOR_SIZE).arrayBuffer(),
    );
    if (matchesMagic(sec, 0) && matchesMagic(sec, 0x7ec)) {
      return base;
    }
  }
  return null;
}

export async function listXdvdfs(file: File): Promise<XdvdfsListing> {
  const volumeOffset = await probeXdvdfsVolume(file);
  if (volumeOffset === null) {
    throw new Error('This is not an Original Xbox disc image.');
  }

  const volOff: number = volumeOffset;
  const hdrOffset = volOff + 32 * SECTOR_SIZE;
  const volSec = new Uint8Array(
    await file.slice(hdrOffset, hdrOffset + SECTOR_SIZE).arrayBuffer(),
  );
  const rootSector = readU32LE(volSec, 0x14);
  const rootSize = readU32LE(volSec, 0x18);

  const entries: XdvdfsEntry[] = [];
  let fileCount = 0;
  let dirCount = 0;
  let filesBytes = 0;

  async function walkDir(dirSector: number, dirSize: number, prefix: string): Promise<void> {
    if (dirSector === 0 || dirSize === 0) return;
    const byteStart = volOff + dirSector * SECTOR_SIZE;
    if (byteStart + dirSize > file.size) return;
    const table = new Uint8Array(await file.slice(byteStart, byteStart + dirSize).arrayBuffer());

    const visited = new Set<number>();
    const stack: number[] = [0];

    while (stack.length > 0) {
      const byteOff = stack.pop()!;
      if (visited.has(byteOff) || byteOff + 14 > table.length) continue;
      visited.add(byteOff);

      const left = readU16LE(table, byteOff);
      const right = readU16LE(table, byteOff + 2);
      const startSector = readU32LE(table, byteOff + 4);
      const size = readU32LE(table, byteOff + 8);
      const attr = table[byteOff + 12];
      const nameLen = table[byteOff + 13];
      if (byteOff + 14 + nameLen > table.length) continue;

      const name = decodeWin1252(table.subarray(byteOff + 14, byteOff + 14 + nameLen));
      const fullPath = prefix ? `${prefix}/${name}` : name;
      const isDir = (attr & 0x10) !== 0;

      entries.push({
        path: fullPath,
        name,
        isDirectory: isDir,
        size,
        startSector,
      });

      if (isDir) {
        dirCount++;
        await walkDir(startSector, size, fullPath);
      } else {
        fileCount++;
        filesBytes += size;
      }

      if (left !== 0xffff && left !== 0) stack.push(left * 4);
      if (right !== 0xffff && right !== 0) stack.push(right * 4);
    }
  }

  await walkDir(rootSector, rootSize, '');
  entries.sort((a, b) => a.path.localeCompare(b.path));

  // Estimate lean XISO size: 34 header sectors + dir overhead + sector-aligned file sizes
  const alignedFilesBytes = entries
    .filter((e) => !e.isDirectory)
    .reduce((sum, e) => sum + Math.ceil(e.size / SECTOR_SIZE) * SECTOR_SIZE, 0);
  const estDirBytes = Math.max(SECTOR_SIZE, (dirCount + 1) * SECTOR_SIZE);
  const trimmedBytes = 33 * SECTOR_SIZE + estDirBytes + alignedFilesBytes;
  const reclaimableBytes = Math.max(0, file.size - trimmedBytes);

  return {
    info: {
      volumeOffset,
      hasVideoPartition: volumeOffset > 0,
      imageBytes: file.size,
      fileCount,
      dirCount,
      filesBytes,
      trimmedBytes,
      reclaimableBytes,
    },
    entries,
  };
}

// ---------------------------------------------------------------------------
// XDVDFS Tree Builder (shared by Shrink ISO and Pack Folder)
// ---------------------------------------------------------------------------

interface PackNode {
  name: string;
  isDirectory: boolean;
  children?: PackNode[];
  getData?: () => Promise<Blob>;
  size: number;
  startSector?: number;
}

interface BstLayoutNode {
  node: PackNode;
  nameBytes: Uint8Array;
  byteOffset: number; // within directory table
  leftIdx: number;
  rightIdx: number;
}

function buildDirectoryTable(nodes: PackNode[]): {
  table: Uint8Array;
  totalSize: number;
} {
  if (nodes.length === 0) {
    return { table: new Uint8Array(0), totalSize: 0 };
  }

  const sorted = [...nodes].sort((a, b) => {
    const ua = a.name.toUpperCase();
    const ub = b.name.toUpperCase();
    return ua < ub ? -1 : ua > ub ? 1 : 0;
  });

  const bstNodes: BstLayoutNode[] = [];
  function buildBst(lo: number, hi: number): number {
    if (lo > hi) return -1;
    const mid = (lo + hi) >> 1;
    const idx = bstNodes.length;
    const node = sorted[mid];
    bstNodes.push({
      node,
      nameBytes: encodeWin1252(node.name),
      byteOffset: 0,
      leftIdx: -1,
      rightIdx: -1,
    });
    bstNodes[idx].leftIdx = buildBst(lo, mid - 1);
    bstNodes[idx].rightIdx = buildBst(mid + 1, hi);
    return idx;
  }
  buildBst(0, sorted.length - 1);

  // Assign byte offsets respecting 2048-byte sector boundaries and 4-byte alignment
  let cursor = 0;
  for (const b of bstNodes) {
    const rawLen = 14 + b.nameBytes.length;
    const alignedLen = (rawLen + 3) & ~3;
    const sectorRem = SECTOR_SIZE - (cursor % SECTOR_SIZE);
    if (alignedLen > sectorRem && cursor % SECTOR_SIZE !== 0) {
      cursor += sectorRem; // pad to next sector with 0xFF
    }
    b.byteOffset = cursor;
    cursor += alignedLen;
  }

  const tableSize = Math.ceil(cursor / SECTOR_SIZE) * SECTOR_SIZE;
  const table = new Uint8Array(tableSize);
  table.fill(0xff);

  for (const b of bstNodes) {
    const off = b.byteOffset;
    const leftVal = b.leftIdx === -1 ? 0xffff : bstNodes[b.leftIdx].byteOffset / 4;
    const rightVal = b.rightIdx === -1 ? 0xffff : bstNodes[b.rightIdx].byteOffset / 4;
    writeU16LE(table, off, leftVal);
    writeU16LE(table, off + 2, rightVal);
    writeU32LE(table, off + 4, b.node.startSector ?? 0);
    writeU32LE(table, off + 8, b.node.size);
    table[off + 12] = b.node.isDirectory ? 0x10 : 0x20;
    table[off + 13] = b.nameBytes.length;
    table.set(b.nameBytes, off + 14);
  }

  return { table, totalSize: cursor };
}

async function buildXisoBlobFromTree(
  rootChildren: PackNode[],
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  // Collect all directories in BFS order starting at root
  const allDirs: Array<{ node: PackNode; children: PackNode[] }> = [];
  const rootNode: PackNode = { name: '', isDirectory: true, size: 0, children: rootChildren };
  const queue: Array<{ node: PackNode; children: PackNode[] }> = [
    { node: rootNode, children: rootChildren },
  ];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    allDirs.push(cur);
    for (const child of cur.children) {
      if (child.isDirectory) {
        queue.push({ node: child, children: child.children ?? [] });
      }
    }
  }

  // First pass: lay out directory sectors starting at sector 33
  let nextSector = 33;
  for (const dir of allDirs) {
    const { table, totalSize } = buildDirectoryTable(dir.children);
    const sectors = Math.ceil(table.length / SECTOR_SIZE);
    dir.node.startSector = sectors > 0 ? nextSector : 0;
    dir.node.size = totalSize;
    nextSector += sectors;
  }

  // Second pass: assign startSectors to all files
  const allFiles: PackNode[] = [];
  for (const dir of allDirs) {
    for (const child of dir.children) {
      if (!child.isDirectory) {
        child.startSector = child.size > 0 ? nextSector : 0;
        nextSector += Math.ceil(child.size / SECTOR_SIZE);
        allFiles.push(child);
      }
    }
  }

  // Build 33 header sectors (sectors 0..31 zero, sector 32 volume descriptor)
  const headerBuf = new Uint8Array(33 * SECTOR_SIZE);
  const volOff = 32 * SECTOR_SIZE;
  for (let i = 0; i < XBOX_MAGIC.length; i++) {
    headerBuf[volOff + i] = XBOX_MAGIC.charCodeAt(i);
    headerBuf[volOff + 0x7ec + i] = XBOX_MAGIC.charCodeAt(i);
  }
  writeU32LE(headerBuf, volOff + 0x14, rootNode.startSector ?? 0);
  writeU32LE(headerBuf, volOff + 0x18, rootNode.size);

  const parts: BlobPart[] = [headerBuf.buffer];

  // Emit directory tables (with startSectors now populated)
  for (const dir of allDirs) {
    const { table } = buildDirectoryTable(dir.children);
    if (table.length > 0) {
      parts.push(table.buffer as ArrayBuffer);
    }
  }

  // Emit file blobs + sector padding
  const totalFiles = allFiles.length;
  for (let i = 0; i < totalFiles; i++) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const f = allFiles[i];
    if (f.size > 0 && f.getData) {
      const blob = await f.getData();
      parts.push(blob);
      const rem = f.size % SECTOR_SIZE;
      if (rem !== 0) {
        parts.push(new Uint8Array(SECTOR_SIZE - rem).buffer);
      }
    }
    onProgress?.((i + 1) / Math.max(1, totalFiles));
    if (i % 25 === 0) await new Promise((r) => setTimeout(r, 0));
  }

  return new Blob(parts, { type: 'application/octet-stream' });
}

export async function shrinkXdvdfsToXiso(
  file: File,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const listing = await listXdvdfs(file);
  const volumeOffset = listing.info.volumeOffset;

  const dirMap = new Map<string, PackNode[]>();
  dirMap.set('', []);

  // Build directory tree from flat listing
  for (const entry of listing.entries) {
    if (entry.isDirectory) {
      dirMap.set(entry.path, []);
    }
  }

  for (const entry of listing.entries) {
    const slash = entry.path.lastIndexOf('/');
    const parentPath = slash === -1 ? '' : entry.path.slice(0, slash);
    const parentList = dirMap.get(parentPath) ?? dirMap.get('')!;
    if (entry.isDirectory) {
      parentList.push({
        name: entry.name,
        isDirectory: true,
        size: 0,
        children: dirMap.get(entry.path) ?? [],
      });
    } else {
      const byteStart = volumeOffset + entry.startSector * SECTOR_SIZE;
      parentList.push({
        name: entry.name,
        isDirectory: false,
        size: entry.size,
        getData: async () => file.slice(byteStart, byteStart + entry.size),
      });
    }
  }

  return buildXisoBlobFromTree(dirMap.get('')!, onProgress, signal);
}

export async function extractXdvdfsToZip(
  file: File,
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<{ zipBlob: Blob; fileCount: number }> {
  const listing = await listXdvdfs(file);
  const volumeOffset = listing.info.volumeOffset;
  const fileEntries = listing.entries.filter((e) => !e.isDirectory);
  const filesObj: Zippable = {};

  for (let i = 0; i < fileEntries.length; i++) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
    const entry = fileEntries[i];
    const start = volumeOffset + entry.startSector * SECTOR_SIZE;
    const bytes =
      entry.size > 0
        ? new Uint8Array(await file.slice(start, start + entry.size).arrayBuffer())
        : new Uint8Array(0);
    filesObj[entry.path] = bytes;
    onProgress?.((i + 1) / Math.max(1, fileEntries.length));
    if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0));
  }

  const zipped = zipSync(filesObj, { level: 0 }); // Store uncompressed for speed
  return {
    zipBlob: new Blob([zipped.buffer as ArrayBuffer], { type: 'application/zip' }),
    fileCount: fileEntries.length,
  };
}

export async function packFolderToXiso(
  files: File[],
  onProgress?: (fraction: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const rootChildren: PackNode[] = [];
  const dirCache = new Map<string, PackNode[]>();
  dirCache.set('', rootChildren);

  const ensureDir = (dirPath: string): PackNode[] => {
    if (dirCache.has(dirPath)) return dirCache.get(dirPath)!;
    const slash = dirPath.lastIndexOf('/');
    const parentPath = slash === -1 ? '' : dirPath.slice(0, slash);
    const name = slash === -1 ? dirPath : dirPath.slice(slash + 1);
    const parentChildren = ensureDir(parentPath);
    const children: PackNode[] = [];
    parentChildren.push({ name, isDirectory: true, size: 0, children });
    dirCache.set(dirPath, children);
    return children;
  };

  for (const f of files) {
    const rel = (f.webkitRelativePath || f.name).replace(/\\/g, '/');
    const parts = rel.split('/').filter(Boolean);
    // Strip top-level selected folder name so contents sit at XISO root
    const trimmed = parts.length > 1 ? parts.slice(1) : parts;
    if (trimmed.length === 0) continue;
    const fileName = trimmed[trimmed.length - 1];
    const dirPath = trimmed.slice(0, -1).join('/');
    const parentList = dirPath ? ensureDir(dirPath) : rootChildren;
    parentList.push({
      name: fileName,
      isDirectory: false,
      size: f.size,
      getData: async () => f,
    });
  }

  return buildXisoBlobFromTree(rootChildren, onProgress, signal);
}
