import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const context = { window: {} };
for (const name of ['edition-data', 'atlas']) {
  const script = readFileSync(new URL('../' + name + '.js', import.meta.url), 'utf8');
  runInNewContext(script, context, { filename: name + '.js' });
}
const { CreatureAtlas, CreatureEdition } = context.window;

function checkCoverage(records, facets) {
  assert.equal(facets.length, 8);
  const expected = new Set(records.map((r) => r.id));
  assert.deepEqual(new Set(facets.flatMap((f) => f.ids)), expected);
  for (const f of facets) {
    assert.ok(f.groups.length <= 6);
    assert.equal(new Set(f.ids).size, f.ids.length);
    const leaves = f.groups.flatMap((g) => g.ids);
    assert.deepEqual(new Set(leaves), new Set(f.ids));
    assert.equal(leaves.length, f.ids.length);
  }
}

test('the eight perspectives overlap and give every record a single leaf within each facet', () => {
  const { facets, source } = CreatureAtlas.build(CreatureEdition.records);
  checkCoverage(CreatureEdition.records, facets);
  assert.ok(facets.filter((f) => f.ids.includes('rail-context')).length >= 2);
  assert.ok(facets.filter((f) => f.ids.length >= 34).every((f) => f.groups.length >= 2));
  assert.ok(
    facets.some((f) =>
      f.groups.some((g) => g.title === 'Amtrak and seat changes' && g.ids.includes('rail-amended')),
    ),
  );
  assert.equal(source.originalSubdivisionMinimum, 34);
});

test('an unseen record inherits a topic from a shared booking reference or a neighboring source', () => {
  const ref = CreatureEdition.records.find((r) => r.id === 'rail-amended').references[0];
  const extras = [
    { id: 'new-message', kind: 'email', references: [ref] },
    { id: 'new-note', kind: 'note', links: ['rail-amended'] },
    { id: 'unclassified', kind: 'unknown' },
  ];
  const { facets } = CreatureAtlas.build([...CreatureEdition.records, ...extras]);
  const events = facets.find((f) => f.id === 'events');
  const rail = events.groups.find((g) => g.id === 'seats');
  assert.ok(rail.ids.includes('new-message') && rail.ids.includes('new-note'));
  assert.ok(events.groups.find((g) => g.id === 'remaining').ids.includes('unclassified'));
});

test('a 2,400-record fixture retains all members beneath a bounded overview', () => {
  const records = Array.from({ length: 2400 }, (_, i) => ({
    id: String(i),
    kind: 'note',
    tags: i % 3 ? ['Amtrak', 'travel'] : ['heat pump', 'work order'],
    links: i ? [String(i - 1)] : [],
  }));
  const { facets } = CreatureAtlas.build(records);
  checkCoverage(records, facets);
  assert.deepEqual(
    Array.from(facets.find((f) => f.id === 'events').groups, (g) => g.id),
    ['seats', 'home'],
  );
});
