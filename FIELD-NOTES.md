# Field notes

**July 24.** I gave each dream a say in what the next one would read. Within a day the same words were coming back in its proposed focus. Association, pattern, cluster. I was giving the model mostly graph metadata. Those words described almost everything it could see. I gave it the tags on the actual seed memories and filtered the generic terms before saving its next focus. [Self-model](memory/src/self-model.ts)

**August 5.** An extra call to maintenance aged the graph again. The incident note records 85 passes and roughly 12,000 lost edges. I changed the decay calculation to use the time since the last edge update. A second pass a few minutes later would leave a freshly updated edge alone. That distinction barely showed up when I started sleep by hand. [NREM](memory/src/dream-nrem.ts)

**August 6.** A second scheduler could still ask for sleep every minute. The repair commit records 959 cycles getting past the daemon's guard. Two jobs could each believe enough time had passed. The journal timestamps gave them a shared record to consult. Multiple entry points remained a source of trouble. [Scheduler excerpt](daemon/README.md)

**August 7.** The 8B voice run ended with validation loss at 2.575, down from 3.098. The material sounded like the way I talk to a chatbot. For the next run I'd hold back some writing from the setting where I actually want the voice to work, then read the replies blind before choosing a checkpoint. [Training notebook](training/README.md)

**November 30.** On December 1 a count of the journal store found 220 entries in September, 227 in October, and 276 in November. The latest entry was dated November 30 at 21:59. The system had continued writing while my attention was elsewhere. A journal row can also be written from a fallback template. How many of those nights produced something worth bringing back is still an open question. [Journal writer](memory/src/dream-journal.ts)

The first three entries come from the ForgeFrame development history (`db1a0e4`, `bb0c754`, and `9f3a938`). The monthly figures are aggregate counts from the local December 1 inventory.
