# CREATURE

I wanted to leave my Mac alone for a week and come back to a thought neither of us had on Monday.

CREATURE kept my notes in a local memory graph, paired observations from disconnected parts of it during idle time, and used a local model to write down how they might fit together.

**Try the cockpit.** Unzip the repo and open `cockpit/index.html` in your browser. The Den opens on a week in the life of Sam, who runs a small product studio. A customer wants a Friday install. Sam has a train to catch. In Graph of Me you can see why the system thought Sam would travel and what Sam actually said. [Download ZIP](https://github.com/notaprompt/creature-dreams/archive/refs/heads/main.zip) · [Cockpit entry](cockpit/index.html) · [Start empty with your own notes](#try-it-with-two-notes-of-your-own)

[![The Brain tracing a connection across Sam’s week](cockpit/brain-preview.jpg)](cockpit/index.html#wall)

I started with a chat app called Guardian. I'd say something I was unsure of. The assistant would say it back with confidence. A few turns later we'd both be working from its version. In CREATURE's personal Journal I saved my words first. The model's reading went into a second record pointing back to mine. [My March notes](https://campos.works/writing/on-observation-and-identity-modeling)

Later I trained an 8B model on examples drawn mostly from my chat history. Its validation loss went down. I read the base and tuned replies side by side with the labels hidden. I recognized the voice. **It had learned how I talk to a chatbot.** That was one of three local LoRA runs. I wrote an exporter for training examples from dreams, but never connected it to the trainer. [Training notes and loss curves](training/README.md)

Chronicle fed session findings into ForgeFrame. Recalling notes together could strengthen their connection. With self-reflection on, a focus from one dream could move a pair up the next shortlist. I could grade a fresh pair in the cockpit. The code tour follows one finding from intake through that decision. [System walkthrough](system/README.md) · [Other experiments](system/experiments.md) · [What broke](FIELD-NOTES.md) · [Cockpit rooms and original source](cockpit/README.md)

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

A fresh notebook should show `3 records · 1 edge`. Quit, reopen with `npm start`, and type `journal` to see what survived. [Notebook commands](memory/README.md) · [Tests](memory/notebook.test.mjs)
