import { MemoryStore, selectSeeds, biasSeedsBySelfModel, applySeedGrade } from './dist/index.js';

const grade = process.argv[2] ?? 'fire';
if (!['fire', 'shrug', 'miss'].includes(grade)) {
  console.error('Choose fire, shrug, or miss.');
  process.exit(1);
}

const observations = [
  ['Recorder test', 'An unplugged microphone still writes a silent track.', 'instrument checks'],
  ['Map legend', 'Unsampled squares print the same color as surveyed squares with no calls.', 'missing observations'],
  ['Print proof', 'The folded field map fits the print sheet.', 'printing'],
];
const snapshot = {
  identity: 'I keep notes for the sound map.',
  trajectory: 'Two recent notes made silence harder to interpret.',
  tension: 'I have no evidence that a field recording failed.',
  nextFocus: ['missing observations', 'instrument checks'],
};

const store = new MemoryStore({ dbPath: ':memory:' });
const label = pair => pair.memories.map(memory => memory.metadata.title).join(' + ');
try {
  const now = Date.now();
  for (const [index, [title, content, tag]] of observations.entries()) {
    store.create({ content, tags: [tag], metadata: { title }, createdAt: now - (3 - index) * 86400000 });
  }
  const fieldRule = store.create({
    content: 'Keep nesting locations off the public map.',
    tags: ['principle', 'missing observations'],
    metadata: { title: 'Field rule' },
  });
  const oldDream = store.create({
    content: 'Maybe the empty squares trace a fault in the recorder.',
    tags: ['dream-journal', 'instrument checks'],
    metadata: { title: 'Previous dream' },
  });
  const candidates = selectSeeds(store, 5);
  const seedIds = new Set(candidates.flatMap(pair => pair.memories.map(memory => memory.id)));
  const [pair] = biasSeedsBySelfModel(candidates, snapshot);
  console.log('Field notebook / three fictional observations');
  for (const record of [fieldRule, oldDream]) {
    console.log(record.metadata.title + ' in REM shortlist:', seedIds.has(record.id));
  }
  console.log('First pair without a prior focus:', label(candidates[0]));
  console.log('Prior focus (fixture):', snapshot.nextFocus.join(', '));
  console.log('First pair after reordering:', label(pair));
  for (const memory of pair.memories) console.log('  ' + memory.content);

  const before = store.edgeCount();
  applySeedGrade(store, pair, grade);
  const [left, right] = pair.memories;
  const edge = store.getEdgeBetween(left.id, right.id);
  console.log('Human review:', grade);
  console.log('Edges:', before, '->', store.edgeCount());
  if (edge) console.log('Stored relationship:', edge.relationType, 'with weight', edge.weight);
} finally {
  store.close();
}
