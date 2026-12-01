# Field notes

**July 24.** I gave each dream a say in what the next one would read. Within a day the same words were coming back in its proposed focus. Association, pattern, cluster. I was giving the model mostly graph metadata. Those words described almost everything it could see. I gave it the tags on the actual seed memories and filtered the generic terms before saving its next focus. [Self-model](memory/src/self-model.ts)

**August 5.** An extra call to maintenance aged the graph again. The incident note records 85 passes and roughly 12,000 lost edges. I changed the decay calculation to use the time since the last edge update. A second pass a few minutes later would leave a freshly updated edge alone. That distinction barely showed up when I started sleep by hand. [NREM](memory/src/dream-nrem.ts)

**August 6.** A second scheduler could still ask for sleep every minute. The repair commit records 959 cycles getting past the daemon's guard. Two jobs could each believe enough time had passed. The journal timestamps gave them a shared record to consult. Multiple entry points remained a source of trouble. [Scheduler excerpt](daemon/README.md)

**August 7.** The 8B voice run ended with validation loss at 2.575, down from 3.098. The material sounded like the way I talk to a chatbot. For the next run I'd hold back some writing from the setting where I actually want the voice to work, then read the replies blind before choosing a checkpoint. [Training notebook](training/README.md)

<a name="august-21"></a>

**August 21.** Two dreams an hour apart paired a video I’d saved about nineteen ways to use Claude with a job-board idea I’d shelved. The first compared the advantage the video promised with what someone looking for work could actually use. When I read them side by side, the nineteen keys in the first dream had become nineteen tools in the second. Each reflection also cited a journal entry CREATURE had written that morning. That evening I changed the selector to exclude its own dream journals and skip notes it had picked in recent cycles. [Seed selection](memory/src/dream-seeding.ts) · [Recent cycles](daemon/daemon.ts)

**November 30.** The last entry that month landed at 21:59. When I counted records tagged `dream-journal` on December 1, I found 220 in September, 227 in October and 275 in November. That’s 722 entries across 83 dates. Of those entries, 549 had a dream narrative. The writer could also save a template when generation failed. I can count what the Mac wrote. I don’t have a reliable count of the connections I kept. [Journal writer](memory/src/dream-journal.ts) · [How I graded a pair](memory/src/dream-seeding.ts)

The first three entries come from the ForgeFrame development history (`db1a0e4`, `bb0c754`, and `9f3a938`). The monthly figures are aggregate counts from the local December 1 inventory.
