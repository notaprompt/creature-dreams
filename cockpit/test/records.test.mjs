import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';

function loadModule(file, saved = null) {
  const window = {};
  const sessionStorage = {getItem: () => JSON.stringify(saved)};
  const script = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
  runInNewContext(script, {window, sessionStorage}, {filename: file});
  return window;
}

const {records, aliases} = loadModule('edition-data.js').CreatureEdition;
const ids = new Set(records.map(record => record.id));

test('records have unique route IDs and all links resolve', () => {
  assert.ok(records.length > 0);
  assert.equal(ids.size, records.length);
  for (const record of records) {
    assert.match(record.id, /^[a-z0-9-]+$/);
    assert.ok(record.title && record.body && record.kind && record.provenance, record.id);
    assert.ok(Array.isArray(record.links), record.id);
    for (const target of record.links) assert.ok(ids.has(target), record.id + ' links to ' + target);
  }
});

test('the original sound note still identifies the recorder test', () => {
  assert.equal(aliases['sound-note'], 'recorder-note');
  for (const target of Object.values(aliases)) assert.ok(ids.has(target), target);
});

test('each completed morning produces one new record pointing back into the archive', () => {
  assert.equal(loadModule('tomorrow.js').CreatureTomorrow.record(), null);
  for (const choice of ['reply', 'correct', 'mute']) {
    for (const option of [0, 1]) {
      const {record} = loadModule('tomorrow.js', {stage: 4, choice, option}).CreatureTomorrow;
      const result = record();
      assert.equal(result.id, 'morning-verdict');
      assert.ok(!ids.has(result.id));
      assert.equal(result.kind, 'lesson');
      assert.ok(result.title && result.body && result.provenance);
      assert.equal(result.links.length, 2);
      for (const target of result.links) assert.ok(ids.has(target), choice + ' links to ' + target);
    }
  }
});
