# CREATURE

I wanted to leave my Mac alone for a week and come back to a thought neither of us had on Monday. CREATURE grew out of trying to make that work.

I started with a chat app called Guardian. I'd say something I was unsure of. The assistant would say it back with confidence. A few turns later we'd both be working from its version. Giving it a memory meant that version could still be there when I came back a month later. [My notes from March](https://campos.works/writing/on-observation-and-identity-modeling)

Later I trained a local model on my writing. Its validation loss went down. I read pairs of replies to the same prompt with the model names hidden. I recognized the voice. **It had learned how I talk to a chatbot.** Those were my words, and I'd still picked the wrong examples for the voice I wanted. That was one of three LoRAs I trained on the Mac. [Voice experiments](training/README.md)

ForgeFrame was the memory engine I pulled out of Guardian. Chronicle saved findings from my coding sessions there. While my Mac was idle, CREATURE could put one beside a note from another project and write a dream about the two. Its reflection could change which pair it read first next time. In the Den I could read the sources and decide which connections to keep. I wrote an exporter for candidate training examples. The voice trainer and the dreamer stayed separate. [Follow one session through the code](system/README.md)

I kept giving it more to do. Eyes had a short window onto my screen. Hands could work in a browser tab. Keeper shared out time on the machine. The spine routed work, and the frontier seam filtered what an outside model could read. All of that made me care more about a small decision in the personal Journal. It saved my words first. The model's reading went in a second record pointing back to mine. A month later I could still disagree with it. [The rest of CREATURE, including the unfinished experiments](system/experiments.md) · [What went wrong as it ran](FIELD-NOTES.md) · [What could still go wrong with a correction](SEAMS.md)

## Look around the Den

Open `cockpit/index.html` in a browser from a downloaded copy of the repo. The folios open a fictional sound-mapping journal. Follow the dream about a blank square on the map back to the recorder test. The winged hourglass opens the dreamer's reflection. Everything in this walkthrough works offline, with no install. [Preview the room](cockpit/den-preview.jpg) · [Cockpit notes](cockpit/README.md)

## Try it with two notes of your own

The notebook starts empty and saves to SQLite on your machine. From the repo root, with Node 24 installed, run

```sh
cd memory
npm ci
npm start
```

At the notebook prompt, try these or substitute two things you noticed today.

```text
note An unsurveyed square prints the same color as a quiet one.
note Unplugging the microphone still produces a silent recording.
sleep
pairs
fire 1
list
```

With those two notes, `sleep` saves an offline cycle record. `fire 1` keeps the connection. You should see `3 records · 1 edge`. Quit, reopen with `npm start`, and type `journal` to see the two sources again. For a written dream, use `sleep MODEL` with an installed local Ollama model. [Notebook commands](memory/README.md)

Alexander Campos
