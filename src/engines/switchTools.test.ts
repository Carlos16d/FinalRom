import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractSwitchExeFsRomFsZip,
  inspectSwitchPackages,
  packFolderToNsp,
  readPfs0Entries,
  splitSwitchPackage,
} from './switchTools';
import { decryptNcaHeader, encryptNca3Header, sha256Bytes } from './switchCrypto';

function makeFile(relPath: string, data: Uint8Array): File {
  const parts = relPath.split('/');
  const baseName = parts[parts.length - 1];
  const file = new File([data], baseName, { type: 'application/octet-stream' });
  Object.defineProperty(file, 'webkitRelativePath', {
    value: relPath,
    configurable: true,
  });
  return file;
}

function deterministicBytes(len: number, seed: number): Uint8Array {
  const out = new Uint8Array(len);
  let s = seed >>> 0;
  for (let i = 0; i < len; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    out[i] = (s >>> 24) & 0xff;
  }
  return out;
}

function makeNpdm(titleId: bigint): Uint8Array {
  const npdm = new Uint8Array(0x100);
  npdm[0] = 0x4d; npdm[1] = 0x45; npdm[2] = 0x54; npdm[3] = 0x41; // META
  const dv = new DataView(npdm.buffer);
  dv.setUint32(0x70, 0x80, true); // ACI0 offset
  dv.setUint32(0x74, 0x80, true); // ACI0 size
  npdm[0x80] = 0x41; npdm[0x81] = 0x43; npdm[0x82] = 0x49; npdm[0x83] = 0x30; // ACI0
  dv.setBigUint64(0x90, titleId, true);
  return npdm;
}

function parsePfs0FromBytes(bytes: Uint8Array): Array<{ name: string; offset: number; size: number; data: Uint8Array }> {
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  assert.equal(magic, 'PFS0');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const count = dv.getUint32(0x04, true);
  const strSize = dv.getUint32(0x08, true);
  const entryTblOff = 0x10;
  const strTblOff = entryTblOff + count * 0x18;
  const dataOff = strTblOff + strSize;
  const dec = new TextDecoder('utf-8');
  const out: Array<{ name: string; offset: number; size: number; data: Uint8Array }> = [];
  for (let i = 0; i < count; i++) {
    const eOff = entryTblOff + i * 0x18;
    const relOff = Number(dv.getBigUint64(eOff, true));
    const size = Number(dv.getBigUint64(eOff + 8, true));
    const nameOff = dv.getUint32(eOff + 16, true);
    let nameEnd = strTblOff + nameOff;
    while (nameEnd < dataOff && bytes[nameEnd] !== 0) nameEnd++;
    const name = dec.decode(bytes.subarray(strTblOff + nameOff, nameEnd));
    out.push({
      name,
      offset: dataOff + relOff,
      size,
      data: bytes.subarray(dataOff + relOff, dataOff + relOff + size),
    });
  }
  return out;
}

function parseStoreZip(zipBytes: Uint8Array): Map<string, Uint8Array> {
  const dv = new DataView(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength);
  let pos = 0;
  const result = new Map<string, Uint8Array>();
  const dec = new TextDecoder('utf-8');
  while (pos + 4 <= zipBytes.length) {
    const sig = dv.getUint32(pos, true);
    if (sig !== 0x04034b50) break;
    const nameLen = dv.getUint16(pos + 26, true);
    const extraLen = dv.getUint16(pos + 28, true);
    const compSize = dv.getUint32(pos + 18, true);
    const name = dec.decode(zipBytes.subarray(pos + 30, pos + 30 + nameLen));
    const dataStart = pos + 30 + nameLen + extraLen;
    result.set(name, zipBytes.subarray(dataStart, dataStart + compSize));
    pos = dataStart + compSize;
  }
  return result;
}

async function verifyHierarchicalSha256Section(ncaBytes: Uint8Array, plainHeader: Uint8Array, secIdx: number): Promise<Uint8Array> {
  const dv = new DataView(plainHeader.buffer, plainHeader.byteOffset, plainHeader.byteLength);
  const startSec = dv.getUint32(0x240 + secIdx * 16, true);
  const endSec = dv.getUint32(0x240 + secIdx * 16 + 4, true);
  const enabled = dv.getUint32(0x240 + secIdx * 16 + 8, true);
  assert.equal(enabled, 1);
  const secStart = startSec * 0x200;
  const secEnd = endSec * 0x200;
  assert.ok(secEnd <= ncaBytes.length);

  const fsHdr = plainHeader.subarray(0x400 + secIdx * 0x200, 0x400 + (secIdx + 1) * 0x200);
  const expectedSecHash = plainHeader.subarray(0x280 + secIdx * 0x20, 0x280 + (secIdx + 1) * 0x20);
  assert.deepEqual(await sha256Bytes(fsHdr), expectedSecHash, `SectionHashes[${secIdx}] mismatch`);

  const fsDv = new DataView(fsHdr.buffer, fsHdr.byteOffset, fsHdr.byteLength);
  assert.equal(fsHdr[0x02], 1); // PFS0
  assert.equal(fsHdr[0x03], 2); // HierarchicalSha256
  assert.equal(fsHdr[0x04], 1); // None

  const masterHash = fsHdr.subarray(0x08, 0x28);
  const blockSize = fsDv.getUint32(0x28, true);
  const layer0Off = Number(fsDv.getBigUint64(0x30, true));
  const layer0Size = Number(fsDv.getBigUint64(0x38, true));
  const layer1Off = Number(fsDv.getBigUint64(0x40, true));
  const layer1Size = Number(fsDv.getBigUint64(0x48, true));

  const hashTable = ncaBytes.subarray(secStart + layer0Off, secStart + layer0Off + layer0Size);
  assert.deepEqual(await sha256Bytes(hashTable), masterHash, 'HierarchicalSha256 MasterHash mismatch');

  const pfs0Bytes = ncaBytes.subarray(secStart + layer1Off, secStart + layer1Off + layer1Size);
  const blockCount = Math.ceil(layer1Size / blockSize);
  assert.equal(layer0Size, blockCount * 32);

  for (let b = 0; b < blockCount; b++) {
    const start = b * blockSize;
    const end = Math.min(layer1Size, start + blockSize);
    const digest = await sha256Bytes(pfs0Bytes.subarray(start, end));
    assert.deepEqual(digest, hashTable.subarray(b * 32, (b + 1) * 32), `HierarchicalSha256 block ${b} mismatch`);
  }
  return pfs0Bytes;
}

async function verifyIvfcRomfsSection(ncaBytes: Uint8Array, plainHeader: Uint8Array, secIdx: number): Promise<Uint8Array> {
  const dv = new DataView(plainHeader.buffer, plainHeader.byteOffset, plainHeader.byteLength);
  const startSec = dv.getUint32(0x240 + secIdx * 16, true);
  const endSec = dv.getUint32(0x240 + secIdx * 16 + 4, true);
  const secStart = startSec * 0x200;
  const secEnd = endSec * 0x200;
  assert.ok(secEnd <= ncaBytes.length);

  const fsHdr = plainHeader.subarray(0x400 + secIdx * 0x200, 0x400 + (secIdx + 1) * 0x200);
  const expectedSecHash = plainHeader.subarray(0x280 + secIdx * 0x20, 0x280 + (secIdx + 1) * 0x20);
  assert.deepEqual(await sha256Bytes(fsHdr), expectedSecHash, `SectionHashes[${secIdx}] mismatch`);

  const fsDv = new DataView(fsHdr.buffer, fsHdr.byteOffset, fsHdr.byteLength);
  assert.equal(fsHdr[0x02], 0); // RomFS
  assert.equal(fsHdr[0x03], 3); // HierarchicalIntegrity
  assert.equal(String.fromCharCode(fsHdr[8], fsHdr[9], fsHdr[10], fsHdr[11]), 'IVFC');
  const blockSize = 1 << fsDv.getUint32(0x18 + 16, true);
  assert.equal(blockSize, 0x4000);

  const levels: Array<{ offset: number; size: number }> = [];
  for (let l = 0; l < 6; l++) {
    const off = 0x18 + l * 0x18;
    levels.push({
      offset: Number(fsDv.getBigUint64(off, true)),
      size: Number(fsDv.getBigUint64(off + 8, true)),
    });
  }
  assert.equal(levels[5].size % blockSize, 0, 'RomFS Level 5 size must align to IVFC block');

  const lvl0 = ncaBytes.subarray(secStart + levels[0].offset, secStart + levels[0].offset + levels[0].size);
  assert.deepEqual(await sha256Bytes(lvl0), fsHdr.subarray(0xc0, 0xe0), 'IVFC MasterHash mismatch');

  for (let l = 0; l < 5; l++) {
    const parent = ncaBytes.subarray(secStart + levels[l].offset, secStart + levels[l].offset + levels[l].size);
    const child = ncaBytes.subarray(secStart + levels[l + 1].offset, secStart + levels[l + 1].offset + levels[l + 1].size);
    const blocks = Math.ceil(levels[l + 1].size / blockSize);
    for (let b = 0; b < blocks; b++) {
      const slice = child.subarray(b * blockSize, Math.min(child.length, (b + 1) * blockSize));
      const digest = await sha256Bytes(slice);
      assert.deepEqual(digest, parent.subarray(b * 32, (b + 1) * 32), `IVFC level ${l}->${l + 1} block ${b} mismatch`);
    }
  }
  return ncaBytes.subarray(secStart + levels[5].offset, secStart + levels[5].offset + levels[5].size);
}

function parseRomfsFilesFromBytes(romfs: Uint8Array): Map<string, Uint8Array> {
  const dv = new DataView(romfs.buffer, romfs.byteOffset, romfs.byteLength);
  const dOff = Number(dv.getBigUint64(0x18, true));
  const dSz = Number(dv.getBigUint64(0x20, true));
  const fOff = Number(dv.getBigUint64(0x38, true));
  const fSz = Number(dv.getBigUint64(0x40, true));
  const dataStart = Number(dv.getBigUint64(0x48, true));
  const dTbl = romfs.subarray(dOff, dOff + dSz);
  const fTbl = romfs.subarray(fOff, fOff + fSz);
  const dDv = new DataView(dTbl.buffer, dTbl.byteOffset, dTbl.byteLength);
  const fDv = new DataView(fTbl.buffer, fTbl.byteOffset, fTbl.byteLength);
  const dec = new TextDecoder('utf-8');
  const out = new Map<string, Uint8Array>();

  const walk = (dirOff: number, prefix: string) => {
    let cur = dirOff;
    while (cur !== 0xffffffff && cur + 0x18 <= dTbl.length) {
      const nextSib = dDv.getUint32(cur + 0x04, true);
      const firstChild = dDv.getUint32(cur + 0x08, true);
      const firstFile = dDv.getUint32(cur + 0x0c, true);
      const nameSz = dDv.getUint32(cur + 0x14, true);
      const dName = dirOff === 0 ? '' : dec.decode(dTbl.subarray(cur + 0x18, cur + 0x18 + nameSz));
      const nextPrefix = dName ? (prefix ? `${prefix}/${dName}` : dName) : prefix;

      let fCur = firstFile;
      while (fCur !== 0xffffffff && fCur + 0x20 <= fTbl.length) {
        const fNext = fDv.getUint32(fCur + 0x04, true);
        const fDataOff = Number(fDv.getBigUint64(fCur + 0x08, true));
        const fDataSz = Number(fDv.getBigUint64(fCur + 0x10, true));
        const fNameSz = fDv.getUint32(fCur + 0x1c, true);
        const fName = dec.decode(fTbl.subarray(fCur + 0x20, fCur + 0x20 + fNameSz));
        const fullName = nextPrefix ? `${nextPrefix}/${fName}` : fName;
        out.set(fullName, romfs.subarray(dataStart + fDataOff, dataStart + fDataOff + fDataSz));
        fCur = fNext;
      }

      if (firstChild !== 0xffffffff) walk(firstChild, nextPrefix);
      if (dirOff === 0) break;
      cur = nextSib;
    }
  };
  walk(0, '');
  return out;
}

test('packFolderToNsp produces spec-compliant 3-NCA Switch NSP and round-trips cleanly', async () => {
  const titleId = 0x01007ef00011e000n;
  const mainBin = deterministicBytes(70_000, 1337); // spans 2 64 KiB HierarchicalSha256 blocks (unpadded tail)
  const sdkBin = deterministicBytes(123, 42);
  const romBoot = deterministicBytes(333, 99);
  const romStage = deterministicBytes(40_000, 2025); // spans 3 16 KiB IVFC blocks
  const iconBin = deterministicBytes(1024, 555);
  const emptyBin = new Uint8Array(0);

  const folderFiles = [
    makeFile('MyGame_folder/exefs/main.npdm', makeNpdm(titleId)),
    makeFile('MyGame_folder/exefs/main', mainBin),
    makeFile('MyGame_folder/exefs/sdk', sdkBin),
    makeFile('MyGame_folder/romfs/boot.bin', romBoot),
    makeFile('MyGame_folder/romfs/levels/world1/stage.dat', romStage),
    makeFile('MyGame_folder/romfs/empty.bin', emptyBin),
    makeFile('MyGame_folder/control/icon_AmericanEnglish.dat', iconBin),
  ];

  const headerKeyHex = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
  const prodKeysText = `header_key = ${headerKeyHex}\n`;
  const headerKey = new Uint8Array(32);
  for (let i = 0; i < 32; i++) headerKey[i] = parseInt(headerKeyHex.slice(i * 2, i * 2 + 2), 16);

  const packed = await packFolderToNsp(folderFiles, 'MyGame_folder', undefined, undefined, prodKeysText);
  assert.equal(packed.mode, 'exefs-romfs');
  assert.equal(packed.outputName, 'MyGame.nsp');

  const nspBytes = new Uint8Array(await packed.outputBlob.arrayBuffer());
  const nspEntries = parsePfs0FromBytes(nspBytes);
  assert.equal(nspEntries.length, 3, 'NSP must contain Program NCA, Control NCA, and Meta .cnmt.nca');

  const cnmtEntry = nspEntries.find((e) => e.name.endsWith('.cnmt.nca'));
  assert.ok(cnmtEntry, 'Meta .cnmt.nca missing');

  // Verify every NCA filename matches SHA-256(entire NCA)[0..16]
  const ncaHashes = new Map<string, Uint8Array>();
  for (const e of nspEntries) {
    const fullHash = await sha256Bytes(e.data);
    const idHex = Array.from(fullHash.subarray(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
    assert.ok(e.name.startsWith(idHex), `NCA filename ${e.name} does not match full SHA-256 prefix ${idHex}`);
    ncaHashes.set(e.name, fullHash);
  }

  // Decrypt & validate all 3 NCAs
  const byType = new Map<number, { entry: (typeof nspEntries)[0]; plainHdr: Uint8Array }>();
  for (const e of nspEntries) {
    const plainHdr = decryptNcaHeader(e.data.subarray(0, 0xc00), headerKey);
    assert.equal(String.fromCharCode(plainHdr[0x200], plainHdr[0x201], plainHdr[0x202], plainHdr[0x203]), 'NCA3');
    const hdrDv = new DataView(plainHdr.buffer, plainHdr.byteOffset, plainHdr.byteLength);
    assert.equal(Number(hdrDv.getBigUint64(0x208, true)), e.size, 'NCA ContentSize at 0x208 must equal exact NCA byte length');
    assert.equal(hdrDv.getBigUint64(0x210, true), titleId, 'NCA ProgramId mismatch');
    assert.equal(hdrDv.getUint32(0x218, true), 0, 'ContentIndex must be 0');
    assert.equal(hdrDv.getUint32(0x21c, true), 0x000c1100, 'SdkAddonVersion mismatch');
    byType.set(plainHdr[0x205], { entry: e, plainHdr });
  }

  const prog = byType.get(0);
  const ctrl = byType.get(2);
  const meta = byType.get(1);
  assert.ok(prog && ctrl && meta, 'Expected Program(0), Control(2), and Meta(1) NCAs');

  // Verify Program ExeFS (Section 0) & RomFS (Section 1)
  const exefsPfs0 = await verifyHierarchicalSha256Section(prog.entry.data, prog.plainHdr, 0);
  const exefsFiles = parsePfs0FromBytes(exefsPfs0);
  assert.deepEqual(exefsFiles.map((f) => f.name), ['main', 'main.npdm', 'sdk']);
  assert.deepEqual(exefsFiles[0].data, mainBin);
  assert.deepEqual(exefsFiles[2].data, sdkBin);
  await verifyIvfcRomfsSection(prog.entry.data, prog.plainHdr, 1);

  // Verify Control NCA (IVFC RomFS Section 0) + control.nacp + icon
  const ctrlRomfs = await verifyIvfcRomfsSection(ctrl.entry.data, ctrl.plainHdr, 0);
  const ctrlFiles = parseRomfsFilesFromBytes(ctrlRomfs);
  const nacp = ctrlFiles.get('control.nacp');
  assert.ok(nacp, 'control.nacp missing in Control RomFS');
  assert.equal(nacp.length, 0x4000);
  const nacpDv = new DataView(nacp.buffer, nacp.byteOffset, nacp.byteLength);
  assert.equal(new TextDecoder().decode(nacp.subarray(0, 6)), 'MyGame');
  assert.equal(nacpDv.getUint32(0x302c, true), 0x0000ffff);
  assert.equal(new TextDecoder().decode(nacp.subarray(0x3060, 0x3065)), '1.0.0');
  assert.deepEqual(ctrlFiles.get('icon_AmericanEnglish.dat'), iconBin);

  // Verify Meta CNMT NCA + full hashes + ContentIds + digest footer
  const metaPfs0 = await verifyHierarchicalSha256Section(meta.entry.data, meta.plainHdr, 0);
  const metaFiles = parsePfs0FromBytes(metaPfs0);
  assert.equal(metaFiles[0].name, 'Application_01007ef00011e000.cnmt');
  const cnmt = metaFiles[0].data;
  const cnmtDv = new DataView(cnmt.buffer, cnmt.byteOffset, cnmt.byteLength);
  assert.equal(cnmt.length, 0x20 + 0x10 + 2 * 0x38 + 0x20);
  assert.equal(cnmtDv.getBigUint64(0x00, true), titleId);
  assert.equal(cnmt[0x0c], 0x80); // Application
  assert.equal(cnmtDv.getUint16(0x0e, true), 0x10);
  assert.equal(cnmtDv.getUint16(0x10, true), 2); // Program + Control
  assert.equal(cnmtDv.getBigUint64(0x20, true), titleId + 0x800n);

  // CNMT Record 0: Program
  assert.deepEqual(cnmt.subarray(0x30, 0x50), ncaHashes.get(prog.entry.name));
  assert.equal(cnmtDv.getUint32(0x30 + 0x30, true), prog.entry.size);
  assert.equal(cnmt[0x30 + 0x36], 1);
  // CNMT Record 1: Control
  assert.deepEqual(cnmt.subarray(0x68, 0x88), ncaHashes.get(ctrl.entry.name));
  assert.equal(cnmtDv.getUint32(0x68 + 0x30, true), ctrl.entry.size);
  assert.equal(cnmt[0x68 + 0x36], 3);
  // CNMT trailing digest
  assert.deepEqual(await sha256Bytes(cnmt.subarray(0, 0xa0)), cnmt.subarray(0xa0, 0xc0));

  // Round-trip through readPfs0Entries + extractSwitchExeFsRomFsZip
  const nspFile = new File([nspBytes], 'MyGame.nsp', { type: 'application/octet-stream' });
  const parsedPfs0 = await readPfs0Entries(nspFile);
  assert.equal(parsedPfs0.length, 3);

  const exported = await extractSwitchExeFsRomFsZip([nspFile], prodKeysText, undefined, undefined, 'both');
  assert.equal(exported.entryCount, 8);
  const zipMap = parseStoreZip(new Uint8Array(await exported.outputBlob.arrayBuffer()));
  assert.deepEqual(zipMap.get('MyGame/exefs/main'), mainBin);
  assert.deepEqual(zipMap.get('MyGame/exefs/sdk'), sdkBin);
  assert.deepEqual(zipMap.get('MyGame/romfs/boot.bin'), romBoot);
  assert.deepEqual(zipMap.get('MyGame/romfs/levels/world1/stage.dat'), romStage);
  assert.equal(zipMap.get('MyGame/romfs/empty.bin')?.length, 0);
  assert.deepEqual(zipMap.get('MyGame/control/control.nacp'), nacp);
  assert.deepEqual(zipMap.get('MyGame/control/icon_AmericanEnglish.dat'), iconBin);
});

test('packFolderToNsp supports RomFS-only folder and custom control.nacp', async () => {
  const titleId = 0x0100000000010000n;
  const romData = deterministicBytes(5000, 77);
  const customNacp = new Uint8Array(0x4000);
  customNacp.set(new TextEncoder().encode('CustomTitle'), 0);

  const packed = await packFolderToNsp(
    [
      makeFile('ModFolder/romfs/data.bin', romData),
      makeFile('ModFolder/control/control.nacp', customNacp),
    ],
    'ModFolder',
  );

  const nspBytes = new Uint8Array(await packed.outputBlob.arrayBuffer());
  const entries = parsePfs0FromBytes(nspBytes);
  assert.equal(entries.length, 3);

  const byType = new Map<number, Uint8Array>();
  for (const e of entries) {
    byType.set(e.data[0x205], e.data);
  }
  const prog = byType.get(0)!;
  const ctrl = byType.get(2)!;
  assert.ok(prog && ctrl);
  await verifyIvfcRomfsSection(prog, prog.subarray(0, 0xc00), 0);
  const ctrlRomfs = await verifyIvfcRomfsSection(ctrl, ctrl.subarray(0, 0xc00), 0);
  const ctrlFiles = parseRomfsFilesFromBytes(ctrlRomfs);
  const nacp = ctrlFiles.get('control.nacp');
  assert.ok(nacp);
  assert.equal(new TextDecoder().decode(nacp.subarray(0, 11)), 'CustomTitle');
  assert.equal(new DataView(prog.buffer, prog.byteOffset, prog.byteLength).getBigUint64(0x210, true), titleId);
});

function buildRawPfs0Bytes(entries: Array<{ name: string; data: Uint8Array }>): Uint8Array {
  const enc = new TextEncoder();
  const names = entries.map((e) => enc.encode(e.name));
  let strLen = 0;
  const nameOffs: number[] = [];
  for (const n of names) {
    nameOffs.push(strLen);
    strLen += n.length + 1;
  }
  const tblLen = entries.length * 0x18;
  const rawHdr = 0x10 + tblLen + strLen;
  const alignedHdr = Math.max(0x40, Math.ceil(rawHdr / 0x20) * 0x20);
  const dataLen = entries.reduce((s, e) => s + e.data.length, 0);
  const out = new Uint8Array(alignedHdr + dataLen);
  out[0] = 0x50; out[1] = 0x46; out[2] = 0x53; out[3] = 0x30; // PFS0
  const dv = new DataView(out.buffer);
  dv.setUint32(0x04, entries.length, true);
  dv.setUint32(0x08, alignedHdr - 0x10 - tblLen, true);
  let rel = 0;
  for (let i = 0; i < entries.length; i++) {
    const off = 0x10 + i * 0x18;
    dv.setBigUint64(off, BigInt(rel), true);
    dv.setBigUint64(off + 8, BigInt(entries[i].data.length), true);
    dv.setUint32(off + 16, nameOffs[i], true);
    out.set(names[i], 0x10 + tblLen + nameOffs[i]);
    out.set(entries[i].data, alignedHdr + rel);
    rel += entries[i].data.length;
  }
  return out;
}

function buildMinimalCnmtNca(
  titleId: bigint,
  version: number,
  metaType: number,
  contentIdsHex: string[],
  headerKey?: Uint8Array,
): Uint8Array {
  const extSize = 0x10;
  const cnmtLen = 0x20 + extSize + contentIdsHex.length * 0x38 + 0x20;
  const cnmt = new Uint8Array(cnmtLen);
  const cdv = new DataView(cnmt.buffer);
  cdv.setBigUint64(0x00, titleId, true);
  cdv.setUint32(0x08, version, true);
  cnmt[0x0c] = metaType;
  cdv.setUint16(0x0e, extSize, true);
  cdv.setUint16(0x10, contentIdsHex.length, true);
  for (let i = 0; i < contentIdsHex.length; i++) {
    const recOff = 0x20 + extSize + i * 0x38;
    for (let b = 0; b < 16; b++) {
      cnmt[recOff + 0x20 + b] = parseInt(contentIdsHex[i].slice(b * 2, b * 2 + 2), 16);
    }
  }
  const typePrefix = metaType === 0x81 ? 'Patch' : metaType === 0x82 ? 'AddOnContent' : 'Application';
  const cnmtName = `${typePrefix}_${titleId.toString(16).padStart(16, '0')}.cnmt`;
  const pfs0 = buildRawPfs0Bytes([{ name: cnmtName, data: cnmt }]);
  const ncaSize = 0xc00 + 0x200 + Math.ceil(pfs0.length / 0x200) * 0x200;
  const hdr = new Uint8Array(0xc00);
  hdr[0x200] = 0x4e; hdr[0x201] = 0x43; hdr[0x202] = 0x41; hdr[0x203] = 0x33;
  hdr[0x205] = 1; // Meta
  const hdv = new DataView(hdr.buffer);
  hdv.setBigUint64(0x208, BigInt(ncaSize), true);
  hdv.setBigUint64(0x210, titleId, true);
  hdv.setUint32(0x240, 0xc00 / 0x200, true);
  hdv.setUint32(0x244, ncaSize / 0x200, true);
  hdv.setUint32(0x248, 1, true);
  hdr[0x402] = 1; // PFS0
  hdr[0x403] = 2; // HierarchicalSha256
  hdr[0x404] = 1; // None
  hdv.setBigUint64(0x430, 0n, true);
  hdv.setBigUint64(0x438, 0x20n, true);
  hdv.setBigUint64(0x440, 0x200n, true);
  hdv.setBigUint64(0x448, BigInt(pfs0.length), true);
  const finalHdr = headerKey ? encryptNca3Header(hdr, headerKey) : hdr;
  const out = new Uint8Array(ncaSize);
  out.set(finalHdr, 0);
  out.set(pfs0, 0xe00);
  return out;
}

function buildMinimalContentNca(
  titleId: bigint,
  headerKey?: Uint8Array,
  rightsId?: Uint8Array,
): Uint8Array {
  const hdr = new Uint8Array(0xc00);
  hdr[0x200] = 0x4e; hdr[0x201] = 0x43; hdr[0x202] = 0x41; hdr[0x203] = 0x33;
  hdr[0x205] = 0; // Program
  const hdv = new DataView(hdr.buffer);
  hdv.setBigUint64(0x208, 0xc00n, true);
  hdv.setBigUint64(0x210, titleId, true);
  if (rightsId) hdr.set(rightsId.subarray(0, 16), 0x230);
  return headerKey ? encryptNca3Header(hdr, headerKey) : hdr;
}

test('splitSwitchPackage extracts Base, Update, and DLC into standalone NSPs and filters targets', async () => {
  const headerKeyHex = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
  const prodKeysText = `header_key = ${headerKeyHex}\n`;
  const headerKey = new Uint8Array(32);
  for (let i = 0; i < 32; i++) headerKey[i] = parseInt(headerKeyHex.slice(i * 2, i * 2 + 2), 16);

  const baseTid = 0x01007ef00011e000n;
  const updTid = 0x01007ef00011e800n;
  const dlcTid = 0x01007ef00011e001n;

  const baseCid = '10000000000000000000000000000001';
  const updCid = '20000000000000000000000000000002';
  const dlcCid = '30000000000000000000000000000003';

  const rights = new Uint8Array(16);
  for (let i = 0; i < 16; i++) rights[i] = 0xa0 + i;
  const tik = new Uint8Array(0x2c0);
  tik.set(rights, 0x2a0);
  const cert = deterministicBytes(0x400, 99);
  const updTikName = '01007ef00011e8000000000000000001.tik';
  const updCertName = '01007ef00011e8000000000000000001.cert';

  const baseProg = buildMinimalContentNca(baseTid, headerKey);
  const baseCnmt = buildMinimalCnmtNca(baseTid, 0, 0x80, [baseCid], headerKey);
  const updProg = buildMinimalContentNca(updTid, headerKey, rights);
  const updCnmt = buildMinimalCnmtNca(updTid, 65536, 0x81, [updCid], headerKey);
  const dlcData = buildMinimalContentNca(dlcTid, headerKey);
  const dlcCnmt = buildMinimalCnmtNca(dlcTid, 0, 0x82, [dlcCid], headerKey);

  const superNspBytes = buildRawPfs0Bytes([
    { name: `${baseCid}.nca`, data: baseProg },
    { name: 'aaaa0000000000000000000000000001.cnmt.nca', data: baseCnmt },
    { name: `${updCid}.nca`, data: updProg },
    { name: 'bbbb0000000000000000000000000002.cnmt.nca', data: updCnmt },
    { name: updTikName, data: tik },
    { name: updCertName, data: cert },
    { name: `${dlcCid}.nca`, data: dlcData },
    { name: 'cccc0000000000000000000000000003.cnmt.nca', data: dlcCnmt },
  ]);
  const superFile = new File([superNspBytes], 'MergedGame [01007EF00011E000][merged].nsp', {
    type: 'application/octet-stream',
  });

  // 1) Inspect packages order, metadata, and sizes
  const inspected = await inspectSwitchPackages(superFile, prodKeysText);
  assert.equal(inspected.length, 3);
  assert.deepEqual(
    inspected.map((p) => p.kind),
    ['base', 'update', 'dlc'],
  );
  assert.equal(inspected[0].id, 'aaaa0000000000000000000000000001.cnmt.nca');
  assert.equal(inspected[1].id, 'bbbb0000000000000000000000000002.cnmt.nca');
  assert.equal(inspected[2].id, 'cccc0000000000000000000000000003.cnmt.nca');
  assert.equal(inspected[1].version, 65536);
  assert.ok(inspected[1].totalBytes > 0);
  assert.equal(inspected[1].memberCount, 4);

  // 2) All 3 packages
  const splitAll = await splitSwitchPackage(superFile, prodKeysText, 'all');
  assert.equal(splitAll.outputs.length, 3);
  assert.deepEqual(
    splitAll.outputs.map((o) => o.kind),
    ['base', 'update', 'dlc'],
  );

  const baseOutNames = parsePfs0FromBytes(new Uint8Array(await splitAll.outputs[0].outputBlob.arrayBuffer())).map((e) => e.name);
  assert.deepEqual(baseOutNames.sort(), [
    `${baseCid}.nca`,
    'aaaa0000000000000000000000000001.cnmt.nca',
  ]);
  assert.ok(splitAll.outputs[0].outputName.includes('[Base]'));
  assert.ok(splitAll.outputs[0].outputName.endsWith('.nsp'));

  const updOutNames = parsePfs0FromBytes(new Uint8Array(await splitAll.outputs[1].outputBlob.arrayBuffer())).map((e) => e.name);
  assert.deepEqual(updOutNames.sort(), [
    updCertName,
    updTikName,
    `${updCid}.nca`,
    'bbbb0000000000000000000000000002.cnmt.nca',
  ]);
  assert.ok(splitAll.outputs[1].outputName.includes('[Update]'));
  assert.ok(splitAll.outputs[1].outputName.includes('[v65536]'));

  const dlcOutNames = parsePfs0FromBytes(new Uint8Array(await splitAll.outputs[2].outputBlob.arrayBuffer())).map((e) => e.name);
  assert.deepEqual(dlcOutNames.sort(), [
    `${dlcCid}.nca`,
    'cccc0000000000000000000000000003.cnmt.nca',
  ]);
  assert.ok(splitAll.outputs[2].outputName.includes('[DLC]'));

  // 3) Manual ID array selection extracts only checked packages
  const selectedUpdDlc = await splitSwitchPackage(superFile, prodKeysText, [
    inspected[1].id,
    inspected[2].id,
  ]);
  assert.equal(selectedUpdDlc.outputs.length, 2);
  assert.deepEqual(
    selectedUpdDlc.outputs.map((o) => o.kind),
    ['update', 'dlc'],
  );

  await assert.rejects(
    () => splitSwitchPackage(superFile, prodKeysText, []),
    /No packages selected/,
  );

  // 4) Legacy target filtering still works
  const onlyBase = await splitSwitchPackage(superFile, prodKeysText, 'base');
  assert.equal(onlyBase.outputs.length, 1);
  assert.equal(onlyBase.outputs[0].kind, 'base');

  const onlyUpdate = await splitSwitchPackage(superFile, prodKeysText, 'update');
  assert.equal(onlyUpdate.outputs.length, 1);
  assert.equal(onlyUpdate.outputs[0].kind, 'update');

  const onlyDlc = await splitSwitchPackage(superFile, prodKeysText, 'dlc');
  assert.equal(onlyDlc.outputs.length, 1);
  assert.equal(onlyDlc.outputs[0].kind, 'dlc');

  // 5) Missing prod.keys for encrypted headers throws clear error
  await assert.rejects(
    () => splitSwitchPackage(superFile, '', 'all'),
    /prod\.keys \(header_key\)/,
  );
});

test('extractSwitchExeFsRomFsZip applies non-BKTR full-RomFS Update instead of falling back to Base size', async () => {
  const headerKeyHex = '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
  const prodKeysText = `header_key = ${headerKeyHex}\n`;

  const baseTid = 0x01007ef00011e000n;
  const updTid = 0x01007ef00011e800n;

  const baseExe = deterministicBytes(512, 11);
  const baseRom = deterministicBytes(1024, 22);
  const basePack = await packFolderToNsp(
    [
      makeFile('Game_folder/exefs/main.npdm', makeNpdm(baseTid)),
      makeFile('Game_folder/exefs/main', baseExe),
      makeFile('Game_folder/romfs/data.bin', baseRom),
    ],
    'Game_folder',
    undefined,
    undefined,
    prodKeysText,
  );

  const updExe = deterministicBytes(768, 33);
  const updRom = deterministicBytes(32768, 44);
  const updPack = await packFolderToNsp(
    [
      makeFile('Update_folder/exefs/main.npdm', makeNpdm(updTid)),
      makeFile('Update_folder/exefs/main', updExe),
      makeFile('Update_folder/romfs/data.bin', updRom),
      makeFile('Update_folder/romfs/patch_extra.bin', deterministicBytes(8192, 55)),
    ],
    'Update_folder',
    undefined,
    undefined,
    prodKeysText,
  );

  const baseFile = new File([basePack.outputBlob], 'GameBase.nsp', { type: 'application/octet-stream' });
  const updFile = new File([updPack.outputBlob], 'GameUpdate.nsp', { type: 'application/octet-stream' });

  const extracted = await extractSwitchExeFsRomFsZip(
    [baseFile, updFile],
    prodKeysText,
    undefined,
    undefined,
    'both',
  );
  assert.equal(extracted.appliedUpdate, true);
  const zipMap = parseStoreZip(new Uint8Array(await extracted.outputBlob.arrayBuffer()));
  assert.deepEqual(zipMap.get('GameBase/exefs/main'), updExe);
  assert.deepEqual(zipMap.get('GameBase/romfs/data.bin'), updRom);
  assert.equal(zipMap.get('GameBase/romfs/patch_extra.bin')?.length, 8192);
});


