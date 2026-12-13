import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

/**
 * WorkBuddy 5.13 moved its Electron payload into `versions\<version>\` and renamed
 * the binary `<product>-app.exe`; the install root keeps only a small launcher
 * that still owns the old `<product>.exe` name, and the uninstall record's
 * `DisplayIcon` still points at that launcher. Discovery therefore rejected the
 * only candidate:
 *
 *   Windows uninstall records found 1 WorkBuddy candidate, but it did not match
 *   the expected app layout (the app's exe beside a version file and
 *   resources\app.asar)
 *
 * These tests evaluate the shipped helpers, so the versioned layout is tested as
 * code rather than as a string.
 */
const source = readFileSync(new URL('../lib/bridge/host-heartbeat-sjotAEdb.js', import.meta.url), 'utf8');

function sliceFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start > 0, `${name} must exist`);
  // The helper ends at the first line that closes it in column 0.
  const end = source.indexOf('\n}', start);
  assert.ok(end > start, `${name} body must be readable`);
  return source.slice(start, end + 2);
}

/** Evaluate the helpers with an in-memory filesystem. */
function loadHelpers(tree) {
  // Windows paths are case-insensitive, and the real discovery relies on that:
  // it composes `<product>-app.exe` from the lowercase product name while the
  // installed file is `WorkBuddy-app.exe`. The stub has to behave the same way.
  const normalise = (path) => path.replace(/\/+/g, '/').toLowerCase();
  const folded = new Map(
    Object.entries(tree).map(([dir, entries]) => [
      normalise(dir),
      new Map(Object.entries(entries).map(([name, kind]) => [name.toLowerCase(), kind])),
    ]),
  );
  const join = (...parts) => parts.filter((p) => p !== '').join('/').replace(/\/+/g, '/');
  const readdirSync = (path) => {
    const entry = folded.get(normalise(path));
    if (entry === undefined) throw Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' });
    return [...entry.entries()].map(([name, kind]) => ({
      name,
      isDirectory: () => kind === 'dir',
      isFile: () => kind === 'file',
    }));
  };
  const statSync = (path) => {
    const normalised = normalise(path);
    const cut = normalised.lastIndexOf('/');
    const parent = normalised.slice(0, cut);
    const name = normalised.slice(cut + 1);
    const kind = folded.get(parent)?.get(name);
    if (kind === undefined) throw Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' });
    return { isFile: () => kind === 'file' };
  };
  const factory = new Function(
    'join',
    'readdirSync',
    'statSync',
    [sliceFunction('isProductElectronExe'), sliceFunction('compareAppVersionNames'), sliceFunction('versionedAppCandidates'), 'return { isProductElectronExe, compareAppVersionNames, versionedAppCandidates };'].join('\n'),
  );
  return factory(join, readdirSync, statSync);
}

const tree = {
  'D:/WorkBuddy': { versions: 'dir', WorkBuddy: 'file' },
  'D:/WorkBuddy/versions': { '5.12.3': 'dir', '5.13.1': 'dir', '.5.14.0.stub': 'dir' },
  'D:/WorkBuddy/versions/5.12.3': { 'WorkBuddy-app.exe': 'file', version: 'file' },
  'D:/WorkBuddy/versions/5.13.1': { 'WorkBuddy-app.exe': 'file', version: 'file' },
  'D:/WorkBuddy/versions/.5.14.0.stub': { 'WorkBuddy-app.exe': 'file' },
};

test('both executable spellings are the product', () => {
  const { isProductElectronExe } = loadHelpers(tree);
  assert.ok(isProductElectronExe('workbuddy.exe', 'workbuddy.exe'));
  assert.ok(isProductElectronExe('workbuddy-app.exe', 'workbuddy.exe'), 'the 5.13 layout name must be accepted');
  assert.ok(!isProductElectronExe('workbuddyupdate.exe', 'workbuddy.exe'));
  assert.ok(!isProductElectronExe('workbuddy-hub.exe', 'workbuddy.exe'));
});

test('version directories order newest first, numerically', () => {
  const { compareAppVersionNames } = loadHelpers(tree);
  assert.ok(compareAppVersionNames('5.13.1', '5.12.3') > 0);
  assert.ok(compareAppVersionNames('5.13.10', '5.13.9') > 0, 'numeric, not lexical');
  assert.equal(compareAppVersionNames('5.13.1', '5.13.1'), 0);
  assert.ok(compareAppVersionNames('5.13.1', 'beta') > 0, 'a numeric version beats a stray name');
});

test('the versioned layout yields the newest payload, skipping stubs', () => {
  const { versionedAppCandidates } = loadHelpers(tree);
  const found = versionedAppCandidates('D:/WorkBuddy', 'workbuddy.exe');
  // The helper composes `<product>-app.exe` from the product's lowercase name, and
  // Windows resolves those paths case-insensitively; compare accordingly.
  assert.deepEqual(found.map((p) => p.toLowerCase()), [
    'd:/workbuddy/versions/5.13.1/workbuddy-app.exe',
    'd:/workbuddy/versions/5.12.3/workbuddy-app.exe',
  ]);
  // The `.5.14.0.stub` directory is an in-progress update and must not be offered.
  assert.ok(!found.some((path) => path.includes('.stub')));
});

test('an install root without a versions directory yields nothing', () => {
  const { versionedAppCandidates } = loadHelpers({ 'C:/apps/Other': { 'Other.exe': 'file' } });
  assert.deepEqual(versionedAppCandidates('C:/apps/Other', 'workbuddy.exe'), []);
});

test('discovery falls back to the versioned layout when the launcher is rejected', () => {
  // The loop must probe the versioned payload, accept the first candidate, and
  // stop — accepting every version would trip the "more than one application"
  // rule while an update is staged.
  assert.match(source, /for \(const versioned of versionedAppCandidates\(dirname\(candidate\), this\.product\.windows\.exeBasename\)\)/u);
  assert.match(source, /if \(promoted\) continue;/u);
  assert.match(source, /Newest first, and the first accepted candidate is the answer/u);
});

test('the launcher itself is still rejected rather than trusted', () => {
  // The registry candidate keeps going through the layout check; the new probe
  // only runs after that check said `undefined`.
  const loop = source.slice(source.indexOf('async discoverWindowsApp()'), source.indexOf('async spawnPayload()'));
  assert.match(loop, /const inspection = inspectWindowsElectronCandidate\(candidate/u);
  assert.ok(loop.indexOf('inspection === void 0') < loop.indexOf('versionedAppCandidates'), 'the probe must come after the rejection');
});
