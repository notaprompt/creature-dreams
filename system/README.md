# How the pieces met

I first put the whole idea inside Guardian, an Electron app. After a session it could write a summary, find patterns across summaries, then distill principles from those patterns. Each level kept IDs for the material that fed it. Getting a plausible “you tend to…” out of that pipeline was easy. Deciding whether I wanted to live with it was the harder part. [Guardian’s session pipeline](https://github.com/notaprompt/guardian/blob/54cee9d962b68b8b96a5810e34329d07356ae643/guardian-ui/main.js#L503-L533)

I pulled the shared memory and routing work into ForgeFrame. Guardian then used its router and mirrored compression records to its MCP server. A Guardian level-three entry went across with its origin and compression level in metadata. ForgeFrame’s later `principle` tag carries a different consequence. Ordinary REM selection leaves that record alone, and Hebbian updates skip edges touching it. [Guardian’s bridge](https://github.com/notaprompt/guardian/blob/54cee9d962b68b8b96a5810e34329d07356ae643/guardian-ui/lib/forgeframe-sync.js#L34-L46) · [Judgment](../JUDGMENT.md)

CREATURE grew around that engine. My April Tauri desktop app embedded the ForgeFrame cockpit in its Memory room. The Den came from the cockpit ForgeFrame served. The later CREATURE checkout held the organs and a small `creature` command that dispatched jobs like `survey`, `route` and `fill`. Several processes could use one memory store. I still had other stores outside it. [Original cockpit](../cockpit/README.md) · [August system inventory](https://campos.works/creature)

## A finding’s way back to me

![One session moving through Chronicle, the spine and ForgeFrame](../maps/system.svg)

Chronicle read a finished coding session and drafted findings locally. Two lines in `CREATURE/organs/chronicle/cli.py` joined the two jobs.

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

That call is in ForgeFrame’s `packages/server/src/http.ts:592` at `08abcdc`. A `fire` added a related edge at weight 0.5. The next time I opened the graph, that was what had changed. [Grade implementation](../memory/src/dream-seeding.ts)

## Around the graph

| Part | What I used it for |
| --- | --- |
| Eyes / Eye | Eyes kept a rolling local screen capture with a five-minute default window. The code I traced checks whether capture is running. I found no automatic feed from that window to REM. Eye surveyed Git working trees and drafted a briefing and possible next actions. |
| Hands | A browser client sent actions to a local relay. My Chrome extension worked on the tab and returned a result. A separate browser approver could fill a form and wait for my approval to submit. |
| Spine / frontier seam | The spine selected a model. The worker checked what it was about to dispatch. On the memory side, a caller could receive a locally supplied gist in place of sensitive text. Those decisions lived in different functions. [Original seam](seam.ts) · [Routing diagram](https://campos.works/creature/architecture.svg) |
| Herald / Mirror | Herald kept field notes, suggested profile lines and project-card edits in a pending record. Approving the card edits wrote a Markdown draft. The suggested profile line stayed a suggestion. Mirror built its own portrait from memory references. |
| Voice | I wanted my rewrites of Herald drafts to become examples of where I disagreed with its voice. That stayed in my open notes. REM had a separate curriculum emitter. The three LoRA runs used other data. [Saved runs](../training/README.md) · [Unfinished connections](../SEAMS.md) |

The operational cost showed up in sleep. Keeper and the daemon could both ask for a cycle. One repair records 959 cycles that slipped past the guard. I could give several programs a shared store and still have two clocks disagree about when the work had last run. [Field notes](../FIELD-NOTES.md)
