import test from 'node:test';
import assert from 'node:assert/strict';
import { extractSwitchExeFsRomFsZip, packFolderToNsp, readPfs0Entries } from './switchTools';
import { decryptNcaHeader, sha256Bytes } from './switchCrypto';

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

async function verifyIvfcRomfsSection(ncaBytes: Uint8Array, plainHeader: Uint8Array, secIdx: number): Promise<void> {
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
}

test('packFolderToNsp produces spec-compliant 3-NCA Switch NSP and round-trips cleanly', async () => {
  const titleId = 0x01007ef00011e000n;
  const mainBin = deterministicBytes(70_000, 1337); // spans 2 64 KiB HierarchicalSha256 blocks (unpadded tail)
  const sdkBin = deterministicBytes(123, 42);
  const romBoot = deterministicBytes(333, 99);
  const romStage = deterministicBytes(40_000, 2025); // spans 3 16 KiB IVFC blocks
  const emptyBin = new Uint8Array(0);

  const folderFiles = [
    makeFile('MyGame_folder/exefs/main.npdm', makeNpdm(titleId)),
    makeFile('MyGame_folder/exefs/main', mainBin),
    makeFile('MyGame_folder/exefs/sdk', sdkBin),
    makeFile('MyGame_folder/romfs/boot.bin', romBoot),
    makeFile('MyGame_folder/romfs/levels/world1/stage.dat', romStage),
    makeFile('MyGame_folder/romfs/empty.bin', emptyBin),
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

  // Verify Control NCA + control.nacp
  const ctrlPfs0 = await verifyHierarchicalSha256Section(ctrl.entry.data, ctrl.plainHdr, 0);
  const ctrlEntries = parsePfs0FromBytes(ctrlPfs0);
  assert.equal(ctrlEntries[0].name, 'control.nacp');
  assert.equal(ctrlEntries[0].size, 0x4000);
  const nacp = ctrlEntries[0].data;
  const nacpDv = new DataView(nacp.buffer, nacp.byteOffset, nacp.byteLength);
  assert.equal(new TextDecoder().decode(nacp.subarray(0, 6)), 'MyGame');
  assert.equal(nacpDv.getUint32(0x302c, true), 0x0000ffff);
  assert.equal(new TextDecoder().decode(nacp.subarray(0x3060, 0x3065)), '1.0.0');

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
  assert.equal(exported.entryCount, 6);
  const zipMap = parseStoreZip(new Uint8Array(await exported.outputBlob.arrayBuffer()));
  assert.deepEqual(zipMap.get('MyGame/exefs/main'), mainBin);
  assert.deepEqual(zipMap.get('MyGame/exefs/sdk'), sdkBin);
  assert.deepEqual(zipMap.get('MyGame/romfs/boot.bin'), romBoot);
  assert.deepEqual(zipMap.get('MyGame/romfs/levels/world1/stage.dat'), romStage);
  assert.equal(zipMap.get('MyGame/romfs/empty.bin')?.length, 0);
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
  const ctrlPfs = await verifyHierarchicalSha256Section(ctrl, ctrl.subarray(0, 0xc00), 0);
  const ctrlFiles = parsePfs0FromBytes(ctrlPfs);
  assert.equal(new TextDecoder().decode(ctrlFiles[0].data.subarray(0, 11)), 'CustomTitle');
  assert.equal(new DataView(prog.buffer, prog.byteOffset, prog.byteLength).getBigUint64(0x210, true), titleId);
});
