# The cockpit

Download or clone this repo, then open `cockpit/index.html` in a browser. The folios open the journal. The winged hourglass opens the dreamer. Follow the source links on the dream entry to read the two observations that put the idea in reach.

I used the cockpit to move between stored memories, the journal and the system’s account of itself. The objects in the Den doubled as navigation. The owl, winged hourglass and Dürer study here are the plates from that interface. The labels on the doors retain their room numbers in the larger house.

This edition uses a fictional sound-mapping project. Both observations, the dream and the reflection were written for the walkthrough. The original stylesheet supplies the theme, room layout and journal typography. A small offline stylesheet handles navigation, focus and phone screens. It runs directly from disk with no scripts, model, credentials, or daemon connection.

![The Den in the offline edition](den-preview.jpg)

### Inside the original

The three files in [source](source/) are the committed HTML and JavaScript from ForgeFrame revision `08abcdc`, saved as plain text. Open them in an editor. A few personal labels and machine-specific path examples have been generalized.

- [Main cockpit](source/index.html.txt). Search for `renderDenView` to find how the room was assembled, `renderJournalView` for the archive, and `renderSelfView` for the reflection timeline.
- [Vitals](source/vitals.html.txt). Builds the view from the local monitor’s snapshot.
- [Emergence study](source/emergence.html.txt). An experimental visual instrument with a seeded simulation mode and a separate path that used graph snapshots.

The graph engine, operational controls and PWA installation belong to the original deployment. The offline walk uses the Den, journal and self views. Art sources are recorded in the [plate credits](plates/CREDITS.md).
