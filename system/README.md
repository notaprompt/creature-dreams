# From a session note to a dream

Take the microphone note in the sample notebook. Imagine it came from a coding session where I found that pulling a microphone cable still left a valid audio file full of silence. Weeks later, while working on a map, I might need that detail again. This is a fictional example of the path through the original programs. The runnable notebook starts at the point where a finding enters memory.

![One session moving through Chronicle, the spine and ForgeFrame](../maps/system.svg)

Chronicle looked for Claude Code transcripts that had gone quiet for an hour by default, then drafted findings locally. Two lines in `CREATURE/organs/chronicle/cli.py` joined the two jobs.

```python
result = distill.distill(text, meta, generate=local_generate)
records = deposit.deposit_session(result, meta, dry_run=dry_run)
```

The generator asked the spine for a route and checked that the model endpoint was on loopback. Chronicle submitted each finding to ForgeFrame with its project, session, source and sensitivity. The shared Python helper put these fields in an MCP tool call.

```python
args: dict = {"content": content, "tags": tags, "sensitivity": sensitivity}
if metadata:
    args["metadata"] = metadata
```

That is `CREATURE/lib/organ.py:369` at `cbe3687`. The caller is `organs/chronicle/deposit.py:83`. ForgeFrame’s `packages/server/src/tools.ts:214` wrote the record into the SQLite store that the daemon later passed to `maybeDream`. A finding could sit there for months without ever making the shortlist. [Scheduler excerpt](../daemon/daemon.ts) · [REM selector](../memory/src/dream-seeding.ts)

On a full cycle, REM drew pairs from disconnected regions. A previous focus could change their order. The journal writer saved an account of the pass, including a fallback when generation failed. In the cockpit I could open that journal or grade a proposed pair. The pending-pairs endpoint ran the selector again, so its list could differ from last night’s. My grade traveled with the two source IDs. [REM](../memory/src/dream-rem.ts) · [Original cockpit source](../cockpit/source/index.html.txt)

```typescript
const result = applySeedGrade(store, seed, body.grade as SeedGrade);
```

That call is in ForgeFrame’s `packages/server/src/http.ts:592` at `08abcdc`. Grading a pair `fire` added a `related` edge at weight 0.5. The next time I opened the graph, that was what had changed. [Grade implementation](../memory/src/dream-seeding.ts)

For the sound map, the proposed connection is that a silent recording could explain a blank square. That's enough for me to check the equipment. I still don't know whether the coast was quiet. In the notebook you can add that pair, keep the connection, quit, and see what survived. [Try the example](../README.md#try-it-with-two-notes-of-your-own)

## Where the pieces came from

I started asking what an assistant should learn about me in Guardian, an Electron app. After a session it could write a summary, find patterns across summaries, then distill principles from those patterns. Each level kept IDs for the material that fed it. Getting a plausible “you tend to…” out of that pipeline was easy. Deciding whether I wanted to live with it was the harder part. [Guardian’s session pipeline](https://github.com/notaprompt/guardian/blob/54cee9d962b68b8b96a5810e34329d07356ae643/guardian-ui/main.js#L503-L533)

I pulled the shared memory and routing work into ForgeFrame. Guardian could then use its router and mirror compression records to its MCP server. A Guardian level-three entry went across with its origin and compression level in metadata. ForgeFrame’s later `principle` tag carries a different consequence. Ordinary REM selection skips that record. The Hebbian engine also skips edges touching it. The server's search handler could still reinforce them. [Guardian’s bridge](https://github.com/notaprompt/guardian/blob/54cee9d962b68b8b96a5810e34329d07356ae643/guardian-ui/lib/forgeframe-sync.js#L34-L46) · [Judgment](../JUDGMENT.md)

CREATURE grew around that engine. My April Tauri desktop app embedded the ForgeFrame cockpit in its Memory room. The Den came from the cockpit ForgeFrame served. The later CREATURE checkout held the organs and a small `creature` command that dispatched jobs like `survey`, `route` and `fill`. Several processes could use one memory store. I still had other stores outside it. [Original cockpit](../cockpit/README.md) · [August system inventory](https://campos.works/creature)

The operational cost showed up in sleep. Keeper and the daemon could both ask for a cycle. One repair records 959 cycles that slipped past the guard. I could give several programs a shared store and still have two clocks disagree about when the work had last run. [Field notes](../FIELD-NOTES.md)

[The rest of CREATURE, from the five-minute Eyes window to the LoRA runs](experiments.md) · [Design references](../WHY.md) · [Open connections](../SEAMS.md)
