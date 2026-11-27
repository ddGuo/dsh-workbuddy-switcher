import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

/**
 * DSH 0.2.3 computes a route's per-image byte budget as
 *
 *   allocatedBytes = floor(maxRequestImageBytes / requestImageBudgetCount / 4) * 3
 *   maxImageBytes  = min(allocatedBytes, maxImageBytes ?? catalogBytes ?? 1 MiB)
 *
 * and then requires the result to be a positive safe integer
 * (`Image request maxImageBytes must be a positive integer.`).
 *
 * The workbuddy route assembles its own route profile by hand — `dsh-llm-pi-ai`'s
 * internal resolver is not exported, so every newly required field has to be
 * adopted there explicitly. `requestImageBudgetCount` was missing, so the
 * division produced `NaN`, `Math.min` propagated it, and every image-bearing
 * request on a workbuddy model failed while every bundled route worked.
 *
 * These tests evaluate the shipped constant and re-run the host's formula, so a
 * future edit that drops a field fails here rather than at the user's screenshot.
 */
const source = readFileSync(new URL('../lib/bridge/index.js', import.meta.url), 'utf8');

/** Evaluate the literal `REQUEST_IMAGE_BUDGETS` object out of the vendored bundle. */
function readBudgets() {
  const start = source.indexOf('const REQUEST_IMAGE_BUDGETS = {');
  assert.ok(start > 0, 'the budget constant must exist');
  const end = source.indexOf('};', start);
  const literal = source.slice(source.indexOf('{', start), end + 1);
  // eslint-disable-next-line no-new-func
  return new Function(`return (${literal});`)();
}

/** The host's own formula, transcribed from `resolveImageRequestBudget`. */
function hostMaxImageBytes(budgets) {
  const allocatedBytes = Math.floor(budgets.maxRequestImageBytes / budgets.requestImageBudgetCount / 4) * 3;
  return Math.min(allocatedBytes, budgets.maxImageBytes ?? budgets.catalogBytes ?? 1048576);
}

test('the budget profile yields a positive integer byte limit', () => {
  const budgets = readBudgets();
  const maxImageBytes = hostMaxImageBytes(budgets);
  assert.ok(
    Number.isSafeInteger(maxImageBytes) && maxImageBytes > 0,
    `host formula produced ${String(maxImageBytes)}; every image request would fail`,
  );
});

test('a missing share count would produce NaN, which is why the field is required', () => {
  const budgets = readBudgets();
  const without = { ...budgets };
  delete without.requestImageBudgetCount;
  // This is the failure that was measured, pinned so the field cannot be dropped.
  assert.ok(Number.isNaN(hostMaxImageBytes(without)), 'without the count the host formula must be NaN');
});

test('the fields the host reads are all present and positive', () => {
  const budgets = readBudgets();
  for (const field of ['maxRequestImageBytes', 'requestImagePixelBudget', 'requestImageBudgetCount', 'maxImageBytes']) {
    assert.ok(
      Number.isSafeInteger(budgets[field]) && budgets[field] > 0,
      `${field} must be a positive integer, saw ${String(budgets[field])}`,
    );
  }
  // The preferred target must not exceed the hard cap, or the encoder is asked
  // for something it can never satisfy.
  assert.ok(budgets.maxImageBytes <= budgets.maxRequestImageBytes);
});

test('the defaults match what dsh-llm-pi-ai documents', () => {
  const budgets = readBudgets();
  // 20 shares of 20 MiB at 1 MiB each: the documented default allocation.
  assert.equal(budgets.maxRequestImageBytes, 20 * 1024 * 1024);
  assert.equal(budgets.requestImageBudgetCount, 20);
  assert.equal(budgets.maxImageBytes, 1024 * 1024);
  assert.equal(budgets.requestImagePixelBudget, 4 * 1024 * 1024);
});
