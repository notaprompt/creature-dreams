# CREATURE

**Personal memory, sleep, and local fine-tuning on my Mac.**

I wanted to leave my Mac alone for a week and come back to a thought neither of us had on Monday.

| Experiment | What happened |
| --- | --- |
| **[Personal memory](memory/README.md#replay-a-correction)** | I kept notes and corrections in a local graph. In a replay of 48 hourly searches, an old claim came back marked current. Its correction was still in SQLite. |
| **[Sleep](memory/README.md#run-the-fixed-example)** | While the Mac was idle, a local model read pairs of notes from different parts of the graph. A focus from one dream could change which pair it read next. [What happened when the same notes came back](FIELD-NOTES.md#august-21) |
| **[Local fine-tuning](training/README.md)** | I ran three LoRA experiments. The 8B model’s validation loss fell. When I read the replies blind, I recognized **how I talk to a chatbot**. |

**[Run the memory experiment](memory/README.md#replay-a-correction).** From the repo root with Node 24 installed:

```sh
cd memory && npm ci && npm run replay:correction
```

Watch what happens to the same correction with recall reinforcement off and on. Run `npm start` in that directory for an [empty local notebook of your own](#try-it-with-two-notes-of-your-own).

**[Open the offline cockpit](https://github.com/notaprompt/creature-dreams/archive/refs/heads/main.zip).** Unzip the download and double-click **`CREATURE.html`**. Sam’s week is fictional. In **Sleep**, open **Dream entry**. Sam’s household and studio each paid a $1,850 deposit. You can read both receipts before deciding whether to keep the connection in **Human review**. The training curves under **Local fine-tuning** are from my runs.

[![Sam’s Thursday desk in CREATURE. Download the offline demo.](cockpit/today-preview.jpg)](https://github.com/notaprompt/creature-dreams/archive/refs/heads/main.zip)

## Where it came from

In my first chat app, Guardian, I’d say something I was unsure of. The assistant would say it back with confidence. A few turns later we’d both be working from its version. In CREATURE’s Journal I saved my words first. The model’s reading got its own record pointing back to mine. [My March notes](https://campos.works/writing/on-observation-and-identity-modeling) · [What gets to stick](JUDGMENT.md)

ForgeFrame held the graph. Chronicle fed it findings from my coding sessions. When I first let a dream steer the next one, “association,” “pattern,” and “cluster” kept coming back. I had given the model graph metadata. I changed what it could read to include the tags on the actual notes. [July field notes](FIELD-NOTES.md) · [Follow one note through the system](system/README.md)

In the Den, my review room, I could read the two sources behind a proposed connection and decide whether to keep it. I wrote an exporter that could draw training examples from recorded experience during sleep. The voice trainer still read from a separate corpus. [Training path](SEAMS.md) · [The other experiments, including the unfinished ones](system/experiments.md)

## Try it with two notes of your own

With Node 24 installed, run these from the repo root.

```sh
cd memory
npm ci
npm start
```

```text
note An unsurveyed square prints the same color as a quiet one.
note Unplugging the microphone still produces a silent recording.
sleep
pairs
fire 1
list
```

A fresh notebook should show `3 records · 1 edge`. Quit and reopen with `npm start`. Type `journal` to see the pair and the graph as it was when sleep ran. Type `list` to see the edge you kept afterward. [Notebook commands](memory/README.md) · [Tests](memory/notebook.test.mjs)
