# CREATURE

In Guardian I'd say something uncertain, the assistant would rephrase it with confidence, and a few turns later we'd both be working from its version. I built a way to follow a principle back to the sessions it came from. I pulled the shared infrastructure into ForgeFrame. CREATURE was where I lived with the result on my Mac. What should it be allowed to learn about me while I'm away? [My March notes](https://campos.works/writing/on-observation-and-identity-modeling)

Follow one finished coding session through the code. Chronicle records what it thinks happened. ForgeFrame can bring that finding back in a dream. In the Den I can read the journal and decide which proposed connections to keep. [A session through the system](system/README.md)

**Attention.** An experience can stay with you because it had stakes that day. I borrowed that for the graph. Charged notes get more scrutiny. Recalling two notes together can strengthen their link. During sleep a local model reads across disconnected parts of the graph and writes a hunch in its journal. Its focus can guide tomorrow's reading. The journal stays out of the ordinary seed pool so the hunch can't come back as fresh evidence for itself. [Sleep cycle](maps/dream-cycle.svg)

**Judgment.** Guardian distilled raw sessions into summaries, patterns, then principles. ForgeFrame gave a principle tag real consequences. It survives ordinary decay. One decision I'd change is that approving a summary also accepts the model's suggested tags. I can agree with its account of Tuesday and still disagree that this is who I am. [What gets to stick](JUDGMENT.md)

**Privacy.** A cloud model can help me design a field guide legend without knowing where the nests are. CREATURE's local agent writes a standalone question. The default gate checks that text before dispatch. A poorly written question can still give too much away. [Original routing diagram](https://campos.works/creature/architecture.svg)

**What sleep changed.** A dream could change what I revisited in the graph. I trained the voice adapters on a separate corpus. The 8B run got better at predicting held-out writing and still sounded wrong to me. [Voice runs](training/README.md)

## Start with your own notes

From a clone, use Node 24 and npm.

```sh
cd memory
npm ci
npm start
```

Add two observations with `note` and a rule with `principle`. Type `sleep`, then `journal`, to see what went into the cycle. Use `pairs` to review a connection. Quit and reopen the notebook to pick up where you left off. The default works without a model. [Notebook commands and local narration](memory/README.md)

To see the room where I read the journal, open `cockpit/index.html` and click the folios. This offline edition of the Den uses a fictional journal. [The Den](cockpit/README.md) · [Field notes](FIELD-NOTES.md) · [Design references](WHY.md) · [Open seams](SEAMS.md)

Alexander Campos
