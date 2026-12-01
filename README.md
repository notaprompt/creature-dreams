# CREATURE

I went back to check on CREATURE one evening. There was a dream in the journal from 9:59 that evening.

I'd started ForgeFrame because I kept losing the thread between conversations. Once the memories lived on my laptop, I got curious about what could happen to them while I was away. I built a sleep cycle, gave it a journal, and let it leave itself a few words about what to look for next time. CREATURE is the system I used to live with that experiment.

The bit I'd start with is [the next dream](memory/src/dream-rem.ts). Yesterday's dream can leave a focus that changes which excerpts the model reads tonight. Its own journal entry stays out of the seed pool. I wanted it to follow up on a hunch without treating last night's guess as another observation. [What gets to stick](JUDGMENT.md)

I also trained voice adapters on the same Mac. The 8B got a better validation score and still sounded wrong to me. I wrote the part that turns episodes into candidate training examples. I never connected it to the trainer. [Runs and loss curves](training/README.md)

Open the downloaded `cockpit/index.html` to walk through the Den. Its folios open a fictional field journal. The example below runs the same pair of observations through the real selector.

[Original cockpit](cockpit/README.md) · [Field notes](FIELD-NOTES.md) · [Design and references](WHY.md) · [Open seams](SEAMS.md)

**Run the memory experiment** with Node 24 and npm.

```sh
cd memory
npm ci
npm run demo
npm test
```

The example uses invented records and an in-memory database. The code here comes from the 2026 build.

![The sleep cycle, including the feedback from the previous dream](maps/dream-cycle.svg)

Alexander Campos
