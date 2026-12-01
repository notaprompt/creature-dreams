/* Editorial review cases for the offline edition. Weights order attention. */
(() => {
  'use strict';

  const factors = { time: 'Time pressure', impact: 'Impact', uncertainty: 'Uncertainty' };
  const levels = [
    [0, 'Ignore'],
    [1, 'Normal'],
    [3, 'Emphasize'],
  ];
  const states = {
    open: 'Keep open',
    handled: 'Handled',
    low: 'Low priority',
    dismissed: 'Doesn’t matter',
    scoped: 'Only in this context',
  };
  const cases = [
    {
      id: 'pilot-install',
      area: 'Studio',
      title: 'Can anyone commit to the Bell Yard install?',
      reason:
        'Inez has a lobby window. The restart fault and the name of the installer are still open.',
      supportLabel: 'Why it came up',
      support: ['pilot-window', 'handoff-decision'],
      counterLabel: 'What holds it up',
      counter: ['firmware-hold', 'pilot-dry-run'],
      scope: 'Only the current Bell Yard install.',
      factors: {
        time: [2, 'Inez asked about Friday. Monday is still a proposal.'],
        impact: [3, 'A slot affects the front desk, the installer and the pilot hardware.'],
        uncertainty: [
          1,
          'The remaining question is who can cover the site after the bench check.',
        ],
      },
    },
    {
      id: 'rail-call',
      area: 'Travel & home',
      title: 'Move the work call off the train?',
      reason:
        'The amended booking puts Sam and Jo together. Sam likes quiet when travelling alone. Jo wants to be able to talk.',
      supportLabel: 'What changed',
      support: ['rail-amended', 'jo-seat-note', 'call-slot'],
      counterLabel: 'What the first reading missed',
      counter: ['quiet-alone', 'rail-context'],
      scope: 'This journey with Jo. Keep the solo-travel preference separate.',
      factors: {
        time: [3, 'The decision is due before Friday’s train and proposed call.'],
        impact: [2, 'It changes one work call and a shared journey.'],
        uncertainty: [1, 'The seats are confirmed. The call is still a proposal.'],
      },
    },
    {
      id: 'deposits',
      area: 'Studio & home',
      title: 'Can the two deposit entries be filed?',
      reason:
        'Both payments were $1,850. Sam matched one to the heat pump and one to the studio enclosures.',
      supportLabel: 'Why they looked alike',
      support: ['deposit-dream', 'studio-payment', 'pump-deposit'],
      counterLabel: 'What distinguishes them',
      counter: ['deposit-correction', 'pump-order', 'enclosure-po'],
      scope: 'Only the two October deposits and these two accounts.',
      factors: {
        time: [1, 'The filing is waiting. Neither receipt names a filing deadline.'],
        impact: [3, 'Merging the entries would drop a real payment from one account.'],
        uncertainty: [0, 'The orders and Sam’s correction account for both payments.'],
      },
    },
    {
      id: 'shore-recording',
      area: 'Fieldwork',
      title: 'Does the thin note belong on the sound map?',
      reason:
        'Sam heard it twice in the wind. A loose cable whistled against the rail in a different recording.',
      supportLabel: 'What Sam heard',
      support: ['wind-note', 'wind-dream'],
      counterLabel: 'Another possible source',
      counter: ['wire-note', 'first-tap'],
      scope: 'Only the note in these two windy clips.',
      factors: {
        time: [1, 'Sam can leave the species line open until the next listen.'],
        impact: [1, 'The decision affects a single field annotation.'],
        uncertainty: [
          3,
          'Neither the bench test nor the railing note identifies the sound in this clip.',
        ],
      },
    },
    {
      id: 'timer-cap',
      area: 'Side project',
      title: 'Make time for a softer timer cap?',
      reason:
        'The white cap clicks over the chime. Sam wanted to hear the timer in an ordinary kitchen.',
      supportLabel: 'Reason for a test',
      support: ['button-batch', 'timer-prototype'],
      counterLabel: 'What else needs the bench',
      counter: ['pilot-checklist', 'october-review'],
      scope: 'One kitchen timer prototype, separate from the lobby enclosure order.',
      factors: {
        time: [0, 'There is no date attached to the kitchen trial.'],
        impact: [1, 'The change would affect one prototype.'],
        uncertainty: [2, 'A kitchen listening test could settle whether the softer cap helps.'],
      },
    },
  ];
  const byId = new Map(cases.map((item) => [item.id, item]));
  const key = 'creature.review-desk.v1';
  const weights = { time: 1, impact: 1, uncertainty: 1 };
  const reviews = new Map();
  const validWeight = (value) => levels.some(([level]) => level === value);
  function cleanReview(value) {
    if (!value || !Object.hasOwn(states, value.status)) return null;
    if (value.status !== 'scoped') return { status: value.status };
    if (typeof value.scope !== 'string') return null;
    const scope = value.scope.trim().slice(0, 180);
    return scope ? { status: 'scoped', scope } : null;
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (saved && saved.version === 1) {
      for (const factor of Object.keys(factors)) {
        if (validWeight(saved.weights?.[factor])) weights[factor] = saved.weights[factor];
      }
      for (const item of cases) {
        const review = cleanReview(saved.reviews?.[item.id]);
        if (review) reviews.set(item.id, review);
      }
    }
  } catch {
    /* File URLs may have no storage. Keep working in memory. */
  }

  function receipt(item, review) {
    const lines = {
      open: 'I want to keep this question open.',
      handled: 'I marked this handled in my review.',
      low: 'Keep it on the list, below my open questions.',
      dismissed: 'This does not need my attention.',
      scoped: 'My judgment applies only here. ' + (review.scope || ''),
    };
    return {
      id: 'judgment-' + item.id,
      title: states[review.status] + ' · ' + item.title,
      body: lines[review.status],
      date: '2026-10-08',
      kind: 'judgment',
      area: item.area,
      status: review.status,
      provenance: 'Your review in the offline cockpit',
      tags: ['human review', 'user-decision', review.status],
      links: [...item.support, ...item.counter],
    };
  }
  function receipts() {
    return cases
      .filter((item) => reviews.has(item.id))
      .map((item) => receipt(item, reviews.get(item.id)));
  }
  function score(item) {
    return Object.keys(factors).reduce(
      (total, k) => total + item.factors[k][0] * weights[k],
      0,
    );
  }
  function ranked() {
    return cases
      .map((item, index) => ({
        id: item.id,
        title: item.title,
        area: item.area,
        reason: item.reason,
        index,
        links: [...item.support, ...item.counter],
        anchors: [...item.support, ...item.counter],
        status: reviews.get(item.id)?.status || 'open',
        score: score(item),
      }))
      .filter((row) => row.status === 'open' || row.status === 'low')
      .sort(
        (a, b) =>
          Number(a.status === 'low') - Number(b.status === 'low') ||
          b.score - a.score ||
          a.index - b.index,
      );
  }
  function changed() {
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ version: 1, weights, reviews: Object.fromEntries(reviews) }),
      );
    } catch {}
    document.dispatchEvent(
      new CustomEvent('creature:decisions', {
        bubbles: true,
        detail: { ranked: ranked(), receipts: receipts() },
      }),
    );
  }
  function setWeight(factor, value) {
    if (!Object.hasOwn(factors, factor) || !validWeight(value) || weights[factor] === value)
      return false;
    weights[factor] = value;
    changed();
    return true;
  }
  function review(id, status, scope) {
    const value = cleanReview({ status, scope });
    if (!byId.has(id) || !value) return false;
    reviews.set(id, value);
    changed();
    return true;
  }
  const settings = () => ({ ...weights });
  const esc = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  function mount(root, records) {
    const archive = new Map(records.map((r) => [r.id, r]));
    const desk = document.createElement('section');
    desk.className = 'cd-desk';
    desk.setAttribute('aria-label', 'Your judgment desk');
    root.replaceChildren(desk);
    let selected = (ranked()[0] || cases[0]).id,
      announce = '',
      policyOpen = false,
      orderOpen = false;
    function recordLinks(ids) {
      return ids
        .filter((id) => archive.has(id))
        .map(
          (id) =>
            '<a href="#record/' +
            encodeURIComponent(id) +
            '">' +
            esc(archive.get(id).title) +
            '</a>',
        )
        .join('');
    }
    function draw(focus) {
      const queue = ranked(),
        item = byId.get(selected),
        existing = reviews.get(selected);
      const choices = Object.entries(states)
        .map(
          ([k, label]) =>
            '<option value="' +
            k +
            '"' +
            (existing?.status === k ? ' selected' : '') +
            '>' +
            label +
            '</option>',
        )
        .join('');
      const closed = cases.filter(
        (c) => reviews.has(c.id) && !queue.some((row) => row.id === c.id),
      );
      const row = (c, detail) =>
        '<button class="cd-case" data-id="' +
        c.id +
        '" aria-pressed="' +
        (c.id === selected) +
        '"><span>' +
        esc(c.title) +
        '</span><small>' +
        esc(detail) +
        '</small></button>';
      const weightFields = Object.entries(factors)
        .map(
          ([k, label]) =>
            '<label>' +
            label +
            '<select data-weight="' +
            k +
            '">' +
            levels
              .map(
                ([n, option]) =>
                  '<option value="' +
                  n +
                  '"' +
                  (weights[k] === n ? ' selected' : '') +
                  '>' +
                  option +
                  '</option>',
              )
              .join('') +
            '</select></label>',
        )
        .join('');
      const explaining = Object.entries(factors)
        .map(([k, name]) => {
          const [n, why] = item.factors[k];
          return (
            '<li><strong>' +
            name +
            '</strong><span>' +
            esc(why) +
            '</span><code>' +
            n +
            ' × ' +
            weights[k] +
            ' = ' +
            n * weights[k] +
            '</code></li>'
          );
        })
        .join('');
      desk.innerHTML =
        '<div class="cd-grid"><div class="cd-index"><h2>What needs me</h2><p class="cd-count">' +
        queue.length +
        ' active · ' +
        closed.length +
        ' reviewed</p>' +
        '<details class="cd-policy"' +
        (policyOpen ? ' open' : '') +
        '><summary>Set priorities</summary><div>' +
        weightFields +
        '</div><p>These settings reorder your queue. A low-priority case stays behind the open cases.</p></details>' +
        '<div class="cd-list">' +
        (queue
          .map((c) => row(c, c.area + (c.status === 'low' ? ' · low priority' : '')))
          .join('') || '<p>All five reviews are filed.</p>') +
        '</div>' +
        (closed.length
          ? '<h3>Filed reviews</h3>' +
            closed.map((c) => row(c, states[reviews.get(c.id).status])).join('')
          : '') +
        '</div>' +
        '<div class="cd-sheet"><p class="cd-area">' +
        esc(item.area) +
        '</p><h2 tabindex="-1" class="cd-title">' +
        esc(item.title) +
        '</h2><p>' +
        esc(item.reason) +
        '</p>' +
        '<div class="cd-sources"><section><h3>' +
        esc(item.supportLabel) +
        '</h3>' +
        recordLinks(item.support) +
        '</section><section><h3>' +
        esc(item.counterLabel) +
        '</h3>' +
        recordLinks(item.counter) +
        '</section></div>' +
        '<details class="cd-score"' +
        (orderOpen ? ' open' : '') +
        '><summary>Why this place in the queue?</summary><ol>' +
        explaining +
        '</ol><p>Priority points: ' +
        score(item) +
        '. Equal totals follow the original case order. The factors are part of this sample.</p></details>' +
        '<form class="cd-form"><label>My judgment<select name="status">' +
        choices +
        '</select></label><label class="cd-scope"' +
        (existing?.status === 'scoped' ? '' : ' hidden') +
        '>Where it applies<input name="scope" maxlength="180" value="' +
        esc(existing?.scope || item.scope) +
        '"></label><button type="submit">Save judgment</button></form>' +
        (existing
          ? '<a class="cd-receipt" href="#record/judgment-' +
            item.id +
            '">Read your saved review ↗</a>'
          : '') +
        '<p class="cd-status" role="status">' +
        esc(announce) +
        '</p></div></div><a class="cd-guardian" href="#guardian">Guardian’s original judgment study ↗</a>';
      if (focus) {
        const dest = desk.querySelector(focus);
        if (dest) dest.focus({ preventScroll: true });
      }
    }
    function saveView() {
      policyOpen = desk.querySelector('.cd-policy').open;
      orderOpen = desk.querySelector('.cd-score').open;
    }
    function onClick(e) {
      const button = e.target.closest('button[data-id]');
      if (!button) return;
      saveView();
      selected = button.dataset.id;
      announce = '';
      draw('.cd-title');
    }
    function onChange(e) {
      const factor = e.target.dataset.weight;
      if (factor) {
        saveView();
        if (setWeight(factor, Number(e.target.value))) {
          const first = ranked()[0];
          announce = first ? 'First in your queue: ' + first.title : 'All reviews are filed.';
          draw('[data-weight="' + factor + '"]');
        }
      } else if (e.target.name === 'status') {
        const wrap = desk.querySelector('.cd-scope'),
          scoped = e.target.value === 'scoped';
        wrap.hidden = !scoped;
        wrap.querySelector('input').required = scoped;
      }
    }
    function onSubmit(e) {
      e.preventDefault();
      saveView();
      const values = new FormData(e.target),
        status = String(values.get('status')),
        scope = String(values.get('scope') || '').trim();
      if (status === 'scoped' && !scope) {
        desk.querySelector('[name=scope]').focus();
        return;
      }
      if (review(selected, status, scope)) {
        announce = 'Review saved. ' + states[status] + '.';
        draw('.cd-receipt');
      }
    }
    desk.addEventListener('click', onClick);
    desk.addEventListener('change', onChange);
    desk.addEventListener('submit', onSubmit);
    draw();
    return () => {
      desk.removeEventListener('click', onClick);
      desk.removeEventListener('change', onChange);
      desk.removeEventListener('submit', onSubmit);
    };
  }
  window.CreatureDecisions = { mount, ranked, receipts, settings, setWeight, review };
})();
