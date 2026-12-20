import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { collectDailyCheckin } from '../lib/checkin.js';

/**
 * 0.4.7: automatic token renewal is opt-out.
 *
 * The user saw several accounts marked dead with 12153 / invalid_grant right
 * after a check-in sweep, and asked for a switch that stops the plugin rotating
 * tokens on its own. Two places renew tokens:
 *
 *   1. the provider's credential store refreshes an access token that is within
 *      five minutes of expiry, before a model request;
 *   2. the check-in sweep refreshes on a 401/403 from the billing gateway.
 *
 * Both must honour the switch. Turning it off must not touch the archive and
 * must not mark the account dead just because check-in could not read a status.
 */

const credential = {
  uid: 'u-1',
  accessToken: 'access-1',
  refreshToken: 'refresh-1',
  domain: 'www.workbuddy.cn',
};

function stubFetch(handler) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), headers: init?.headers ?? {} });
    return handler(String(url), init);
  };
  return {
    calls,
    restore: () => { globalThis.fetch = original; },
  };
}

const unauthorized = async () => ({
  ok: false,
  status: 401,
  text: async () => '<html>401 unauthorized</html>',
});

test('autoRefresh off: check-in does not call the refresh endpoint or mark the login dead', async () => {
  const stub = stubFetch(unauthorized);
  try {
    const result = await collectDailyCheckin(credential, { autoRefresh: false });
    assert.equal(result.result, 'auth');
    assert.notEqual(result.refreshDead, true, 'no refresh attempt means no verdict that the login is dead');
    assert.match(result.reason, /自动刷新已关闭/);
    assert.equal(stub.calls.length, 1, 'only the status request; no refresh request');
    assert.ok(stub.calls.every((call) => !call.url.includes('/auth/token/refresh')));
  } finally {
    stub.restore();
  }
});

test('autoRefresh on (explicitly enabled): a 401 still renews through the refresh endpoint', async () => {
  let statusCalls = 0;
  const stub = stubFetch(async (url) => {
    if (url.includes('/auth/token/refresh')) {
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ code: 0, data: { accessToken: 'access-2', refreshToken: 'refresh-2', expiresIn: 3600, refreshExpiresIn: 7200 } }),
      };
    }
    statusCalls += 1;
    if (statusCalls === 1) return { ok: false, status: 401, text: async () => '<html>401</html>' };
    return {
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ code: 0, data: { active: true, today_checked_in: true, daily_credit: 100, streak_days: 3 } }),
    };
  });
  try {
    const result = await collectDailyCheckin({ ...credential }, { autoRefresh: true });
    const refreshCalls = stub.calls.filter((call) => call.url.includes('/auth/token/refresh'));
    assert.equal(refreshCalls.length, 1, 'with the switch on the refresh path is unchanged');
    assert.equal(refreshCalls[0].headers['X-Refresh-Token'], 'refresh-1');
    assert.equal(result.result, 'already', 'the renewed token answers the retried status');
    assert.equal(result.streakDays, 3);
  } finally {
    stub.restore();
  }
});

const hostSource = readFileSync(new URL('../lib/bridge/host-heartbeat-sjotAEdb.js', import.meta.url), 'utf8');
const bridgeIndex = readFileSync(new URL('../lib/bridge/index.js', import.meta.url), 'utf8');
const pluginIndex = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8');
const clientSource = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8');

test('provider auto-refresh honours the getter before rotating a token', () => {
  assert.match(hostSource, /if \(this\.autoRefresh !== void 0 && \(await this\.autoRefresh\(\)\) === false\) return credential;/);
  // The check must sit after needsRefresh and before refreshNow.
  const at = hostSource.indexOf('if (!this.needsRefresh(credential)) return credential;');
  const gate = hostSource.indexOf('(await this.autoRefresh()) === false');
  const refresh = hostSource.indexOf('this.inflight ??= this.refreshNow(credential)');
  assert.ok(at > 0 && gate > at && refresh > gate, 'gate must be between needsRefresh and refreshNow');
});

test('plugin wires the state-backed getter into bridge.apply and exposes the route action (default off)', () => {
  assert.match(pluginIndex, /bridge\.apply\(ctx, config, \{/);
  assert.match(pluginIndex, /autoRefresh: async \(\) => \(await readState\(\)\)\.autoRefresh === true/);
  assert.match(pluginIndex, /autoRefresh: state\.autoRefresh === true,/);
  assert.match(pluginIndex, /const autoRefresh = state\.autoRefresh === true;/);
  assert.ok(!pluginIndex.includes('state.autoRefresh !== false'), 'default must be off when the field is absent');
  assert.match(pluginIndex, /if \(action === 'set-auto-refresh'\)/);
  assert.match(pluginIndex, /state\.autoRefresh = enabled;/);
  assert.match(pluginIndex, /collectDailyCheckin\(credential, \{ archivePath: path, autoRefresh \}\)/);
});

test('bridge carries the getter down to the credential store', () => {
  assert.match(bridgeIndex, /function apply\(ctx, config, runtimeOptions\)/);
  assert.match(bridgeIndex, /createVariantRuntime\(config, variant, .*, runtimeOptions\?\.autoRefresh\)/);
  assert.match(bridgeIndex, /autoRefresh === void 0 \? \{\} : \{ autoRefresh \}/);
});

test('the settings panel renders the switch, defaults it off, and reports its state', () => {
  assert.match(clientSource, /autoRefresh: '自动刷新即将过期的登录'/);
  assert.match(clientSource, /checked: state\?\.autoRefresh === true/);
  assert.ok(!clientSource.includes('state?.autoRefresh !== false'), 'checkbox must be unchecked when the field is absent');
  assert.match(clientSource, /action: 'set-auto-refresh'/);
  assert.match(clientSource, /zh\.autoRefreshOn/);
  assert.match(clientSource, /zh\.autoRefreshOff/);
});
