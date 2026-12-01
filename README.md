# CREATURE

CREATURE was the personal computer I tried to build on my Mac. I wanted something I could leave alone for a week and come back to with a thought neither of us had on Monday.

It started in a chat app I built called Guardian. I'd say something I was unsure of. The assistant would say it back with confidence. A few turns later we were both working from its version. Once I gave it persistent memory, that version could outlive the conversation. I wanted to see what it had kept, where it came from, and still get a say in what it learned about me. [My notes from March](https://campos.works/writing/on-observation-and-identity-modeling)

I pulled the memory engine into ForgeFrame. CREATURE grew around it. One program read finished coding sessions. While my Mac was idle, another looked for connections between memories and kept a dream journal. Its last reflection could change what it noticed next time. In the cockpit I could open the source notes and decide whether a proposed connection was worth keeping. [Follow a session through the code](system/README.md) · [The rest of CREATURE, including the unfinished experiments](system/experiments.md)

## Try it with two notes of your own

Run these from a clone with Node 24 installed.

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

On an empty notebook, the offline cycle records the two notes it selected. Your `fire 1` adds one connection at weight 0.5. Quit and reopen it to read the saved entry with `journal`. For dream prose, `sleep MODEL` uses an installed local Ollama model. To see the room where I read the originals, open `cockpit/index.html` from the clone. That walkthrough has its own fictional journal. [Notebook commands](memory/README.md) · [The Den](cockpit/README.md)

## What sleep changed

Dreams changed the graph on my Mac. I also trained three local LoRAs on a separate corpus. In a blind comparison, I recognized the voice I use when I talk to a chatbot. That changed my mind about what belonged in the training set.

I wrote the exporter for candidate training examples and left the trainer disconnected. [Voice runs](training/README.md) · [What went wrong in daily use](FIELD-NOTES.md) · [What gets to stick](JUDGMENT.md)

Alexander Campos
