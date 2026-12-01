# The rest of CREATURE

In August I drew CREATURE as a body. Eyes, Hands, a spine, a mouth. I wanted to see what it felt like to come back to a machine that had spent the night doing something of its own. Most of the names stuck. Most of the work turned out to be deciding what one part could pass to the next. A few of those handoffs still seem worth building a computer around.

## What did it actually see?

**Guardian, Journal, Mirror.** Guardian could turn several conversations into a claim about how I work. By the time I wrote the personal Journal, I saved my words first. If the local model wrote a reflection, it got a separate record pointing back to mine. If it failed, my entry survived. Mirror kept a suggested trait only if it could match a citation to a source memory. I could follow the citation and still think it had read me wrong. [Guardian and the memory rules](../JUDGMENT.md)

**Chronicle, Eye, Eyes, Distillery.** Chronicle looked through quiet coding sessions for decisions, work I'd done and approaches I'd passed up. Eye surveyed Git working trees and proposed things I might do next. Eyes, plural, kept a rolling screen capture, five minutes by default. The load ledger knew whether it was running. I never established a feed from that screen window into dreams. Distillery imported completed readings as source artifacts and tagged memories. [Chronicle’s path into the graph](README.md)

## What could happen while I was gone?

**ForgeFrame, daemon, Keeper.** The graph strengthened links between things recalled together. Sleep could weaken old links, find communities, and try distant pairs. I borrowed something from how a charged experience can stick with you. In the code, charge gives an observation more attention. I could grade a proposed connection and keep it in the graph. The daemon watched the backlog. Keeper handled competing requests for time on the machine and could request sleep too. I found out the hard way what happens when both clocks think they're in charge. [Sleep cycle](../maps/dream-cycle.svg) · [The 959-cycle incident](../FIELD-NOTES.md)

**Maintainer, load ledger, state header.** I wanted the agent to know when it had actually done something. The state header pulled together Keeper's last contact, Chronicle's freshness, a journal count, Maintainer's status and current machine load. The conversation loop put that header in the prompt. A missing reading could come back as *unknown*. I wanted to train a model on how to behave in those situations. The header shipped. The training experiment stopped at the design.

**Spine, frontier seam, Hands.** The spine chose a model for a job. The worker checked the specific text headed to a cloud model. Separately, the frontier seam could hide an entire memory or substitute a locally written gist for its sensitive text. Hands connected a browser client to a tab through a local relay. A separate form-filling experiment stopped for approval at submission. I never wired a dream straight to a click. [Original frontier filter](seam.ts) · [Spine drawing](https://campos.works/creature/architecture.svg)

## What counted as my judgment?

**Herald and the mouth.** Herald read Hacker News titles and sent me thoughts. With its optional fetcher configured, it could also read excerpts from linked articles. One research find might come back with a useful link and a suspiciously flattering sentence about who I was becoming. I kept field notes, possible profile lines and project-card proposals in different fields. Approving a card wrote a local draft. I wanted my rewrites to teach it where its voice was off. I never captured those edits for training. The mouth gave several organs one outbox. Deciding *when I actually wanted the interruption* stayed open.

**Forge and the judgment kernel.** I tried mining chat for moments when I'd said yes. Sometimes “yeah” meant I wanted the other person to finish the thought. Forge, my experiment in adding a new component, offered a better place to look. It showed what the component could touch, asked permission, and could record the decision with that context. Even here I lost information. The approval helper returned false for silence as well as refusal. Either could become a rejection label. That's a distinction I'd fix before training on the answers.

```python
ok = bool(notify.await_approval(name, timeout=900, poll=3))
_record_judgment(name, membrane, ok)
```

That was the human approval path in `CREATURE/organs/forge/cli.py`. The context recorder lived in `lib/judgment.py`. The kernel’s hand-set rules could also tighten the spine’s sensitivity decision. Those were distinct uses of judgment.

**Loom and Taste.** Loom watched repeated dispatches and proposed routing rules. New rules started as pass-through. I could run the reflector by hand. Hooking it into sleep stayed on the list. Taste put a critic and linter on rendered interfaces. I built the checks and left the automatic revision loop open.

## What would persuade me it had learned anything?

**Dreams and voice.** An optional self-model could reorder the next dream’s shortlist. Ordinary REM left its own journals out of the pool. A separate emitter could turn episodes and resolved contradictions into candidate training pairs. I trained three local LoRAs on writing samples prepared separately from those pairs. Reading the 8B replies blind, I recognized how I talk *to a chatbot*. I wanted a voice I would use elsewhere. [Training runs and blind comparison](../training/README.md) · [Missing connections](../SEAMS.md)

**Golem and Physicist.** Golem let me watch a small language model as it generated text. I could press *Seal* to save a local-only probe reading and see it in the cockpit’s Self view. I treated the affect scores as rough instrument readings. My separate protocol for self-reference and affect probes across Pythia checkpoints got as far as a pilot. I used Physicist to ask whether I could fit a law to the way sleep pressure accumulated. Could it beat the same fit on shuffled data? It was a manual experiment. Entropy and emergence were things I wanted to investigate. I never established either as a result. [Design notes](../WHY.md)

Echoroom stayed a sketch for small local models to propose, criticize and judge a lesson before saving it. Illuminator did ship as a tool. It turned engravings into grids of glyphs I could render in the cockpit or terminal. I wanted an actual place to return to, even while I was still figuring out what lived in it.

The desktop app, terminal and web cockpit were different ways into this work. I kept the Den because I actually used that room to read what came back. I also tried a local Prime Agent harness. Moving memory, skills and review into one portable runtime remained unfinished. The part you can take home from this repo is the empty memory notebook. Everything above is my account of the larger machine it came from. [Open the notebook](../memory/README.md) · [Look around the Den](../cockpit/README.md)
