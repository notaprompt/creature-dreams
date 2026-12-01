(() => {
  'use strict';
  const data = window.CreatureEdition;
  if (!data || !data.records.length) return;
  const records = [...data.records];
  const byId = new Map(records.map((record) => [record.id, record]));
  function updateMorningRecord(record) {
    const id = 'morning-verdict';
    const index = records.findIndex((item) => item.id === id);
    if (index !== -1) records.splice(index, 1);
    byId.delete(id);
    if (record && record.id === id) {
      records.unshift(record);
      byId.set(id, record);
    }
  }
  updateMorningRecord(window.CreatureTomorrow?.record?.());
  document.addEventListener('creature:future', (event) => {
    updateMorningRecord(event.detail?.record);
    showSignal();
  });
  const groups = [
    ['Den', 'den', 'pulse', 'keeper', 'tomorrow'],
    ['Brain', 'brain', 'graph-of-me', 'connections', 'memory', 'wall'],
    ['Self', 'dreamer', 'interoception', 'model', 'lora'],
    ['Journal', 'journal', 'dreams', 'lessons'],
    ['Judgment', 'judgment', 'spine'],
    ['Inbox', 'email', 'apps', 'herald', 'ledger'],
  ];
  const names = {
    den: 'Den',
    tomorrow: 'Next morning',
    pulse: 'Heartbeat',
    keeper: 'Keeper',
    brain: 'Brain',
    connections: 'Inspect memories',
    wall: 'Wall display',
    apps: 'Connected apps',
    'graph-of-me': 'Graph of Me',
    memory: 'Memory',
    dreamer: 'The dreamer',
    interoception: 'Interoception',
    model: 'Model profile',
    lora: 'LoRA bench',
    journal: 'Journal',
    dreams: 'The sleep cycle',
    lessons: 'Learnings',
    judgment: 'Judgment',
    spine: 'Frontier seam',
    email: 'Email',
    herald: 'Herald',
    ledger: 'Ledger',
    record: 'Source record',
  };
  const rooms = Object.keys(names);
  const esc = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch],
    );
  const $ = (id) => document.getElementById(id);
  const day = (iso) =>
    new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    });
  const roomLink = (id, label = names[id]) => '<a href="#' + id + '">' + esc(label) + '</a>';
  const recordLink = (id) =>
    byId.has(id)
      ? '<a href="#record/' + encodeURIComponent(id) + '">' + esc(byId.get(id).title) + '</a>'
      : '';
  const recordLinks = (ids) =>
    '<div class="record-links">' + ids.map(recordLink).join('') + '</div>';
  const sources = (list) =>
    '<div class="entry-list">' +
    list
      .map(
        (r) =>
          '<a class="entry-row" href="#record/' +
          r.id +
          '"><span class="entry-date">' +
          day(r.date) +
          '</span><span><small>' +
          esc(r.provenance) +
          '</small><strong>' +
          esc(r.title) +
          '</strong></span><span class="entry-arrow" aria-hidden="true">↗</span></a>',
      )
      .join('') +
    '</div>';
  const sub = (title, body) =>
    '<section class="desk-section"><h2>' + esc(title) + '</h2>' + body + '</section>';
  const links = (...ids) =>
    '<div class="record-links">' + ids.map((id) => roomLink(id)).join('') + '</div>';
  const questions = [
    {
      id: 'pilot',
      title: 'Who can cover Bell Yard on Friday?',
      why: 'Inez asked for an install window. The 3:18 train is already booked.',
      from: ['pilot-window', 'friday-train'],
      next: 'handoff-decision',
    },
    {
      id: 'deposit',
      title: 'Which deposit was for the house?',
      why: 'A studio payment and the heat-pump deposit landed in the same week. They belong in different books.',
      from: ['studio-payment', 'pump-deposit'],
      next: 'deposit-correction',
    },
    {
      id: 'recorder',
      title: 'Where is the studio microphone?',
      why: 'It went out for the shore survey. The loan and return notes are both here.',
      from: ['mic-loan', 'mic-return'],
      next: 'recorder-note',
    },
  ];
  const key = 'creature-edition.sam.1';
  let sim = { tick: 0, available: 1, pause: false, answers: {}, later: {} };
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (
      saved &&
      Number.isSafeInteger(saved.tick) &&
      saved.tick >= 0 &&
      saved.tick < 1e8 &&
      typeof saved.answers === 'object' &&
      saved.answers &&
      typeof saved.later === 'object' &&
      saved.later
    ) {
      sim = {
        tick: saved.tick,
        available: Math.min(questions.length, 1 + Math.floor(saved.tick / 3)),
        pause: saved.pause === true,
        answers: saved.answers,
        later: saved.later,
      };
    }
  } catch {}
  const persist = () => {
    try {
      sessionStorage.setItem(key, JSON.stringify(sim));
    } catch {}
  };
  const pending = () =>
    questions
      .slice(0, sim.available)
      .filter((q) => !sim.answers[q.id] && !(sim.later[q.id] > sim.tick));
  const stamp = () =>
    new Date(Date.UTC(2026, 9, 8, 7, 12, sim.tick * 5)).toISOString().slice(11, 19);
  let current = '',
    currentRecord = '',
    cleanup,
    selectedSignal;
  const page = $('edition-page'),
    content = $('room-content');
  const editionNav = (items, currentId) =>
    items
      .map(
        (id) =>
          '<a href="#' +
          id +
          '"' +
          (id === currentId ? ' aria-current="page"' : '') +
          '>' +
          esc(names[id]) +
          '</a>',
      )
      .join('');
  function pulseActions(q) {
    return (
      '<div class="desk-actions"><button data-answer="keep" data-q="' +
      q.id +
      '">Keep for review</button><button data-answer="later" data-q="' +
      q.id +
      '">Ask next beat</button><button data-answer="dismiss" data-q="' +
      q.id +
      '">Dismiss</button></div>'
    );
  }
  function showSignal() {
    const q = pending()[0],
      signal = $('edition-signal');
    const context = selectedSignal
      ? '<div class="signal-item"><small>' +
        esc(selectedSignal.label || 'Inspection') +
        '</small><h3>' +
        esc(selectedSignal.title) +
        '</h3><p>' +
        esc(selectedSignal.body) +
        '</p>' +
        recordLink(selectedSignal.recordId) +
        '</div>'
      : '';
    const roomSignal =
      current === 'den'
        ? '<div class="signal-item"><small>Last dream</small><h3>' +
          recordLink('install-dream') +
          '</h3><p>The pilot request and the train showed up together overnight.</p>' +
          links('dreams') +
          '</div>'
        : '<div class="signal-item"><small>Waiting for you</small><h3>' +
          (q ? esc(q.title) : 'Nothing waiting.') +
          '</h3>' +
          roomLink('pulse', 'Open heartbeat ↗') +
          '</div>';
    const signalMarkup =
      context +
      roomSignal +
      '<div class="signal-item"><small>On the desk</small>' +
      links('apps', 'interoception', 'lora') +
      '</div>';
    if (signal.dataset.markup !== signalMarkup) {
      signal.innerHTML = signalMarkup;
      signal.dataset.markup = signalMarkup;
    }
    $('beat-count').textContent = stamp() + ' · ' + pending().length + ' open';
    const denSignals =
      '<div><small>Question</small><a href="#pulse">' +
      esc(q ? q.title : 'Read the heartbeat log') +
      ' ↗</a></div><div><small>Inbox</small><a href="#record/pilot-window">Inez at Bell Yard ↗</a></div><div><small>Sample sources</small><a href="#apps">Connected apps ↗</a></div>';
    if ($('den-signals').dataset.markup !== denSignals) {
      $('den-signals').innerHTML = denSignals;
      $('den-signals').dataset.markup = denSignals;
    }
    document.body.classList.toggle('heart-paused', sim.pause);
  }
  function heartbeat() {
    const appSuggestions = window.CreatureApps.suggestions();
    content.innerHTML =
      '<div class="desk-intro"><div class="edition-kicker">Replay clock · five seconds per beat</div><p>Three questions arrive over the first six beats.</p><div class="pulse-display"><span class="beat-dot"></span><strong>' +
      stamp() +
      '</strong><span>Beat ' +
      sim.tick +
      '</span></div><div class="desk-actions"><button data-beat="step">Advance one beat</button><button data-beat="toggle">' +
      (sim.pause ? 'Resume' : 'Pause') +
      ' clock</button></div></div>' +
      sub(
        'Questions',
        pending()
          .map(
            (q) =>
              '<article class="ask"><small>Proposed by the familiar</small><h3>' +
              esc(q.title) +
              '</h3><p>' +
              esc(q.why) +
              '</p>' +
              recordLinks(q.from) +
              pulseActions(q) +
              '</article>',
          )
          .join('') || '<p>No question needs an answer on this beat.</p>',
      ) +
      sub(
        'Decisions',
        questions
          .filter((q) => sim.answers[q.id] || sim.later[q.id] > sim.tick)
          .map(
            (q) =>
              '<div class="decision-line"><strong>' +
              esc(q.title) +
              '</strong><span>' +
              esc(sim.answers[q.id] || 'Snoozed for one beat') +
              '</span>' +
              (sim.answers[q.id] === 'Kept for review' ? recordLinks([q.next]) : '') +
              '</div>',
          )
          .join('') || '<p>Your decisions will appear here for this tab.</p>',
      ) +
      sub(
        'From your apps',
        appSuggestions
          .map(
            (item) =>
              '<div class="decision-line"><span>' +
              esc(item.source) +
              '</span><strong>' +
              esc(item.title) +
              '</strong>' +
              recordLink(item.nextId) +
              '</div>',
          )
          .join('') || '<p>All sample feeds are paused.</p>',
      ) +
      links('apps', 'keeper');
  }
  function beat() {
    const before = pending()
      .map((q) => q.id)
      .join(',');
    sim.tick += 1;
    sim.available = Math.min(questions.length, 1 + Math.floor(sim.tick / 3));
    persist();
    const focus = document.activeElement;
    const previous = focus?.dataset.beat;
    showSignal();
    if (current === 'pulse') {
      if (
        before ===
        pending()
          .map((q) => q.id)
          .join(',')
      ) {
        content.querySelector('.pulse-display strong').textContent = stamp();
        content.querySelector('.pulse-display span:last-child').textContent = 'Beat ' + sim.tick;
        return;
      }
      const activeId = focus?.dataset.q,
        activeAction = focus?.dataset.answer;
      heartbeat();
      if (activeId && activeAction)
        content
          .querySelector('[data-q="' + activeId + '"][data-answer="' + activeAction + '"]')
          ?.focus({ preventScroll: true });
      if (previous)
        content.querySelector('[data-beat="' + previous + '"]')?.focus({ preventScroll: true });
    }
  }
  function archive(filterKind, intro) {
    const choices = filterKind
      ? records.filter((record) => filterKind.includes(record.kind))
      : records;
    const areas = [...new Set(choices.map((record) => record.area || 'Fieldwork'))].sort();
    content.innerHTML =
      (intro ? '<p class="desk-intro">' + esc(intro) + '</p>' : '') +
      '<div class="archive-search"><label for="record-search">Find a record</label><input id="record-search" type="search" placeholder="Title, passage or tag"><label for="record-area">Area</label><select id="record-area"><option value="">All areas</option>' +
      areas.map((area) => '<option>' + esc(area) + '</option>').join('') +
      '</select><span id="match-count"></span></div><div id="search-results"></div>';
    const field = $('record-search'),
      select = $('record-area');
    function filter() {
      const query = field.value.trim().toLowerCase();
      const matches = choices.filter(
        (record) =>
          (!select.value || select.value === (record.area || 'Fieldwork')) &&
          [record.title, record.body, record.kind, record.area, ...record.tags]
            .join(' ')
            .toLowerCase()
            .includes(query),
      );
      $('match-count').textContent = matches.length + ' of ' + choices.length;
      $('search-results').innerHTML = matches.length
        ? sources(matches)
        : '<p class="desk-intro">No matching records.</p>';
    }
    field.addEventListener('input', filter);
    select.addEventListener('change', filter);
    filter();
  }
  function readRecord(r) {
    if (!r) {
      content.innerHTML = '<p>This record is outside this edition.</p>' + links('journal');
      return;
    }
    $('room-title').textContent = r.title;
    const incoming = records.filter((t) => t.links.includes(r.id) && !r.links.includes(t.id));
    content.innerHTML =
      '<article class="record-sheet"><div class="sheet-byline">' +
      esc(day(r.date)) +
      ' · ' +
      esc(r.provenance) +
      '</div><blockquote>' +
      esc(r.body) +
      '</blockquote><div class="tag-line">' +
      r.tags.map(esc).join(' &nbsp; / &nbsp; ') +
      '</div></article>' +
      (r.links.length ? sub('Linked in this record', recordLinks(r.links)) : '') +
      (incoming.length
        ? sub('Where it came up again', recordLinks(incoming.map((t) => t.id)))
        : '') +
      links('brain', 'journal');
  }
  function renderCore(room) {
    if (room === 'pulse') return heartbeat();
    if (room === 'record') return readRecord(byId.get(currentRecord));
    if (room === 'journal') return archive(null);
    if (room === 'memory')
      return archive(
        ['note', 'principle', 'trait', 'lesson', 'receipt'],
        'Open a memory to see who wrote it and what else points to it.',
      );
    if (room === 'lessons')
      return archive(
        ['lesson', 'principle'],
        'Decisions Sam kept, with the records that prompted them.',
      );
    if (room === 'dreamer') {
      content.innerHTML =
        '<article class="record-sheet"><div class="sheet-byline">Thursday, 8 October · scripted self-reflection</div><blockquote>I put the pilot and the train together. I almost read the two earlier trips as permission to book another. Sam had already corrected that.</blockquote></article>' +
        sub(
          'What I’m carrying forward',
          recordLinks(['install-dream', 'friday-correction', 'handoff-decision']),
        ) +
        sub('An earlier reflection', recordLinks(['reflection'])) +
        links('dreams', 'interoception', 'model');
    }
    if (room === 'email') {
      const mail = records.filter((r) => r.kind === 'email');
      content.innerHTML =
        sub(
          'Held draft',
          '<blockquote>Inez, could we do the install on Monday the 12th? Dev can try the warm restart on the bench Thursday. I’ll confirm the date with you before it goes on the front desk calendar.</blockquote><p class="byline">To Bell Yard · draft</p>' +
            recordLinks(['pilot-window', 'firmware-hold', 'handoff-decision']),
        ) +
        sub('Inbox', sources(mail)) +
        links('apps', 'spine');
    }
    if (room === 'herald') {
      const reading = byId.get('reset-reading');
      content.innerHTML =
        '<article class="dispatch"><div class="edition-kicker">Herald · 8 October / sample reading</div><h2>' +
        esc(reading.title) +
        '</h2><p>' +
        esc(reading.body) +
        '</p>' +
        recordLinks([reading.id, ...reading.links]) +
        '</article>' +
        sub('From the weekend', recordLinks(['key-trial', 'second-key'])) +
        links('judgment', 'graph-of-me');
    }
    if (room === 'ledger') {
      const rec = records.filter((r) => r.kind === 'receipt');
      const budgets = rec.reduce((out, r) => {
        (out[r.account || 'Fieldwork'] ||= []).push(r);
        return out;
      }, {});
      const money = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      });
      content.innerHTML =
        Object.entries(budgets)
          .map(([account, entries]) => {
            const received = entries
              .filter((r) => r.direction === 'income')
              .reduce((n, r) => n + r.amount, 0);
            const spent = entries
              .filter((r) => r.direction === 'expense')
              .reduce((n, r) => n + r.amount, 0);
            return sub(
              account,
              '<p class="byline">' +
                money.format(received) +
                ' received · ' +
                money.format(spent) +
                ' paid</p>' +
                sources(entries),
            );
          })
          .join('') + links('email', 'apps');
    }
  }
  function render() {
    let raw = location.hash.slice(1) || 'den';
    const alias = {
      'sound-note': 'record/recorder-note',
      'map-note': 'record/map-note',
      dream: 'record/dream',
      graph: 'brain',
      self: 'dreamer',
      archive: 'journal',
    };
    raw = alias[raw] || raw;
    const [target, id] = raw.split('/');
    if (typeof cleanup === 'function') cleanup();
    cleanup = null;
    selectedSignal = null;
    currentRecord = id || '';
    current = rooms.includes(target) ? target : 'den';
    document.body.classList.add('edition-ready');
    document.body.dataset.room = current;
    const r = byId.get(currentRecord);
    const parent =
      current === 'record'
        ? groups[3]
        : groups.find((g) => g.slice(1).includes(current)) || groups[0];
    document.querySelectorAll('.sidebar .door').forEach((a) => {
      if (a.hash === '#' + parent[1]) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    page.hidden = current === 'den';
    if (!page.hidden) {
      $('room-context').textContent =
        parent[0] +
        ' / ' +
        (current === 'lora'
          ? 'Experiment record'
          : current === 'tomorrow'
            ? 'Spring 2027 · speculative replay'
            : 'Sam’s week');
      $('room-title').textContent = names[current];
      $('room-tabs').innerHTML = editionNav(parent.slice(1), current);
      content.replaceChildren();
      if (current === 'tomorrow') cleanup = window.CreatureTomorrow.mount(content, records);
      else if (current === 'apps') cleanup = window.CreatureApps.mount(content, records);
      else if (current === 'wall' || current === 'brain')
        cleanup = window.CreatureWall.mount(content, records, { embedded: current === 'brain' });
      else if (current === 'connections' || current === 'graph-of-me')
        cleanup = window.CreatureGraphs.mount(
          content,
          current === 'connections' ? 'brain' : current,
          records,
        );
      else if (['model', 'lora', 'keeper', 'spine'].includes(current))
        cleanup = window.CreatureInstruments.mount(content, current, records);
      else if (['dreams', 'interoception', 'judgment'].includes(current))
        cleanup = window.CreatureInnerLife.mount(content, current, records);
      else renderCore(current);
      page.scrollTop = 0;
    }
    showSignal();
    document.title = 'CREATURE · ' + (current === 'record' && r ? r.title : names[current]);
  }
  document.addEventListener('creature:inspect', (e) => {
    selectedSignal = e.detail;
    showSignal();
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.beat === 'step') {
      beat();
      return;
    }
    if (b.dataset.beat === 'toggle') {
      sim.pause = !sim.pause;
      persist();
      heartbeat();
      showSignal();
      content.querySelector('[data-beat="toggle"]').focus();
      return;
    }
    if (b.dataset.answer && questions.some((q) => q.id === b.dataset.q)) {
      const id = b.dataset.q;
      if (b.dataset.answer === 'later') sim.later[id] = sim.tick + 1;
      else sim.answers[id] = b.dataset.answer === 'keep' ? 'Kept for review' : 'Dismissed';
      persist();
      heartbeat();
      showSignal();
      content.querySelector('button')?.focus({ preventScroll: true });
    }
  });
  window.addEventListener('hashchange', render);
  setInterval(() => {
    if (!document.hidden && !sim.pause) beat();
  }, 5000);
  render();
})();
