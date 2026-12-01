import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadLatestMeState, MemoryStore } from './dist/index.js';
import { runSleep } from './sleep.mjs';

process.env.FORGEFRAME_DREAM_CURRICULUM = '0';

test('a new notebook has no records and can reopen its first dream', t => {
  const directory = mkdtempSync(join(tmpdir(), 'creature-notebook-test-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  function open(commands) {
    const child = spawnSync(process.execPath, ['notebook.mjs', directory], {
      cwd: import.meta.dirname, input: commands.join('\n') + '\n', encoding: 'utf8',
    });
    assert.equal(child.status, 0, child.stderr);
    return child.stdout;
  }
  const first = open(['list', 'journal', 'note Bell rang early.', 'note Clock lost a minute.',
    'principle Ask before recording.', 'sleep', 'pairs', 'fire 1', 'quit']);
  assert.match(first, /0 records/);
  assert.match(first, /journal is empty/);
  assert.match(first, /Saved an offline cycle record\./);
  assert.match(first, /Selected pairs:[\s\S]*Bell rang early\.[\s\S]*Use pairs/);
  assert.match(first, /Use pairs to review connections, or journal for the full record\./);
  assert.doesNotMatch(first, /sleep_pressure_before:|## Graph health/);
  assert.match(first, /Kept a related edge at weight 0\.5/);
  const second = open(['journal', 'quit']);
  assert.match(second, /Cycle record only \(no generator\)/);
  assert.match(second, /sleep_pressure_before:/);
  assert.match(second, /## Graph health\n- Total memories: 3\n- Total edges: 0/);
  assert.match(second, /Bell rang early\./);
  assert.match(second, /Clock lost a minute\./);
  assert.doesNotMatch(second, /Ask before recording\./);
});

function notebook(t) {
  t.mock.method(console, 'log', () => {});
  const store = new MemoryStore({ dbPath: ':memory:' });
  t.after(() => store.close());
  store.create({ content: 'The notebook has a torn page.', tags: ['paper'] });
  store.create({ content: 'There is a gap in the map.', tags: ['map'] });
  store.create({ content: 'Private field rule.', tags: ['principle'] });
  return store;
}

test('optional narration saves a journal and focus through the Ollama interface', async t => {
  const store = notebook(t);
  const urls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    urls.push(url);
    assert.equal(options.redirect, 'error');
    const { prompt } = JSON.parse(options.body);
    if (!prompt) return Response.json({ model_info: { 'general.architecture': 'fixture' } });
    assert.ok(!prompt.includes('Private field rule.'));
    const response = prompt.includes('reflecting on yourself')
      ? JSON.stringify({ identity: 'I keep field notes.', nextFocus: ['paper'] })
      : 'A missing page could explain the gap on the map.';
    return Response.json({ response });
  });
  await runSleep(store, 'fixture');
  const output = console.log.mock.calls.map(call => call.arguments.join(' ')).join('\n');
  assert.match(output, /Narrative from fixture\nA missing page could explain the gap on the map\./);
  assert.match(output, /Selected pairs:/);
  assert.doesNotMatch(output, /sleep_pressure_before:|## Graph health/);
  assert.deepEqual(urls, ['http://127.0.0.1:11434/api/show',
    'http://127.0.0.1:11434/api/generate', 'http://127.0.0.1:11434/api/generate']);
  const [entry] = store.listByTag('dream-journal');
  assert.equal(entry.metadata.notebookSleep.narrative.mode, 'model-written');
  assert.match(entry.content, /missing page could explain/);
  assert.deepEqual((await loadLatestMeState({ store })).payload.selfModel.nextFocus, ['paper']);
});

test('a remote-model record receives no notebook content', async t => {
  const store = notebook(t);
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push([url, JSON.parse(options.body)]);
    return Response.json({ remote_model: 'fixture', model_info: { 'general.architecture': 'fixture' } });
  });
  await runSleep(store, 'remote-fixture');
  assert.deepEqual(requests, [['http://127.0.0.1:11434/api/show', { model: 'remote-fixture' }]]);
  assert.equal(store.listByTag('dream-journal').length, 0);
});
