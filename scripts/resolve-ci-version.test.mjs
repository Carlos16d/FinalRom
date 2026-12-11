import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeVersionCode,
  incrementTenthVersion,
  parseVersionTuple,
  resolveNextVersion,
} from './resolve-ci-version.mjs';

test('starts at 2.0 when previous GitHub release had no 2.x version', () => {
  const res = resolveNextVersion({
    runNumber: 39,
    releases: [
      {
        tagName: 'latest',
        name: 'Final ROM Android APK (Latest)',
        body: 'Build #38 (abc1234)',
      },
    ],
  });
  assert.equal(res.versionName, '2.0');
  assert.equal(res.versionCode, 2000);
});

test('increments automatically from 2.0 -> 2.1 -> ... -> 2.9 -> 3.0', () => {
  let releases = [];
  const expected = ['2.0', '2.1', '2.2', '2.3', '2.4', '2.5', '2.6', '2.7', '2.8', '2.9', '3.0', '3.1'];
  let prevCode = 0;

  for (const exp of expected) {
    const next = resolveNextVersion({ runNumber: 40, releases });
    assert.equal(next.versionName, exp);
    assert.ok(next.versionCode > prevCode, `versionCode must strictly increase (${next.versionCode} > ${prevCode})`);
    prevCode = next.versionCode;
    releases = [
      {
        tagName: 'latest',
        name: `Final ROM v${next.versionName} (Android APK)`,
        body: `Version: v${next.versionName} (code ${next.versionCode})\nBuild #40 (deadbee)`,
      },
    ];
  }
});

test('ignores 1.x historical tags and honors >= 2.x tags or explicit manual version', () => {
  const ignoreOld = resolveNextVersion({
    releases: [{ tagName: 'v1.4', name: 'Final ROM v1.4' }],
  });
  assert.equal(ignoreOld.versionName, '2.0');

  const tagBuild = resolveNextVersion({
    refType: 'tag',
    refName: 'v2.7',
    releases: [{ tagName: 'latest', name: 'Final ROM v2.4' }],
  });
  assert.equal(tagBuild.versionName, '2.7');
  assert.equal(tagBuild.versionCode, 2070);

  const manualBuild = resolveNextVersion({
    explicitInput: 'v3.2',
    releases: [{ tagName: 'latest', name: 'Final ROM v2.1' }],
  });
  assert.equal(manualBuild.versionName, '3.2');
  assert.equal(manualBuild.versionCode, 3020);
});

test('version helpers parse, increment, and guard runNumber monotonicity', () => {
  assert.deepEqual(parseVersionTuple('v2.5'), { major: 2, minor: 5, patch: 0 });
  assert.deepEqual(parseVersionTuple('invalid'), null);
  assert.deepEqual(incrementTenthVersion({ major: 2, minor: 9, patch: 0 }), {
    major: 3,
    minor: 0,
    patch: 0,
  });
  assert.equal(computeVersionCode({ major: 2, minor: 0, patch: 0 }, 5000), 5000);
});
