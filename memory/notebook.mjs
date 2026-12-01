import { closeSync, mkdirSync, openSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { MemoryStore, applySeedGrade, selectSeeds } from './dist/index.js';
import { readJournal, runSleep } from './sleep.mjs';

// The daemon's curriculum exporter writes to a separate home-directory store.
process.env.FORGEFRAME_DREAM_CURRICULUM = '0';

const help = `note [#topic] <text>  Save an observation, optionally with a topic
principle <text>    Save a rule outside the REM seed pool
list                Read recent records and count connections
pairs               Show up to five pairs from disconnected regions
fire <number>       Keep a pair as a connection
shrug <number>      Leave a pair undecided
miss <number>       Dismiss a pair
sleep [model]       Run REM, optionally with a local Ollama model
journal [number]    Read a saved entry, newest first
quit                Close the notebook`;

function quantity(count, noun) {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function showRecords(store) {
  console.log(`${quantity(store.count(), 'record')} · ${quantity(store.edgeCount(), 'edge')}`);
  for (const record of store.getRecent(20)) {
    console.log(`[${record.tags.join(', ') || 'untagged'}] ${record.content}`);
  }
  if (store.count() > 20) console.log('Showing the 20 most recent records.');
}

function pairKey(pair) {
  return pair.memories.map(memory => memory.id).sort().join('/');
}

function reviewPair(store, pairs, grade, number) {
  const shown = pairs[Number(number) - 1];
  if (!/^[1-5]$/.test(number) || !shown) {
    console.log('Use pairs, then grade a number from the current list.');
    return false;
  }
  // The ephemeral seed ID changes on selection. Match both stored source IDs
  // to the current shortlist so a second open notebook cannot retarget a grade.
  const result = store.writeTransaction(() => {
    const current = selectSeeds(store, 5).find(pair => pairKey(pair) === pairKey(shown));
    if (!current) return 'That pair has changed. Run pairs again.';
    applySeedGrade(store, current, grade);
    return grade === 'fire' ? 'Kept a related edge at weight 0.5.' : 'No edge added.';
  });
  console.log(result);
  return true;
}

async function openNotebook(directory) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const dbPath = join(directory, 'creature-notebook.sqlite');
  closeSync(openSync(dbPath, 'a', 0o600));
  const store = new MemoryStore({ dbPath });
  const lines = createInterface({ input: process.stdin, output: process.stdout, prompt: '> ' });
  let pairs = [];
  try {
    console.log(`Notebook: ${dbPath}`);
    console.log(`${quantity(store.count(), 'record')}. Type help for commands.`);
    if (!store.count()) console.log('Start with note followed by an observation of your own.');
    if (process.stdin.isTTY) lines.prompt();
    for await (const line of lines) {
      const [command, ...words] = line.trim().split(/\s+/);
      const argument = line.trim().slice(command.length).trim();
      if (command === 'quit' || command === 'exit') break;
      try {
        switch (command) {
          case '': break;
          case 'help': console.log(help); break;
          case 'list': showRecords(store); break;
          case 'journal': await readJournal(store, argument || 1); break;
          case 'note':
          case 'principle': {
            if (!argument) {
              console.log(`Use ${command} followed by your text.`);
              break;
            }
            const tag = command === 'note' ? 'observation' : 'principle';
            const topic = command === 'note' && argument.match(/^#([\p{L}\p{N}_-]+)(?:\s+|$)/u);
            const content = topic ? argument.slice(topic[0].length) : argument;
            if (!content) {
              console.log('Write the observation after the topic.');
              break;
            }
            const tags = topic ? [tag, 'topic:' + topic[1].toLowerCase()] : [tag];
            store.create({ content, tags });
            pairs = [];
            console.log('Saved ' + tag + '.');
            break;
          }
          case 'pairs':
            pairs = selectSeeds(store, 5);
            if (!pairs.length) console.log('No pairs. Add observations from two disconnected parts of the graph.');
            pairs.forEach((pair, index) => {
              console.log(`\n${index + 1}. ${pair.memories[0].content}\n   ${pair.memories[1].content}`);
            });
            break;
          case 'fire':
          case 'shrug':
          case 'miss':
            if (reviewPair(store, pairs, command, argument)) pairs = [];
            break;
          case 'sleep':
            if (words.length > 1) {
              console.log('Use sleep or sleep followed by one installed Ollama model name.');
              break;
            }
            pairs = [];
            await runSleep(store, words[0]);
            break;
          default: console.log('Unknown command. Type help to see the commands.');
        }
      } catch (error) {
        console.error('Notebook:', error.message);
      }
      if (process.stdin.isTTY) lines.prompt();
    }
  } finally {
    lines.close();
    store.close();
  }
}

if (process.argv.includes('--help') || process.argv.length > 3) {
  console.log('Usage: npm start -- [notebook-directory]\n\n' + help);
  process.exitCode = process.argv.length > 3 ? 1 : 0;
} else {
  try {
    await openNotebook(resolve(process.argv[2] ?? import.meta.dirname));
  } catch (error) {
    console.error('Could not open the notebook:', error.message);
    process.exitCode = 1;
  }
}
