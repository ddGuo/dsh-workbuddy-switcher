import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

/**
 * Measured failure: a turn died with
 *
 *   pi-ai provider "workbuddy" has no configured model "deepseek-v4.1-flash"
 *
 * on a machine where every saved catalog and both packaged fallback lists carried
 * that id. The shim's loopback server had closed (plugin reload / restart), so
 * `shim.baseUrl()` threw, `getModels()` threw, and the pi-ai registry swallowed it:
 *
 *   getModels(provider) { try { return entry.getModels(); } catch { return []; } }
 *
 * An empty list makes every id unknown, and `UNKNOWN_MODEL` is not in the default
 * retryable codes, so a few hundred milliseconds of downtime failed the turn.
 *
 * These tests evaluate the shipped `buildPiModels` helper, so the guard is tested
 * as code rather than as a string.
 */
const source = readFileSync(new URL('../lib/bridge/index.js', import.meta.url), 'utf8');

function loadHelper() {
  const start = source.indexOf('const WORKBUDDY_UNAVAILABLE_ORIGIN');
  const fnStart = source.indexOf('function buildPiModels', start);
  assert.ok(start > 0 && fnStart > start, 'the guard constant and helper must exist');
  // The helper ends at the first closing brace in column 0 after its opening.
  const fnEnd = source.indexOf('\n}', fnStart);
  assert.ok(fnEnd > fnStart, 'the helper body must be readable');
  const originLine = source.slice(start, source.indexOf('\n', start));
  const fnText = source.slice(fnStart, fnEnd + 2);
  // eslint-disable-next-line no-new-func
  const factory = new Function(`${originLine}\n${fnText}\nreturn buildPiModels;`);
  return factory();
}

const entries = [
  { id: 'deepseek-v4.1-flash' },
  { id: 'glm-5.3' },
];

test('a live shim origin is used verbatim', () => {
  const build = loadHelper();
  const models = build(
    () => 'http://127.0.0.1:43210',
    () => entries,
    (info, baseUrl) => ({ id: info.id, baseUrl }),
  );
  assert.equal(models.length, 2);
  assert.equal(models[0].baseUrl, 'http://127.0.0.1:43210/v1');
});

test('a closed shim still yields every model id instead of throwing', () => {
  const build = loadHelper();
  let reported;
  const models = build(
    () => {
      // exactly what the shim does once its server has closed
      throw new Error('workbuddy shim has no listening address');
    },
    () => entries,
    (info, baseUrl) => ({ id: info.id, baseUrl }),
    (error) => {
      reported = error;
    },
  );

  // The ids that were "missing" are present, so pi-ai can resolve the model and
  // the failure — if the port stays dead — becomes a retryable transport error.
  assert.deepEqual(models.map((m) => m.id), ['deepseek-v4.1-flash', 'glm-5.3']);
  assert.equal(models[0].baseUrl, 'http://127.0.0.1:1/v1');
  assert.match(reported.message, /no listening address/);
});

test('the unavailable origin is loopback port 1, never a real shim port', () => {
  const start = source.indexOf('const WORKBUDDY_UNAVAILABLE_ORIGIN');
  const line = source.slice(start, source.indexOf('\n', start));
  assert.match(line, /"http:\/\/127\.0\.0\.1:1"/);
});

test('the adapter reports a closed shim once, not on every model read', () => {
  // `getModels()` is called per model resolution, so a per-call log would flood
  // the host log during a restart. The adapter keeps a single flag.
  const adapterStart = source.indexOf('function createWorkBuddyAdapter');
  const adapterEnd = source.indexOf('const profile = {', adapterStart);
  const body = source.slice(adapterStart, adapterEnd);
  assert.match(body, /let reportedUnavailable = false/);
  assert.match(body, /if \(reportedUnavailable\) return;/);
  assert.match(body, /reportedUnavailable = true;/);
});

test('an empty catalog falls back to the packaged list rather than serving none', () => {
  const adapterStart = source.indexOf('function createWorkBuddyAdapter');
  const adapterEnd = source.indexOf('const profile = {', adapterStart);
  const body = source.slice(adapterStart, adapterEnd);
  // readCatalog prefers live entries and only then the packaged fallback.
  assert.match(body, /const live = catalog\.current\(\)/);
  assert.match(body, /if \(Array\.isArray\(live\) && live\.length > 0\) return live;/);
  assert.match(body, /typeof fallback === "function" \? fallback\(\) : fallback/);
});

test('the call site hands the adapter a fallback list and a logger', () => {
  assert.match(source, /fallback: runtime\.fallback,/);
  assert.match(source, /onShimUnavailable: \(error\) => \{/);
  assert.match(source, /shim has no listening address; serving model ids with an unreachable origin/);
});
