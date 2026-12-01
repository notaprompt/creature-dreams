# ForgeFrame memory

## Start an empty notebook

Use Node 24. From this directory run

```sh
npm ci
npm start
```

At the prompt, enter `note` followed by something you observed. Use `note #topic your observation` to give it a subject. Add a second observation, then a rule of your own with `principle`. Type `pairs` to see what the REM selector puts together. Principles stay out of that pool.

`sleep` runs REM and shows the observations it paired. It saves an offline cycle record. For a written interpretation, use `sleep MODEL` with a locally installed Ollama model on `127.0.0.1:11434`. Type `journal` to see the full saved entry, including graph counts from the time of the cycle. `journal 2` reads the previous one.

Run `pairs` again. `fire 1` keeps the first pair as a related edge at weight 0.5. With two observations, they now belong to one connected region. Add another observation to get a new pairing. `shrug 1` and `miss 1` leave the pair unconnected, so a later selection may surface it again. `list` shows recent records and graph counts. Type `quit`, restart, and your records are still there.

The notebook stores its SQLite file in this directory as `creature-notebook.sqlite`. To keep a separate notebook, run `npm start -- /path/to/folder`. A new folder starts empty. The original daemon’s home-directory curriculum export is disabled here.

## Run the fixed example

The example records three fictional observations from the cockpit’s sound map, a field rule and a previous dream in SQLite. All five are in memory. The rule and dream share tags with the supplied focus, so you can see whether they make it into the shortlist. The example reorders the eligible pairs and applies your grade to the first connection.

Use Node 24 and npm. From this directory run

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
