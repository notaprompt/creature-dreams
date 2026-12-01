# ForgeFrame memory

## Start an empty notebook

Use Node 24. Run these commands from `memory/`.

```sh
npm ci
npm start
```

At the prompt, enter `note` followed by something you observed. Use `note #topic your observation` to give it a subject. Add a second observation, then a rule of your own with `principle <rule>`. Type `pairs` to see what the REM selector puts together. Principles stay out of that pool.

`sleep` runs REM on demand and saves the cycle locally. Type `journal` to read the exact pairs it selected and the graph counts from that cycle. `journal 2` reads the previous entry. For a written interpretation too, run `sleep MODEL`, replacing `MODEL` with the name of a locally installed Ollama model on `127.0.0.1:11434`.

Run `pairs` again to get the current shortlist. `fire 1` keeps the first pair on that list as a `related` edge at weight 0.5. With two observations, they now belong to one connected region. Add another observation to get a new pairing. `shrug 1` and `miss 1` leave the pair unconnected, so a later selection may surface it again. `list` shows recent records and graph counts. Type `quit` and restart in the same folder to reopen your notes and journal.

The notebook stores its SQLite file in this directory as `creature-notebook.sqlite`. To keep a separate notebook, run `npm start -- /path/to/folder`. A new folder starts empty. The original daemon’s home-directory curriculum export is disabled here.

## Replay a correction

Run `npm run replay:correction` after `npm ci`. Sam corrected a guess about Friday travel. The probe opens two in-memory SQLite databases and asks both about Bell Yard every simulated hour for two days. Each search retrieves the old claim and a customer request. The correction uses different words.

With Hebbian recall disabled, the old claim's validity stays at 0. With it enabled, the link marking the claim as superseded weakens on each recall and eventually gets pruned. The next lookup reports validity 1. The old row still holds the ID of its replacement. The test pins that disagreement in the October engine. [Replay](src/correction-recall.test.ts) · [Retrieval](src/retrieval.ts) · [Edge updates](src/hebbian.ts)

## Run the fixed example

The example uses the same fictional field project as the [cockpit](../cockpit/). It adds a print proof to the recorder test and map legend. A field rule and a previous dream share tags with the supplied focus, but both stay out of the shortlist. You can see the focus change which two observations come up first, then grade that pair.

From `memory/`, run

```sh
npm ci
npm run demo
npm run demo -- miss
npm test
npm run typecheck
```

Each demo starts with an empty database in RAM and closes it on exit. The default grade, `fire`, adds one `related` edge at weight 0.5. The grades `shrug` and `miss` leave the observations disconnected. The example runs without a model or account.

Read [seed selection and grading](src/dream-seeding.ts), [the REM phase](src/dream-rem.ts), then [the optional self-model](src/self-model.ts). The tests include synthetic full cycles in [dream-integration.test.ts](src/dream-integration.test.ts).

Source snapshot from ForgeFrame commit `08abcdc4dfdeda67eb937481511d05188dec95ce`. The standalone manifest pins dependencies. The organ adapter uses local TypeScript inference in place of the original monorepo’s type-only core imports. Test configuration disables filesystem snapshots and curriculum writes during the suite. Comments and test fixtures use generic project names. [MIT license](LICENSE).

In this edition, SQLite schema migration and notebook grading take the write lock before checking current state. Two open notebooks can share a file without replaying a migration or applying a grade to an outdated pair.
