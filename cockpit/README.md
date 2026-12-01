# The cockpit

**Open the cockpit.** [Download the ZIP](https://github.com/notaprompt/creature-dreams/archive/refs/heads/main.zip), extract the whole folder, and double-click **`CREATURE.html`** inside. If you received the ZIP directly, start with extraction. The cockpit runs offline in your browser.

Today opens on a Thursday in Sam's life. Sam runs a small hardware and software studio with a client install to cover, a train to catch with Jo, and two payments for exactly $1,850. All the people, messages, bookings and receipts in this edition are fictional. The rooms use the plates from the Den on my Mac. [Today source](today.js) · [Room layout](index.html)

## Thursday

Ask “What changed on my train?” and follow the amended ticket. The reference on the ticket takes you back to the original. Open Sam’s profile for the other half of the story. Sam likes the quiet car for reading alone. Jo asked for two adjacent seats this time. Dev’s offer of a call during the ride is still a question. [Booking records](edition-data.js) · [Profile source](portrait.js)

Judgment has five open decisions. Open one to see what supports it and what might change it. Limit it to this trip, mark it handled, or change how much urgency matters. Return to Today to see what moved up. In the spring 2027 sketch, Bell Yard asks again six months later. Carry a decision through the night and see what Friday brings back. [Judgment source](decisions.js) · [Next Morning source](tomorrow.js)

Conversations accepts typed questions and short recordings. Replies use a handful of worked cases and a search of the local records. Text history stays in this tab's session storage where available. Audio stays in memory until the page reloads or the clip is removed. Recording needs microphone permission. Automatic transcription needs an installed on-device language pack and browser support. You can enter the transcript yourself. [Voice implementation](voice.js)

## Below the desk

The Brain opens on eight questions from the original cockpit. Enter a region, then a topic, to see up to eight records at a time. The map groups this edition by tags, references and a fixed vocabulary. A record can belong to several regions. The inspector keeps links to sources beyond the current page. [Atlas](atlas.js) · [Atlas view](atlas-view.js)

![The wall display with eight regions of Sam's memory](brain-preview.jpg)

Four sample feeds stand in for Gmail, Notes, Files and Calendar. Pause a feed to stop its heartbeat suggestions. Its earlier records stay readable. The sleep, self-model, Keeper and frontier rooms replay examples. The LoRA bench uses the historical training readings. The runnable SQLite notebook starts empty and takes your own notes. [Connected apps source](apps.js) · [Training notes](../training/README.md) · [Empty notebook](../memory/README.md#start-an-empty-notebook)

Once the cockpit is open, you can jump to a room by replacing `#today` at the end of its address. Try `#reference/DEMO-AMT-7Q4` for the ticket, `#portrait` for Sam’s profile, `#judgment` for decisions, `#tomorrow` for Next Morning, or `#wall` for the Brain display.

## Source

The record IDs, citations and booking references live together in the fixture. The router resolves a record from any room. From the repo root, `node --test cockpit/test/*.test.mjs` checks the fixture, graph grouping, decision queue and next-morning outcomes. [Records](edition-data.js) · [Router](edition.js) · [Tests](test/records.test.mjs)

I kept the HTML and JavaScript from ForgeFrame revision `08abcdc` as plain text, with a few personal labels and machine paths generalized. Search for `renderDenView`, `lgEnterCluster` and `renderSelfView` to find the Den, graph drill-down and Self. Vitals reads a monitor snapshot. The emergence study includes a planted pattern for checking the detector. [Original cockpit](source/index.html.txt) · [Vitals](source/vitals.html.txt) · [Emergence study](source/emergence.html.txt) · [Plate credits](plates/CREDITS.md)
