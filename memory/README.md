# ForgeFrame memory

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
