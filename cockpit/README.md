# The cockpit

Download or clone the repo and open `cockpit/index.html` in a browser. The rooms run from disk with plain HTML, CSS and JavaScript. I kept the plates and the layout from the Den I used on my Mac. The records belong to Sam, the fictional founder of a small hardware and software studio. There is a client pilot to cover, a train to catch, a heat pump to repair, and a borrowed microphone from a weekend sound-mapping project. [Open the Den](index.html)

## Three ways in

- **Brain.** Watch the customer’s install request bring Friday’s train back into view. Open a source, or switch to Inspect memories to select a node and trace its neighbors. Wall display leaves the sky on screen. [Brain](index.html#brain) · [Wall display](index.html#wall) · [Inspect memories](index.html#connections)
- **Graph of Me.** A customer trip became a proposed preference for Friday travel. Open Sam’s correction to see how narrow the original exception was. [Graph of Me](index.html#graph-of-me) · [Correction](index.html#record/friday-correction)
- **Tomorrow.** In the 2027 sketch, answer another pilot request, correct the reading or mute it. Advance to Friday to see what your decision puts first on the desk. The LoRA bench shows the training runs I actually did. Its 8B curve comes from logged validation readings. [Tomorrow](index.html#tomorrow) · [LoRA bench](index.html#lora) · [Recorded readings](../training/8b/val-curve.txt)

## Inside this edition

The source records are in one file. Each has an ID, a kind, a provenance label and links to other records. Opening `#record/recorder-note` resolves that ID throughout the house. The Brain and wall display animate those links. The inspector lets you select one record at a time. The sleep and judgment rooms use the same records to replay a dream or walk through a correction. The model, Keeper and routing controls run scripted examples. [Records](edition-data.js) · [Inspector graph](graph.js) · [Wall renderer](wall.js) · [Sleep and judgment](inner-life.js) · [Instruments](instruments.js)

The room router runs the heartbeat and the familiar's question queue. It keeps the clock and your responses in the tab's session storage when the browser allows it. Tomorrow saves your place there too. The two-note notebook has its own SQLite database. That's the place to try the memory engine with your own material. [Room router](edition.js) · [2027 scenario](tomorrow.js) · [Empty notebook](../memory/README.md#start-an-empty-notebook)

From the repo root, run `node --test cockpit/test/records.test.mjs` to check record IDs, links, the original sound-note alias and all six possible Friday records.

The [connected apps](index.html#apps) use four sample feeds. Pause one, open [Heartbeat](index.html#pulse), and its suggestion drops out of the queue. The records it contributed stay in the archive.

## Inside the original

I kept the HTML and JavaScript from ForgeFrame revision `08abcdc` as plain text, with a few personal labels and machine paths generalized. Search the main file for `renderDenView`, `renderJournalView` and `renderSelfView` to find the three rooms. Vitals reads a monitor snapshot. The emergence study includes a planted pattern for checking the detector. [Main cockpit](source/index.html.txt) · [Vitals](source/vitals.html.txt) · [Emergence study](source/emergence.html.txt) · [Plate credits](plates/CREDITS.md)
