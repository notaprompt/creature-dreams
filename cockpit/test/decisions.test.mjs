import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../decisions.js', import.meta.url), 'utf8');
function openDesk(storage = new Map()) {
  const window = {},
    document = new EventTarget();
  const sessionStorage = {
    getItem: (key) => storage.get(key),
    setItem: (key, value) => storage.set(key, value),
  };
  runInNewContext(source, { window, document, CustomEvent, sessionStorage });
  return window.CreatureDecisions;
}

test('the order responds to each factor and remains stable on equal totals', () => {
  const desk = openDesk(),
    first = () => desk.ranked()[0].id;
  assert.equal(first(), 'pilot-install');
  desk.setWeight('time', 3);
  assert.equal(first(), 'rail-call');
  desk.setWeight('time', 1);
  desk.setWeight('uncertainty', 3);
  assert.equal(first(), 'shore-recording');
  desk.setWeight('uncertainty', 1);
  desk.setWeight('impact', 3);
  assert.equal(first(), 'pilot-install');
  assert.equal(desk.setWeight('uncertainty', 99), false);
  assert.equal(desk.receipts().length, 0);
});

test('a decision can be scoped, reopened, demoted or dismissed without duplicating its record', () => {
  const storage = new Map(),
    desk = openDesk(storage);
  assert.equal(desk.review('rail-call', 'scoped', '  '), false);
  assert.equal(desk.review('rail-call', 'scoped', 'Just this Friday with Jo.'), true);
  assert.equal(
    desk.ranked().some((r) => r.id === 'rail-call'),
    false,
  );
  assert.match(desk.receipts()[0].body, /Just this Friday with Jo/);
  assert.ok(desk.receipts()[0].links.includes('rail-amended'));
  desk.review('rail-call', 'low');
  assert.equal(desk.ranked().at(-1).id, 'rail-call');
  desk.review('rail-call', 'dismissed');
  assert.equal(
    desk.ranked().some((r) => r.id === 'rail-call'),
    false,
  );
  const reopened = openDesk(storage);
  assert.equal(reopened.receipts()[0].status, 'dismissed');
  reopened.review('rail-call', 'open');
  assert.equal(reopened.ranked().length, 5);
  assert.equal(reopened.receipts().length, 1);
  assert.equal(reopened.receipts()[0].id, 'judgment-rail-call');
});
