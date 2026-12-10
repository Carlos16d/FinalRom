import test from 'node:test';
import assert from 'node:assert/strict';
import { createChd, extractChd } from './chd';
import { inspectChdFile } from './chdInspect';

test('CHD v4 DVD ISO round-trip preserves exact bytes and header fields', async () => {
  const payload = new Uint8Array(40 * 2048); // 80 KB (5 DVD hunks)
  for (let i = 0; i < payload.length; i++) {
    payload[i] = (i * 17 + (i >>> 8)) & 0xff;
  }
  // Embed some repeating zero blocks to exercise deflate compression
  payload.fill(0, 16384, 32768);

  const isoFile = new File([payload], 'game.iso', { type: 'application/octet-stream' });
  const created = await createChd(isoFile, { isDvd: true });

  assert.equal(created.outputName, 'game.chd');
  assert.ok(created.outputBytes > 108);
  assert.ok(created.outputBytes < payload.length);

  const chdFile = new File([created.outputBlob], created.outputName, {
    type: 'application/octet-stream',
  });
  const info = await inspectChdFile(chdFile);
  assert.equal(info.chdVersion, 4);
  assert.equal(info.isDvd, true);
  assert.equal(info.hunkBytes, 16384);
  assert.equal(info.logicalBytes, payload.length);
  assert.deepEqual(info.codecs, ['zlib']);

  const extracted = await extractChd(chdFile);
  assert.equal(extracted.outputName, 'game.iso');
  const extractedBytes = new Uint8Array(await extracted.outputBlob.arrayBuffer());
  assert.deepEqual(extractedBytes, payload);
});

test('CHD v4 CD CUE+BIN expands 2352-byte sectors to 2448-byte CD frames and extracts cleanly', async () => {
  const sectors = 12;
  const binBytes = new Uint8Array(sectors * 2352);
  for (let s = 0; s < sectors; s++) {
    binBytes.fill((s + 1) & 0xff, s * 2352, (s + 1) * 2352);
  }
  const cueText = `FILE "track01.bin" BINARY\n  TRACK 01 MODE1/2352\n    INDEX 01 00:00:00\n`;
  const binFile = new File([binBytes], 'track01.bin');
  const cueFile = new File([cueText], 'disc.cue');

  const created = await createChd(cueFile, { isDvd: false, companionFiles: [binFile] });
  assert.equal(created.outputName, 'disc.chd');

  const chdFile = new File([created.outputBlob], created.outputName);
  const info = await inspectChdFile(chdFile);
  assert.equal(info.chdVersion, 4);
  assert.equal(info.isDvd, false);
  assert.equal(info.hunkBytes, 19584);
  assert.equal(info.logicalBytes, sectors * 2448);

  const extracted = await extractChd(chdFile);
  assert.equal(extracted.outputName, 'disc.bin');
  const outBytes = new Uint8Array(await extracted.outputBlob.arrayBuffer());
  assert.equal(outBytes.length, sectors * 2448);
  // First 2352 bytes of each extracted 2448-byte frame match source track sector
  for (let s = 0; s < sectors; s++) {
    assert.deepEqual(
      outBytes.subarray(s * 2448, s * 2448 + 2352),
      binBytes.subarray(s * 2352, (s + 1) * 2352),
    );
  }
});
