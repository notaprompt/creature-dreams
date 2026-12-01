/* A reader for the fictional Sam records. Views and filters never create a profile fact. */
(function () {
  'use strict';
  const mounts = new WeakMap();
  const types = {
    source: 'Source records',
    reading: 'Model readings',
    decision: 'Sam’s decisions',
    open: 'Open questions',
  };
  const cases = [
    {
      id: 'rail',
      label: 'On the train',
      title: 'Who’s in the next seat?',
      required: [
        'rail-issued',
        'rail-amended',
        'quiet-alone',
        'jo-seat-note',
        'rail-profile',
        'rail-context',
        'rail-question',
      ],
      scope:
        'Sam likes quiet for solo reading trips. On the October trip with Jo, they wanted to sit together. The call still needs an answer.',
      rows: [
        {
          type: 'decision',
          title: 'When Sam travels alone',
          text: 'Sam names quiet time to read as a preference for solo trips.',
          ids: ['quiet-alone', 'rail-context'],
        },
        {
          type: 'source',
          title: 'Friday with Jo',
          text: 'The issued ticket and its amendment share Amtrak reference DEMO-AMT-7Q4. The departure stayed at 15:18 on Friday 9 October. The amended outbound seats are 8A and 8C, with no additional charge. Jo asked to sit together and talk.',
          ids: ['rail-issued', 'rail-amended', 'jo-seat-note'],
        },
        {
          type: 'reading',
          title: 'How far does the preference travel?',
          text: 'The profile suggestion tests whether a preference from solo travel applies on this shared journey. Sam’s correction gives the limit.',
          ids: ['rail-profile', 'rail-context'],
        },
        {
          type: 'open',
          title: 'Will Sam take the call?',
          text: 'Dev offered ten minutes at 15:40 or a written trace. The amended ticket settles the seats. Sam still gets to choose how to hear from Dev.',
          ids: ['call-slot', 'rail-question'],
        },
      ],
    },
    {
      id: 'fridays',
      label: 'Friday work',
      title: 'Two trips to cover a launch',
      required: ['friday-correction', 'friday-trait', 'cover-note', 'handoff-decision'],
      scope:
        'Sam took two Friday trips to cover launches and wants to be asked about each new date.',
      rows: [
        {
          type: 'source',
          title: 'The two trips',
          text: 'Sam’s September note records two cover trips. One meant staying away overnight. On the other Sam came straight back.',
          ids: ['cover-note', 'pilot-visit'],
        },
        {
          type: 'reading',
          title: 'The proposed shortcut',
          text: 'The model suggested offering Friday for the next out-of-town install. Both examples came from the same kind of exception.',
          ids: ['friday-trait', 'cover-note'],
        },
        {
          type: 'decision',
          title: '“Check each one with me.”',
          text: 'Sam kept the two trip records and corrected the standing inference. For the current job, Sam wants to ask Inez about Monday.',
          ids: ['friday-correction', 'handoff-decision'],
        },
        {
          type: 'open',
          title: 'A bench pass has an owner',
          text: 'Dev offered to bench-test. The front desk still has to confirm access before Inez can publish an install date.',
          ids: ['pilot-dry-run', 'quiet-pilot', 'handoff-question'],
        },
      ],
    },
    {
      id: 'sharing',
      label: 'Calendar privacy',
      title: 'What the studio can have',
      required: ['family-boundary', 'family-supper', 'friday-train', 'handoff-decision'],
      scope:
        'For this Friday, Sam allows the studio to hear “unavailable after 14:30.” The dinner and train details belong on the household calendar.',
      rows: [
        {
          type: 'source',
          title: 'The private calendar',
          text: 'Jo invited Sam to dinner at 19:00 after the kitchen work. Their 15:18 train gets them there together.',
          ids: ['family-supper', 'friday-train'],
        },
        {
          type: 'decision',
          title: 'A narrower work reply',
          text: 'Sam chose the availability window for the reply and kept the address, reason and rail reservation private. Sam also chose to send the note personally.',
          ids: ['family-boundary', 'handoff-decision'],
        },
        {
          type: 'open',
          title: 'When can the client publish a date?',
          text: 'Inez is waiting for the front desk to confirm access. Her request concerns the public install date. Sam’s rule covers the details of the household calendar.',
          ids: ['quiet-pilot', 'family-boundary', 'front-desk-slot'],
        },
      ],
    },
    {
      id: 'deposits',
      label: 'House and studio',
      title: 'Two receipts for $1,850',
      required: ['studio-payment', 'pump-deposit', 'deposit-dream', 'deposit-correction'],
      scope:
        'Sam checked the accounts and kept both payments. The metal housings belong to the studio. The heat pump belongs to the household.',
      rows: [
        {
          type: 'source',
          title: 'What each account paid',
          text: 'Alderfold paid Plover Metal half of a $3,700 enclosure invoice. The household paid the same amount against a $7,400 heat-pump quote. Each payment has its own receipt.',
          ids: ['studio-invoice', 'studio-payment', 'pump-quote', 'pump-deposit'],
        },
        {
          type: 'reading',
          title: 'The overnight question',
          text: 'The two debit memos both say “deposit.” The dream asked which account paid each one.',
          ids: ['deposit-dream', 'studio-payment', 'pump-deposit'],
        },
        {
          type: 'decision',
          title: 'Keep both',
          text: 'Sam matched studio order DEMO-PO-118 to the Plover payment and household order DEMO-HVAC-23 to the heat pump. Those are the two entries Sam decided to keep.',
          ids: ['deposit-correction', 'enclosure-po', 'pump-order'],
        },
        {
          type: 'open',
          title: 'What is still due',
          text: 'The studio balance falls due on collection. The heat-pump quote still calls for someone to confirm access. A paid deposit settles neither of those questions.',
          ids: ['studio-payment', 'pump-quote'],
        },
      ],
    },
  ];
  function make(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, label) {
    const a = make('a', '', label);
    a.href = href;
    return a;
  }
  function control(label, fn) {
    const b = make('button', '', label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  function mount(root, input) {
    mounts.get(root)?.();
    const archive = new Map((input || []).filter((r) => r?.id).map((r) => [r.id, r]));
    const available = cases.filter((c) => c.required.every((id) => archive.has(id)));
    const panel = make('article', 'cp-portrait');
    panel.setAttribute('aria-label', 'Portrait of Sam');
    root.replaceChildren(panel);
    if (!available.length) {
      panel.append(make('p', '', 'This portrait opens with the fictional Sam records.'));
      return;
    }
    let selected = available[0],
      filter = 'all';
    const intro = make(
      'p',
      'cp-intro',
      'Sam runs Alderfold. Some of what shows up week after week is a preference. Some of it was just what the job required that Friday.',
    );
    const topics = make('nav', 'cp-topics');
    topics.setAttribute('aria-label', 'Portrait subjects');
    const subject = make('section', 'cp-subject'),
      heading = make('h2', 'cp-heading'),
      summary = make('p', 'cp-scope');
    const filters = make('div', 'cp-filters');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Filter the evidence');
    const excerpt = make('div', 'cp-excerpt'),
      lane = make('section', 'cp-lane');
    lane.setAttribute('aria-label', 'Your decisions');
    const notice = make('p', 'cp-sr');
    notice.setAttribute('role', 'status');
    subject.append(heading, summary, filters, excerpt);
    panel.append(intro, topics, subject, lane, notice);
    function evidence(ids) {
      const list = make('ul', 'cp-refs');
      for (const id of [...new Set(ids)]) {
        const r = archive.get(id);
        if (!r) continue;
        const item = make('li');
        item.append(link('#record/' + encodeURIComponent(id), r.title || id));
        list.append(item);
      }
      return list;
    }
    function chooseTopic(c) {
      selected = c;
      filter = 'all';
      render();
      notice.textContent = 'Showing ' + c.label + '.';
    }
    const topicButtons = available.map((c) => {
      const b = control(c.label, () => chooseTopic(c));
      topics.append(b);
      return [c, b];
    });
    const filterButtons = [['all', 'All evidence'], ...Object.entries(types)].map(
      ([kind, label]) => {
        const b = control(label, () => {
          filter = kind;
          render(false);
          notice.textContent = 'Showing ' + label.toLowerCase() + ' for ' + selected.label + '.';
        });
        filters.append(b);
        return [kind, b];
      },
    );
    function render(send = true) {
      for (const [c, b] of topicButtons) b.setAttribute('aria-pressed', String(c === selected));
      for (const [key, b] of filterButtons) {
        b.setAttribute('aria-pressed', String(filter === key));
        b.disabled = key !== 'all' && !selected.rows.some((row) => row.type === key);
      }
      heading.textContent = selected.title;
      summary.textContent = selected.scope;
      const visibleRows = selected.rows.filter((row) => filter === 'all' || row.type === filter);
      const sourceCount = new Set(
        visibleRows.flatMap((row) => row.ids).filter((id) => archive.has(id)),
      ).size;
      excerpt.replaceChildren(
        make(
          'div',
          'cp-count',
          sourceCount + ' linked ' + (sourceCount === 1 ? 'record' : 'records'),
        ),
      );
      for (const row of visibleRows) {
        const strip = make('section', 'cp-row cp-' + row.type);
        strip.append(
          make('div', 'cp-type', types[row.type]),
          make('h3', '', row.title),
          make('p', '', row.text),
          evidence(row.ids),
        );
        excerpt.append(strip);
      }
      if (send) {
        const first = selected.rows.find((row) => row.type === 'decision') || selected.rows[0];
        root.dispatchEvent(
          new CustomEvent('creature:inspect', {
            bubbles: true,
            detail: {
              recordId: first.ids[0],
              title: selected.title,
              body: selected.scope,
              label: 'Sam’s stated scope',
            },
          }),
        );
      }
    }
    function isReview(r) {
      return (
        r &&
        (r.id === 'morning-verdict' ||
          (r.kind === 'judgment' && Array.isArray(r.tags) && r.tags.includes('user-decision')))
      );
    }
    function decisions() {
      const all = new Map([...archive].filter(([, r]) => isReview(r)));
      if (window.CreatureDecisions?.receipts) {
        for (const [id, r] of all) if (r.kind === 'judgment') all.delete(id);
        for (const r of window.CreatureDecisions.receipts()) if (isReview(r)) all.set(r.id, r);
      }
      if (window.CreatureTomorrow?.record) {
        all.delete('morning-verdict');
        const morning = window.CreatureTomorrow.record();
        if (isReview(morning)) all.set(morning.id, morning);
      }
      return [...all.values()];
    }
    function renderLane() {
      const items = decisions();
      lane.replaceChildren(make('h2', '', 'Your decisions'));
      if (items.length) {
        const list = make('ul', 'cp-reviews');
        for (const r of items) {
          const li = make('li');
          li.append(
            link('#record/' + encodeURIComponent(r.id), r.title),
            make('p', '', r.body),
            make('span', 'cp-review-source', r.provenance),
          );
          list.append(li);
        }
        lane.append(list);
      } else
        lane.append(
          make('p', '', 'A judgment you save in this tab will appear here with its sources.'),
        );
      const routes = make('div', 'cp-routing');
      routes.append(
        link('#judgment', 'Open the judgment desk'),
        link('#tomorrow', 'Open the next morning'),
      );
      lane.append(routes);
    }
    document.addEventListener('creature:decisions', renderLane);
    document.addEventListener('creature:future', renderLane);
    render();
    renderLane();
    const cleanup = () => {
      document.removeEventListener('creature:decisions', renderLane);
      document.removeEventListener('creature:future', renderLane);
      if (mounts.get(root) === cleanup) mounts.delete(root);
    };
    mounts.set(root, cleanup);
    return cleanup;
  }
  window.CreaturePortrait = { mount };
})();
