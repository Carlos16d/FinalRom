import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export const BASE_FLOOR_VERSION = Object.freeze({ major: 2, minor: 0, patch: 0 });

/**
 * Parses strings like "2.0", "v2.3", "v2.3.1" into { major, minor, patch }.
 */
export function parseVersionTuple(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const m = trimmed.match(/^v?(\d+)\.(\d+)(?:\.(\d+))?$/i);
  if (!m) return null;
  const major = Number.parseInt(m[1], 10);
  const minor = Number.parseInt(m[2], 10);
  const patch = m[3] !== undefined ? Number.parseInt(m[3], 10) : 0;
  if (!Number.isFinite(major) || !Number.isFinite(minor) || !Number.isFinite(patch)) {
    return null;
  }
  return { major, minor, patch };
}

export function compareVersions(a, b) {
  if (a.major !== b.major) return a.major < b.major ? -1 : 1;
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1;
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1;
  return 0;
}

export function formatAppVersion(v) {
  return v.patch > 0 ? `${v.major}.${v.minor}.${v.patch}` : `${v.major}.${v.minor}`;
}

/**
 * Increments version cleanly by +0.1:
 *   2.0 -> 2.1 -> ... -> 2.8 -> 2.9 -> 3.0
 */
export function incrementTenthVersion(v) {
  if (v.minor === 9) {
    return { major: v.major + 1, minor: 0, patch: 0 };
  }
  return { major: v.major, minor: v.minor + 1, patch: 0 };
}

/**
 * Computes strictly increasing Android versionCode.
 * 2.0 -> 2000, 2.1 -> 2010, ..., 2.9 -> 2090, 3.0 -> 3000.
 */
export function computeVersionCode(v, runNumber = 0) {
  const fromVer = v.major * 1000 + v.minor * 10 + Math.min(9, Math.max(0, v.patch));
  const rn = Number.parseInt(String(runNumber ?? 0), 10);
  return Math.max(Number.isFinite(rn) ? rn : 0, fromVer);
}

/**
 * Extracts explicit release versions from GitHub Release tags, titles, or "Version: vX.Y" lines.
 */
export function extractVersionsFromReleases(releases) {
  const found = [];
  if (!Array.isArray(releases)) return found;

  for (const rel of releases) {
    if (!rel || typeof rel !== 'object') continue;

    // 1. Release tagName (e.g., "v2.0")
    if (typeof rel.tagName === 'string') {
      const t = parseVersionTuple(rel.tagName);
      if (t) found.push(t);
    }

    // 2. Release title / name (e.g., "Final ROM v2.0 (Android APK)")
    if (typeof rel.name === 'string') {
      const m = rel.name.match(/\bv(\d+\.\d+(?:\.\d+)?)\b/i);
      if (m) {
        const t = parseVersionTuple(m[1]);
        if (t) found.push(t);
      }
    }

    // 3. Explicit "Version: vX.Y" marker inside release body
    if (typeof rel.body === 'string') {
      const m = rel.body.match(/Version:\s*v?(\d+\.\d+(?:\.\d+)?)/i);
      if (m) {
        const t = parseVersionTuple(m[1]);
        if (t) found.push(t);
      }
    }
  }
  return found;
}

export function resolveNextVersion({
  explicitInput = '',
  refType = '',
  refName = '',
  runNumber = 0,
  releases = [],
  floorVersion = BASE_FLOOR_VERSION,
} = {}) {
  let chosen = null;

  const manual = parseVersionTuple(explicitInput);
  if (manual) {
    chosen = manual;
  } else if (refType === 'tag') {
    const tagged = parseVersionTuple(refName);
    if (tagged) chosen = tagged;
  }

  if (!chosen) {
    const candidates = extractVersionsFromReleases(releases).filter(
      (v) => compareVersions(v, floorVersion) >= 0,
    );
    if (candidates.length === 0) {
      chosen = { ...floorVersion };
    } else {
      let highest = candidates[0];
      for (let i = 1; i < candidates.length; i++) {
        if (compareVersions(candidates[i], highest) > 0) highest = candidates[i];
      }
      chosen = incrementTenthVersion(highest);
    }
  }

  return {
    versionName: formatAppVersion(chosen),
    versionCode: computeVersionCode(chosen, runNumber),
  };
}

function fetchReleasesViaGh() {
  const releases = [];
  try {
    const latestJson = execFileSync(
      'gh',
      ['release', 'view', 'latest', '--json', 'tagName,name,body'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    if (latestJson.trim()) releases.push(JSON.parse(latestJson));
  } catch {
    // No "latest" release yet
  }

  try {
    const listJson = execFileSync(
      'gh',
      ['release', 'list', '--limit', '15', '--json', 'tagName,name'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    );
    if (listJson.trim()) {
      const arr = JSON.parse(listJson);
      if (Array.isArray(arr)) releases.push(...arr);
    }
  } catch {
    // No releases or gh unavailable locally
  }
  return releases;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let releases = [];
  if (process.env.RELEASE_METADATA_JSON) {
    try {
      const parsed = JSON.parse(process.env.RELEASE_METADATA_JSON);
      releases = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      releases = [];
    }
  } else {
    releases = fetchReleasesViaGh();
  }

  const resolved = resolveNextVersion({
    explicitInput: process.env.INPUT_VERSION ?? '',
    refType: process.env.GITHUB_REF_TYPE ?? '',
    refName: process.env.GITHUB_REF_NAME ?? '',
    runNumber: process.env.GITHUB_RUN_NUMBER ?? '0',
    releases,
  });

  if (process.env.GITHUB_ENV) {
    appendFileSync(
      process.env.GITHUB_ENV,
      `APP_VERSION=${resolved.versionName}\nVITE_APP_VERSION=${resolved.versionName}\nAPP_VERSION_CODE=${resolved.versionCode}\n`,
    );
  }
  console.log(JSON.stringify(resolved));
}
