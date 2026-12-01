(() => {
  'use strict';
  const data = window.CreatureEdition;
  if (!data || !data.records.length) return;
  const records=[];
  const byId=new Map();
  function refreshRecords() {
    const additions=[...window.CreatureDecisions.receipts(), ...window.CreatureVoice.receipts(), window.CreatureTomorrow.record()].filter(Boolean);
    records.splice(0,records.length,...additions,...data.records);
    byId.clear();
    for(const record of records) byId.set(record.id,record);
  }
  refreshRecords();
  for(const type of ['creature:future','creature:decisions','creature:voice']) {
    document.addEventListener(type,()=>{
      refreshRecords();
      showSignal();
      if (type === 'creature:decisions' && current === 'pulse') heartbeat();
      if (type === 'creature:decisions' && current === 'today') render();
    });
  }
  const groups = [
    ['Today', 'today', 'voice', 'pulse', 'judgment'],
    ['Den', 'den', 'keeper', 'tomorrow'],
    ['Brain', 'brain', 'graph-of-me', 'portrait', 'connections', 'memory', 'wall'],
    ['Self', 'dreamer', 'interoception', 'model', 'lora'],
    ['Journal', 'journal', 'dreams', 'lessons'],
    ['Judgment', 'judgment', 'guardian', 'spine'],
    ['Inbox', 'email', 'apps', 'herald', 'ledger'],
  ];
  const names = {
    today:'Today',voice:'Conversations',portrait:'Sam’s profile',guardian:'Guardian case',reference:'Reference history',den: 'Den',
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
  const todayViews = [
    ['today', names.today],
    ['portrait', 'Personal memory'],
    ['dreams', 'Sleep'],
    ['lora', 'Local fine-tuning'],
  ];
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
  const referenceLinks = (refs) =>
    '<div class="record-links">' + refs.map((ref) =>
      '<a href="#reference/' + encodeURIComponent(ref) + '">' + esc(ref) + '</a>'
    ).join('') + '</div>';
  const sources = (list) =>
    '<div class="entry-list">' +
    list
      .map(
        (r) =>
          '<a class="entry-row" href="#record/' +
          encodeURIComponent(r.id) +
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
  const key = 'creature-edition.sam.1';
  let sim = { tick: 0, pause: false, later: {} };
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (
      saved &&
      Number.isSafeInteger(saved.tick) &&
      saved.tick >= 0 &&
      saved.tick < 1e8 &&
      typeof saved.later === 'object' &&
      saved.later
    ) {
      sim = {
        tick: saved.tick,
        pause: saved.pause === true,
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
    window.CreatureDecisions.ranked()
      .filter((q) => !(sim.later[q.id] > sim.tick))
      .slice(0, 1 + Math.floor(sim.tick / 3));
  const stamp = () =>
    new Date(Date.UTC(2026, 9, 8, 9, 12, sim.tick * 5)).toISOString().slice(11, 19);
  let current = '',
    currentRecord = '',
    cleanup,
    selectedSignal;
  const page = $('edition-page'),
    content = $('room-content');
  const editionNav = (items, currentId) =>
    items
      .map(
        ([id, label]) =>
          '<a href="#' +
          id +
          '"' +
          (id === currentId ? ' aria-current="page"' : '') +
          '>' +
          esc(label) +
          '</a>',
      )
      .join('');
  function pulseActions(q) {
    return (
      '<div class="desk-actions"><button data-answer="handled" data-q="' +
      q.id +
      '">Mark handled</button><button data-answer="later" data-q="' +
      q.id +
      '">Ask next beat</button><button data-answer="dismiss" data-q="' +
      q.id +
      '">Dismiss</button> ' + roomLink('judgment', 'Open judgment desk') + '</div>'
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
      current === 'den' || current === 'today'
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
    $('beat-count').textContent = stamp() + ' · ' + pending().length + ' waiting';
    const denPaper = document.querySelector('.den-paper');
    if (denPaper.dataset.question !== (q?.id || 'clear')) {
      denPaper.querySelector('.edition-kicker').textContent = q ? q.area + ' · judgment desk' : 'Judgment desk';
      denPaper.querySelector('h2').textContent = q?.title || 'A clear desk';
      denPaper.querySelector('p').textContent = q?.reason || 'There’s nothing waiting on this beat.';
      const action = denPaper.querySelector('.room-action');
      action.href = '#judgment';
      action.textContent = 'Open judgment desk ↗';
      denPaper.dataset.question = q?.id || 'clear';
    }
    const denSignals =
      '<div><small>Question</small><a href="#pulse">' +
      esc(q ? q.title : 'Read the heartbeat log') +
      ' ↗</a></div><div><small>Inbox</small><a href="#email">Open correspondence ↗</a></div><div><small>Sample sources</small><a href="#apps">Connected apps ↗</a></div>';
    if ($('den-signals').dataset.markup !== denSignals) {
      $('den-signals').innerHTML = denSignals;
      $('den-signals').dataset.markup = denSignals;
    }
    document.body.classList.toggle('heart-paused', sim.pause);
  }
  function heartbeat() {
    const appSuggestions = window.CreatureApps.suggestions();
    const receipts = window.CreatureDecisions.receipts();
    content.innerHTML =
      '<div class="desk-intro"><div class="edition-kicker">Replay clock · five seconds per beat</div><p>The first question comes from your judgment desk. There’s room for another every three beats.</p><div class="pulse-display"><span class="beat-dot"></span><strong>' +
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
              '<article class="ask"><small>' + (q.status === 'low' ? 'Low priority' : 'Open question') + '</small><h3>' +
              esc(q.title) +
              '</h3><p>' +
              esc(q.reason) +
              '</p>' +
              recordLinks(q.links) +
              pulseActions(q) +
              '</article>',
          )
          .join('') || '<p>No question needs an answer on this beat.</p>',
      ) +
      sub(
        'Decisions',
        (receipts.length ? sources(receipts) : '') +
        window.CreatureDecisions.ranked().filter(q => sim.later[q.id] > sim.tick).map(q =>
          '<div class="decision-line"><strong>' + esc(q.title) + '</strong><span>Snoozed for one beat</span></div>'
        ).join('') || '<p>Your decisions will appear here for this tab.</p>',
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
      '<div class="archive-search"><label for="record-search">Find a record</label><input id="record-search" type="search" placeholder="Title, passage, source or reference"><label for="record-area">Area</label><select id="record-area"><option value="">All areas</option>' +
      areas.map((area) => '<option>' + esc(area) + '</option>').join('') +
      '</select><span id="match-count"></span></div><div id="search-results"></div>';
    const field = $('record-search'),
      select = $('record-area');
    function filter() {
      const query = field.value.trim().toLowerCase();
      const matches = choices.filter(
        (record) =>
          (!select.value || select.value === (record.area || 'Fieldwork')) &&
          [record.id, record.title, record.body, record.kind, record.area, record.sourceApp,
            record.provenance, record.visibility, record.status, record.account,
            ...(record.references || []), ...record.tags]
            .join(' ')
            .toLowerCase()
            .includes(query),
      );
      $('match-count').textContent = matches.length + ' of ' + choices.length;
      const refs = query ? [...new Set(matches.flatMap(record => record.references || []))]
        .filter(ref => ref.toLowerCase().includes(query)) : [];
      $('search-results').innerHTML = matches.length
        ? (refs.length ? sub('Reference history', referenceLinks(refs)) : '') + sources(matches)
        : '<p class="desk-intro">No matching records.</p>';
    }
    field.addEventListener('input', filter);
    select.addEventListener('change', filter);
    filter();
  }
  function readReference(id) {
    const query = id.trim().toLowerCase();
    const matches = records.filter(record => record.references?.some(ref => ref.toLowerCase() === query))
      .sort((a, b) => a.date.localeCompare(b.date));
    if (!matches.length) {
      content.innerHTML = '<p>No record in this edition carries that reference.</p>' + links('journal');
      return;
    }
    $('room-title').textContent = matches[0].references.find(ref => ref.toLowerCase() === query);
    const currentSources = matches.filter(record => record.status === 'current' &&
      !records.some(other => other.supersedes === record.id));
    content.innerHTML =
      (currentSources.length ? sub('Current document', sources(currentSources)) : '') +
      sub('Reference history', matches.map(record => {
        const changed = records.filter(other => other.supersedes === record.id);
        return '<article class="ask"><small>' + esc([day(record.date), record.sourceApp, record.status]
          .filter(Boolean).join(' · ')) + '</small><h3>' + recordLink(record.id) +
          '</h3><p>' + esc(record.body) + '</p>' +
          (record.supersedes ? '<p>Updates ' + recordLink(record.supersedes) + '</p>' : '') +
          changed.map(next => '<p>Updated by ' + recordLink(next.id) + '</p>').join('') +
          '</article>';
      }).join('')) + links('journal');
  }
  function readRecord(r) {
    if (!r) {
      content.innerHTML = '<p>This record is outside this edition.</p>' + links('journal');
      return;
    }
    $('room-title').textContent = r.title;
    const incoming = records.filter((t) => t.links.includes(r.id) && !r.links.includes(t.id));
    const updates = records.filter(t => t.supersedes === r.id);
    const metadata = [r.sourceApp, r.status, r.visibility, r.account].filter(Boolean);
    content.innerHTML =
      '<article class="record-sheet"><div class="sheet-byline">' +
      esc(day(r.date)) +
      ' · ' +
      esc(r.provenance) +
      '</div><blockquote>' +
      esc(r.body) +
      '</blockquote><div class="tag-line">' +
      r.tags.map(esc).join(' &nbsp; / &nbsp; ') +
      '</div>' +
      (metadata.length ? '<p class="byline">' + metadata.map(esc).join(' · ') + '</p>' : '') +
      '</article>' +
      (r.references?.length ? sub('Reference history', referenceLinks(r.references)) : '') +
      (r.supersedes ? sub('Updates an earlier record', recordLinks([r.supersedes])) : '') +
      (updates.length ? sub('Updated by', recordLinks(updates.map(t => t.id))) : '') +
      (r.links.length ? sub('Linked in this record', recordLinks(r.links)) : '') +
      (incoming.length
        ? sub('Where it came up again', recordLinks(incoming.map((t) => t.id)))
        : '') +
      '<div class="record-links"><a href="#connections/r/' + encodeURIComponent(r.id) +
      '">Inspect this memory in the graph</a>' + roomLink('journal') + '</div>';
  }
  function renderCore(room) {
    if (room === 'pulse') return heartbeat();
    if (room === 'record') return readRecord(byId.get(currentRecord));
    if (room === 'reference') return readReference(currentRecord);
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
    let raw = location.hash.slice(1) || 'today';
    const alias = {
      'sound-note': 'record/recorder-note',
      'map-note': 'record/map-note',
      dream: 'record/dream',
      graph: 'brain',
      self: 'dreamer',
      archive: 'journal',
    };
    if (Object.hasOwn(alias, raw)) raw = alias[raw];
    const [target,...segments] = raw.split('/');
    let id = segments[0] || '';
    try { id = decodeURIComponent(id); } catch { id = ''; }
    if (typeof cleanup === 'function') cleanup();
    cleanup = null;
    selectedSignal = null;
    currentRecord = id;
    current = rooms.includes(target) ? target : 'today';
    if (!rooms.includes(target)) {
      try { history.replaceState(null, '', '#today'); } catch {}
    }
    document.body.classList.add('edition-ready');
    document.body.dataset.room = current;
    const parent =
      ['record','reference'].includes(current)
        ? groups.find(g=>g[0]==='Journal')
        : groups.find(g=>g[1]===current) || groups.find((g) => g.slice(1).includes(current)) || groups[0];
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
      const views = current === 'today' ? todayViews : parent.slice(1).map(id => [id, names[id]]);
      $('room-tabs').innerHTML = editionNav(views, current);
      content.replaceChildren();
      if(current==='today') cleanup=window.CreatureToday.mount(content,records);
      else if(current==='voice') cleanup=window.CreatureVoice.mount(content,records,{compact:false});
      else if(current==='portrait') cleanup=window.CreaturePortrait.mount(content,records);
      else if(current==='judgment') cleanup=window.CreatureDecisions.mount(content,records);
      else if(current==='guardian') cleanup=window.CreatureInnerLife.mount(content,'judgment',records);
      else if (current === 'tomorrow') cleanup = window.CreatureTomorrow.mount(content, records);
      else if (current === 'apps') cleanup = window.CreatureApps.mount(content, records);
      else if (['brain','wall','connections','graph-of-me'].includes(current)) cleanup=window.CreatureAtlasView.mount(content,current,segments,records);
      else if (['model', 'lora', 'keeper', 'spine'].includes(current))
        cleanup = window.CreatureInstruments.mount(content, current, records);
      else if (['dreams', 'interoception'].includes(current))
        cleanup = window.CreatureInnerLife.mount(content, current, records);
      else renderCore(current);
      page.scrollTop = 0;
    }
    showSignal();
    document.title = 'CREATURE · ' + (page.hidden ? names[current] : $('room-title').textContent);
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
    if (b.dataset.answer && pending().some(q => q.id === b.dataset.q)) {
      const id = b.dataset.q;
      if (b.dataset.answer === 'later') sim.later[id] = sim.tick + 1;
      else if (b.dataset.answer === 'handled' || b.dataset.answer === 'dismiss')
        window.CreatureDecisions.review(id, b.dataset.answer === 'handled' ? 'handled' : 'dismissed');
      else return;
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
