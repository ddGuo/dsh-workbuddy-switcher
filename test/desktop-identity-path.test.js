import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

/**
 * 用户反馈：WorkBuddy 已登录 15350527803，插件却没有自动导入。
 *
 * 新版 WorkBuddy 把当前登录写入 `~/.workbuddy/auth/workbuddy-desktop.info`，
 * 升级前的旧文件 `%LOCALAPPDATA%\CodeBuddyExtension\...\workbuddy-desktop.info`
 * 仍留在磁盘上（是上一次登录的账号）。只按「第一个存在的文件」取，会读到旧账号，
 * 永远看不到新登录。
 */
const source = readFileSync(new URL('../lib/index.js', import.meta.url), 'utf8');

function sliceFunction(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `找不到 function ${name}`);
  let depth = 0;
  let index = source.indexOf('{', start);
  for (; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1;
    else if (source[index] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  throw new Error(`function ${name} 大括号不平衡`);
}

const HOME = 'C:\\Users\\someone';
const NEW_PATH = join(HOME, '.workbuddy', 'auth', 'workbuddy-desktop.info');
const LOCAL_PATH = join(HOME, 'AppData', 'Local', 'CodeBuddyExtension', 'Data', 'Public', 'auth', 'workbuddy-desktop.info');
const ROAMING_PATH = join(HOME, 'AppData', 'Roaming', 'CodeBuddyExtension', 'Data', 'Public', 'auth', 'workbuddy-desktop.info');

function pick(files) {
  const context = vm.createContext({
    homedir: () => HOME,
    join,
    existsSync: (path) => Object.prototype.hasOwnProperty.call(files, path),
    statSync: (path) => {
      if (!Object.prototype.hasOwnProperty.call(files, path)) throw new Error('ENOENT');
      return { mtimeMs: files[path] };
    },
  });
  vm.runInContext(`${sliceFunction('desktopIdentityPath')}\nglobalThis.pick = desktopIdentityPath;`, context);
  return vm.runInContext('pick()', context);
}

test('新版位置（~/.workbuddy/auth）比残留的旧 AppData 文件新时，读新版', () => {
  const chosen = pick({ [LOCAL_PATH]: Date.parse('2026-12-14T15:28:22Z'), [NEW_PATH]: Date.parse('2026-12-16T13:09:33Z') });
  assert.equal(chosen, NEW_PATH, '仍然读旧文件就会导入上一位账号，看不到新登录');
});

test('只有旧位置时照旧可用', () => {
  assert.equal(pick({ [LOCAL_PATH]: 1000 }), LOCAL_PATH);
});

test('只有 Roaming 时照旧可用', () => {
  assert.equal(pick({ [ROAMING_PATH]: 1000 }), ROAMING_PATH);
});

test('三处都在时取最近写入的那份', () => {
  const chosen = pick({ [NEW_PATH]: 1000, [LOCAL_PATH]: 3000, [ROAMING_PATH]: 2000 });
  assert.equal(chosen, LOCAL_PATH);
});

test('一个都没有时返回 undefined', () => {
  assert.equal(pick({}), undefined);
});
