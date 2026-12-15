import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { win32 as pathWin32 } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

// Regression: after a DSH restart the saved selection was not put back into
// process.env, so the model provider fell back to the WorkBuddy desktop app's
// encrypted credential and every turn failed with 401 / not_signed_in
// ("API 密钥无效").
const source = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8');
const start = source.indexOf('function restoreSelectionEnv(');
assert.ok(start >= 0, 'restoreSelectionEnv not found in lib/index.js');
let depth = 0;
let end = source.indexOf('{', start);
for (; end < source.length; end += 1) {
  if (source[end] === '{') depth += 1;
  else if (source[end] === '}') { depth -= 1; if (depth === 0) { end += 1; break; } }
}
const fnSource = source.slice(start, end);

const STATE_FILE = 'C:\\home\\.dsh\\workbuddy-switcher.json';
const DIR = 'C:\\home\\.dsh\\workbuddy-accounts';

function harness({ state, archives = {}, env = {} } = {}) {
  const files = new Map();
  if (state !== undefined) files.set(STATE_FILE, typeof state === 'string' ? state : JSON.stringify(state));
  for (const [name, doc] of Object.entries(archives)) files.set(pathWin32.join(DIR, name), JSON.stringify(doc));
  const context = vm.createContext({
    STATE_FILE, CN_ENV: 'WORKBUDDY_AUTH_FILE', AI_ENV: 'WORKBUDDY_AI_AUTH_FILE',
    accountsDir: () => DIR,
    join: pathWin32.join,
    existsSync: (p) => files.has(p),
    readFileSync: (p) => { if (!files.has(p)) { const e = new Error('ENOENT'); e.code = 'ENOENT'; throw e; } return files.get(p); },
    canonicalFromDocument: (doc) => doc?.auth ? { domain: doc.auth.domain, uid: doc.account?.uid ?? '' } : undefined,
    isGlobalDomain: (d) => d === 'workbuddy.ai' || d.endsWith('.workbuddy.ai'),
    process: { env },
  });
  vm.runInContext(fnSource, context);
  context.restoreSelectionEnv();
  return env;
}

const CN_FILE = 'e953a88e-c038-4891-a8be-da8e8ba0df54.json';
const CN_PATH = pathWin32.join(DIR, CN_FILE);
const cnDoc = { auth: { domain: 'www.workbuddy.cn' }, account: { uid: 'e953a88e' } };

test('a saved CN selection is restored into WORKBUDDY_AUTH_FILE on startup', () => {
  const env = { WORKBUDDY_AI_AUTH_FILE: 'stale-global.json' };
  harness({ state: { selected: { file: CN_FILE, region: 'cn' } }, archives: { [CN_FILE]: cnDoc }, env });
  assert.equal(env.WORKBUDDY_AUTH_FILE, CN_PATH);
  assert.equal(env.WORKBUDDY_AI_AUTH_FILE, undefined);
});

test('a saved global selection goes to WORKBUDDY_AI_AUTH_FILE even if the saved region is stale', () => {
  const file = 'global.json';
  const env = { WORKBUDDY_AUTH_FILE: 'stale-cn.json' };
  harness({ state: { selected: { file, region: 'cn' } }, archives: { [file]: { auth: { domain: 'www.workbuddy.ai' }, account: { uid: 'g' } } }, env });
  assert.equal(env.WORKBUDDY_AI_AUTH_FILE, pathWin32.join(DIR, file));
  assert.equal(env.WORKBUDDY_AUTH_FILE, undefined);
});

test('a missing archive does not point the provider at a path that does not exist', () => {
  const env = { WORKBUDDY_AUTH_FILE: 'previous.json' };
  harness({ state: { selected: { file: 'gone.json', region: 'cn' } }, archives: {}, env });
  assert.equal(env.WORKBUDDY_AUTH_FILE, 'previous.json');
});

test('missing or malformed state never throws and leaves env untouched', () => {
  const env = { WORKBUDDY_AUTH_FILE: 'manual.json' };
  harness({ archives: { [CN_FILE]: cnDoc }, env });
  assert.equal(env.WORKBUDDY_AUTH_FILE, 'manual.json');
  harness({ state: '{not json', env });
  assert.equal(env.WORKBUDDY_AUTH_FILE, 'manual.json');
});

test('apply calls restoreSelectionEnv before bridge.apply', () => {
  assert.match(source, /export function apply\(ctx, config\) \{\n  restoreSelectionEnv\(\);\n/);
});