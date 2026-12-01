/* Source mappings for the Alderfold specimen. No account access. */
(() => {
  'use strict';

  const sources = [
    {
      id: 'gmail',
      name: 'Gmail',
      from: 'Studio inbox · Inez at Bell Yard',
      item: 'Friday install request',
      recordId: 'pilot-window',
      nextId: 'handoff-decision',
      title: 'Read Sam’s decision before replying to Inez',
    },
    {
      id: 'notes',
      name: 'Notes',
      from: 'House notebook · service visit',
      item: 'The upstairs unit on its second cycle',
      recordId: 'pump-visit',
      nextId: 'pump-quote',
      title: 'Compare the service note with the written quote',
    },
    {
      id: 'files',
      name: 'Files',
      from: 'Alderfold files · vendor invoices',
      item: 'Enclosure order from Plover Metal',
      recordId: 'studio-invoice',
      nextId: 'studio-payment',
      title: 'Match the fabrication invoice to the studio payment',
    },
    {
      id: 'calendar',
      name: 'Calendar',
      from: 'Household calendar · sample invitation',
      item: 'Friday supper with Jo’s parents',
      recordId: 'family-supper',
      nextId: 'friday-train',
      title: 'Check the train against the family invitation',
      note: 'Sam and Jo share this invitation in their household calendar.',
    },
  ];
  const key = 'creature.alderfold.sample-sources.1';
  let paused = new Set();
  try {
    const stored = JSON.parse(sessionStorage.getItem(key));
    if (Array.isArray(stored))
      paused = new Set(stored.filter((id) => sources.some((s) => s.id === id)));
  } catch {
    /* Local files can have session storage disabled. */
  }

  function suggestions() {
    return sources
      .filter((s) => !paused.has(s.id))
      .map((s) => ({
        id: s.id,
        source: s.name,
        title: s.title,
        recordId: s.recordId,
        nextId: s.nextId,
      }));
  }

  const escape = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );

  function mount(root, records) {
    const byId = new Map(records.map((r) => [r.id, r]));
    const view = document.createElement('section');
    view.className = 'app-sources';
    view.setAttribute('aria-label', 'Sample connected apps');
    const summary = () => `${sources.length - paused.size} of ${sources.length} sources suggesting`;
    const row = (s, i) => {
      const record = byId.get(s.recordId);
      const next = byId.get(s.nextId);
      return `<details class="app-source"${i === 0 ? ' open' : ''}>
        <summary><span class="as-name">${s.name}</span><span class="as-item">${s.item}</span><span class="as-status" data-status="${s.id}">${paused.has(s.id) ? 'Paused' : 'Included'}</span></summary>
        <div class="as-detail"><p class="as-from">${s.from}</p>${s.note ? `<p class="as-note">${s.note}</p>` : ''}
        <blockquote>${escape(record?.body || s.item)}</blockquote>
        <p class="as-action">${s.title}.</p><div class="as-links">${record ? `<a href="#record/${s.recordId}">Open source record</a>` : ''}${next ? `<a href="#record/${s.nextId}">${escape(next.title)}</a>` : ''}</div>
        <label class="as-setting"><input type="checkbox" data-source="${s.id}"${paused.has(s.id) ? '' : ' checked'}>Suggest from ${s.name} in Heartbeat</label></div></details>`;
    };
    view.innerHTML = `<p class="as-intro">Four placeholder connections from Sam’s studio and home. The sample items are already on disk. No account is connected.</p>
      <p class="as-head"><span aria-live="polite" data-total>${summary()}</span><a href="#pulse">Heartbeat ↗</a></p>
      ${sources.map(row).join('')}`;
    root.replaceChildren(view);
    function change(e) {
      const input = e.target;
      const id = input.dataset.source;
      if (!id || !sources.some((s) => s.id === id)) return;
      if (input.checked) paused.delete(id);
      else paused.add(id);
      try {
        sessionStorage.setItem(key, JSON.stringify([...paused]));
      } catch {}
      view.querySelector(`[data-status="${id}"]`).textContent = input.checked
        ? 'Included'
        : 'Paused';
      view.querySelector('[data-total]').textContent = summary();
      root.dispatchEvent(
        new CustomEvent('creature:apps', {
          bubbles: true,
          detail: { source: id, enabled: input.checked },
        }),
      );
    }
    view.addEventListener('change', change);
    return () => view.removeEventListener('change', change);
  }
  window.CreatureApps = { mount, suggestions, count: () => sources.length - paused.size };
})();
