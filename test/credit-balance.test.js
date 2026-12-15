import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

// The number shown next to the check-in button is the account's live WorkBuddy
// credit balance, not the check-in season tally (`totalCredits`). These tests
// run the host cache helpers with a fake upstream client so the real number is
// fetched once per TTL, deduplicated in flight, and failures stay data.
const source = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8');
const start = source.indexOf('const creditsCache = new Map();');
const end = source.indexOf('function dedupeByAccount(rows)');
assert.ok(start >= 0 && end > start, 'credit cache helpers not found in lib/index.js');
const slice = source.slice(start, end);

function harness({ fetchCredits }) {
  const calls = [];
  const docs = {
    'a.json': { auth: { accessToken: 'token-a', domain: 'www.workbuddy.cn' } },
    'b.json': { auth: { accessToken: 'token-b', domain: 'www.workbuddy.cn' } },
  };
  const context = vm.createContext({
    CREDIT_CACHE_TTL_MS: 60000,
    CREDIT_CACHE_WAIT_MS: 1000,
    readJson: async (p) => { const name = p.split('/').pop(); return docs[name]; },
    accountsDir: () => '/accounts',
    join: (...parts) => parts.join('/'),
    canonicalFromDocument: (doc) => doc?.auth,
    bridge: { WorkBuddyUpstreamClient: class { constructor() {} fetchCredits(credential) { calls.push(credential); return fetchCredits(credential); } } },
    Date, Map, Promise, setTimeout, clearTimeout, Error,
  });
  vm.runInContext(slice + '\nglobalThis.api = { ensureCredits, creditsView, refreshAccountCredits, invalidateCredits, creditErrorText };', context);
  return { api: context.api, calls };
}

test('ensureCredits fetches each account from the billing endpoint and caches the real total', async () => {
  const { api, calls } = harness({ fetchCredits: async () => ({ total: 2867, unlimited: false }) });
  assert.equal(api.creditsView([{ file: 'a.json' }])['a.json'], null);
  await api.ensureCredits([{ file: 'a.json' }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].accessToken, 'token-a');
  const snapshot = api.creditsView([{ file: 'a.json' }])['a.json'];
  assert.equal(snapshot.total, 2867);
  assert.equal(snapshot.unlimited, false);
  assert.equal(typeof snapshot.atMs, 'number');
  assert.equal(snapshot.error, undefined);
  // Another poll inside the TTL must not spend a billing request.
  await api.ensureCredits([{ file: 'a.json' }]);
  assert.equal(calls.length, 1);
});

test('concurrent polls share one in-flight credit read per archive', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const { api, calls } = harness({ fetchCredits: async () => { await gate; return { total: 3574, unlimited: false }; } });
  const first = api.ensureCredits([{ file: 'a.json' }]);
  const second = api.ensureCredits([{ file: 'a.json' }]);
  await new Promise((resolve) => setTimeout(resolve, 0));
  release();
  await Promise.all([first, second]);
  assert.equal(calls.length, 1);
  assert.equal(api.creditsView([{ file: 'a.json' }])['a.json'].total, 3574);
});

test('invalidateCredits drops cached balances so a check-in can show the new total', async () => {
  let total = 2867;
  const { api, calls } = harness({ fetchCredits: async () => ({ total, unlimited: false }) });
  await api.ensureCredits([{ file: 'a.json' }]);
  assert.equal(api.creditsView([{ file: 'a.json' }])['a.json'].total, 2867);
  invalidate: {
    total = 2967;
    api.invalidateCredits();
    assert.equal(api.creditsView([{ file: 'a.json' }])['a.json'], null);
    await api.ensureCredits([{ file: 'a.json' }]);
  }
  assert.equal(calls.length, 2);
  assert.equal(api.creditsView([{ file: 'a.json' }])['a.json'].total, 2967);
});

test('a failed credit read is reported as an error object, never as zero points', async () => {
  const { api } = harness({ fetchCredits: async () => { throw new Error('workbuddy upstream returned non-JSON (http 401): <html>\n  401\n</html>'); } });
  await api.ensureCredits([{ file: 'a.json' }]);
  const snapshot = api.creditsView([{ file: 'a.json' }])['a.json'];
  assert.equal(snapshot.total, undefined);
  assert.match(snapshot.error, /http 401/);
  assert.equal(snapshot.error.includes('\n'), false);
  assert.ok(snapshot.error.length <= 180);
});

test('an unlimited enterprise balance is exposed as unlimited', async () => {
  const { api } = harness({ fetchCredits: async () => ({ total: 0, unlimited: true }) });
  await api.ensureCredits([{ file: 'a.json' }]);
  const snapshot = api.creditsView([{ file: 'a.json' }])['a.json'];
  assert.equal(snapshot.unlimited, true);
});

test('the accounts response serves credits and the GET handler awaits their refresh', () => {
  assert.match(source, /const accounts = await listAccounts\(\);\n      await ensureCredits\(accounts\);/);
  assert.match(source, /credits: creditsView\(accounts\)/);
  assert.match(source, /if \(action === 'checkin'\)[\s\S]*?invalidateCredits\(\);/);
});