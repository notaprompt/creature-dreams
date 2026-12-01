/* A fictional return to Sam’s studio six months later. State stays in this tab. */
(() => {
  'use strict';
  const key = 'creature.studio-morning.1';
  const decisions = {
    reply: {
      label: 'Draft a reply',
      prompt: 'What can we offer Inez?',
      next: 'Read the draft',
      options: [
        {
          id: 'firmware-hold',
          label: 'Run the restart check remotely',
          lead: 'Remote first',
          draft:
            'I can join remotely Friday morning. Could you have someone by the screen with access to its power switch? I’d like to check the restart together before we book the install. I’m unavailable after 14:30.',
          rank: 'Review the remote restart plan for Inez',
          reason:
            'You chose a remote session. The warm-restart note is beside the draft so you can check whether the old fault still applies.',
          lesson: 'For this install, offer the remote restart check before promising a site visit.',
          tags: ['pilot', 'remote check'],
        },
        {
          id: 'handoff-decision',
          label: 'Ask about a Monday visit',
          lead: 'An onsite option',
          draft:
            'Could Monday work for the install? I’ll check who can cover the site and come back with a name before you book anyone in.',
          rank: 'Confirm onsite cover before offering Monday',
          reason:
            'The old handoff left the installer open. Friday’s brief carries that question ahead of the draft to Inez.',
          lesson: 'For this request, confirm who can install before giving Bell Yard a name.',
          tags: ['pilot', 'handoff'],
        },
      ],
    },
    correct: {
      label: 'Correct the assumption',
      prompt: 'What did the desk get wrong?',
      next: 'Read the correction',
      options: [
        {
          id: 'friday-correction',
          label: 'Those trips were launch cover',
          lead: 'Friday travel',
          rank: 'Ask Sam before offering Friday travel',
          reason:
            'Sam’s correction explains the two trips. The pilot’s proposed visit still needs a decision.',
          lesson:
            'Keep the two Friday trips as launch cover. Leave future Friday travel unconfirmed.',
          tags: ['human review', 'travel'],
        },
        {
          id: 'pilot-dry-run',
          label: 'A bench test never booked an installer',
          lead: 'Dev’s part',
          rank: 'Ask Dev what the studio can cover',
          reason:
            'You kept Dev’s offer attached to the bench test. Inez still needs an answer about the site.',
          lesson:
            'A proposed bench test establishes neither a named installer nor an onsite commitment.',
          tags: ['human review', 'handoff'],
        },
      ],
    },
    mute: {
      label: 'Quiet this thread',
      prompt: 'What can wait?',
      next: 'Review the mute',
      options: [
        {
          id: 'pilot-window',
          label: 'Mute this install thread through Friday',
          lead: 'Just this thread',
          rank: 'Check the studio handoff with Dev',
          reason: 'The Bell Yard thread is quiet for Friday. Other studio work stays on the desk.',
          lesson:
            'Keep this Friday install thread out of the brief for one day. Leave other pilots alone.',
          tags: ['pilot', 'one thread'],
        },
        {
          id: 'quiet-pilot',
          label: 'Mute reminders, keep hardware alerts',
          lead: 'Keep the fault visible',
          rank: 'Check whether the screen restarted cleanly',
          reason:
            'You muted scheduling reminders and kept the hardware exception. A new fault still belongs in Friday’s brief.',
          lesson:
            'For this pilot, mute scheduling reminders through Friday and keep reports of a failed restart.',
          tags: ['pilot', 'hardware exception'],
        },
      ],
    },
  };
  const empty = () => ({ stage: 0, choice: null, option: null, previous: null });
  let state = empty();
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (
      saved &&
      Number.isInteger(saved.stage) &&
      saved.stage >= 0 &&
      saved.stage <= 4 &&
      (saved.stage === 0 || Object.hasOwn(decisions, saved.choice)) &&
      (saved.option === null
        ? saved.stage < 2
        : Number.isInteger(saved.option) && saved.option >= 0 && saved.option < 2)
    ) {
      state = {
        stage: saved.stage,
        choice: saved.choice,
        option: saved.option,
        previous: typeof saved.previous === 'string' ? saved.previous : null,
      };
    }
  } catch {
    /* Session storage can be unavailable for local files. */
  }
  const save = () => {
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch {}
  };
  const escape = (value) =>
    String(value ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const selected = () => decisions[state.choice]?.options[state.option];

  function record() {
    const option = selected();
    if (state.stage !== 4 || !option) return null;
    return {
      id: 'morning-verdict',
      title: option.rank,
      body: option.lesson,
      kind: 'lesson',
      tags: option.tags.slice(),
      links: [option.id, 'family-boundary'],
      date: '2027-04-09',
      provenance: 'Your choice in the 2027 sketch',
    };
  }

  function mount(root, records) {
    const archive = new Map(records.map((r) => [r.id, r]));
    const privateContext = ['family-supper', 'friday-train'].filter((id) => archive.has(id));
    const privateLabel = () =>
      privateContext.length === 2
        ? 'Personal calendar and booking details stay on this device.'
        : privateContext.length === 1
          ? 'One personal record stays on this device.'
          : 'No personal record attached.';
    const view = document.createElement('article');
    view.className = 'tm';
    root.replaceChildren(view);
    const button = (action, label, primary = false) =>
      `<button type="button" class="tm-button${primary ? ' tm-primary' : ''}" data-tm="${action}">${label}</button>`;
    const evidence = (id, label) =>
      `<button type="button" class="tm-source" data-evidence="${id}">${escape(label || archive.get(id)?.title || id)} <span aria-hidden="true">↗</span></button>`;
    function notify() {
      root.dispatchEvent(
        new CustomEvent('creature:future', {
          bubbles: true,
          detail: { choice: state.choice, record: record() },
        }),
      );
    }
    function mast(day, name, plate) {
      return `<header class="tm-mast"><div><p class="tm-kicker">Next morning <span>·</span> 2027 sketch</p><p class="tm-date">${day}</p><h2 tabindex="-1">${name}</h2></div><img src="plates/${plate}.png" alt="" class="tm-plate"></header>`;
    }
    function render(moveFocus = false) {
      const group = decisions[state.choice];
      const opt = selected();
      let html = '';
      if (state.stage === 0) {
        html =
          mast('Thursday, 8 April', 'Can you get to Bell Yard?', 'den-books') +
          `<div class="tm-letter"><header><span>Incoming · 07:42</span><strong>Inez at Bell Yard</strong></header><p>The second lobby screen is here. Could somebody from Alderfold come by at nine tomorrow to install it? If the trip is tight, we can have someone by the screen for a remote check.</p><p class="tm-sign">Inez</p></div>
          <p class="tm-aside">The desk suggested sending Sam because of two Friday trips last autumn. Sam has marked Friday dinner private again. The line Sam cleared for this week’s client replies is “unavailable after 14:30.”</p>
          <div class="tm-buttons">${Object.entries(decisions)
            .map(([k, v]) => button(k, v.label, k === 'reply'))
            .join(
              '',
            )}</div>${state.previous ? `<p class="tm-foot">Last time, Friday opened with “${escape(state.previous)}”.</p>` : ''}`;
      } else if (state.stage === 1) {
        html =
          mast('Thursday, 8 April', group.prompt, 'den-books') +
          `<fieldset class="tm-options"><legend>From the studio archive</legend>${group.options
            .map((o, i) => {
              const item = archive.get(o.id);
              return `<div class="tm-option"><label><input type="radio" name="morning-evidence" value="${i}"${state.option === i ? ' checked' : ''}><span>${escape(o.label)}</span></label><p>${escape(item?.body || o.lead)}</p>${evidence(o.id, item?.title)}</div>`;
            })
            .join(
              '',
            )}</fieldset><div class="tm-buttons"><button type="button" class="tm-button tm-primary" data-tm="review"${opt ? '' : ' disabled'}>${group.next}</button>${button('back', 'Back')}</div>`;
      } else if (state.stage === 2) {
        html =
          mast(
            'Thursday, 8 April',
            state.choice === 'reply'
              ? 'What Inez would see'
              : state.choice === 'correct'
                ? 'A correction for this desk'
                : 'How quiet Friday should be',
            'den-books',
          ) +
          (state.choice === 'reply'
            ? `<div class="tm-letter"><header><span>Proposed reply · local outbox</span><strong>To Inez at Bell Yard</strong></header><p class="tm-payload">${escape(opt.draft)}</p><p class="tm-sign">Sam</p></div>`
            : `<div class="tm-letter"><header><span>${state.choice === 'correct' ? 'Sam’s correction' : 'Desk rule'} · local</span><strong>${escape(opt.lead)}</strong></header><p>${escape(opt.lesson)}</p></div>`) +
          `<div class="tm-packet"><p><span>Local context</span>${evidence(opt.id)}</p><p><span>Withheld</span>${privateLabel()}</p></div><div class="tm-buttons">${button('stage', state.choice === 'mute' ? 'Keep this mute' : state.choice === 'correct' ? 'Keep this correction' : 'Stage this reply', true)}${button('back', 'Change the selection')}</div>`;
      } else if (state.stage === 3) {
        const title =
          state.choice === 'mute'
            ? 'Mute recorded'
            : state.choice === 'correct'
              ? 'Correction recorded'
              : 'Draft staged · unsent';
        const carried =
          state.choice === 'mute'
            ? 'The pilot email stays in the archive. This rule sets what the brief brings back on Friday.'
            : state.choice === 'correct'
              ? 'The source notes keep their dates. Your correction stays beside them for the morning brief.'
              : 'Your reply is staged in the local outbox. Friday’s brief will bring back the draft and the note you chose.';
        html =
          mast('Thursday night, 8 April', 'After the studio closes', 'hour-mark') +
          `<div class="tm-night"><p class="tm-kicker">${title}</p><h3>${escape(opt.lead)}</h3><p>${carried}</p></div>
          <div class="tm-buttons">${button('night', 'Let the night pass', true)}${button('back', 'Review the decision')}</div>`;
      } else {
        const second =
          state.choice === 'reply'
            ? 'Check who can cover the studio this afternoon'
            : state.choice === 'correct'
              ? 'Review the unanswered install request'
              : 'Prepare the afternoon handoff';
        html =
          mast('Friday, 9 April', 'What came back', 'den-candle') +
          `<div class="tm-ranking"><p class="tm-kicker">First on the desk</p><h3>${escape(opt.rank)}</h3><p>${escape(opt.reason)}</p><p class="tm-next"><span>After that</span>${second}</p></div><p class="tm-aside">${state.choice === 'reply' ? 'The draft is still in the outbox for Sam to review.' : 'The October records and Inez’s request stay in the archive.'}</p>
          <details class="tm-training"><summary>Learning record <span>· untrained</span></summary><p>${escape(opt.lesson)}</p><p>This decision changed the order of Friday’s brief. Sam can review it separately for training.</p>${evidence(opt.id, 'October source')}</details>
          <div class="tm-buttons">${button('fork', 'Try another decision', true)}${button('restart', 'Start fresh')}</div>`;
      }
      view.innerHTML = html;
      if (moveFocus) view.querySelector('h2').focus({ preventScroll: true });
      if (moveFocus) view.scrollIntoView({ block: 'nearest' });
    }
    function change(e) {
      if (e.target.name !== 'morning-evidence') return;
      const index = Number(e.target.value);
      if (index !== 0 && index !== 1) return;
      state.option = index;
      save();
      view.querySelector('[data-tm="review"]').disabled = false;
    }
    function click(e) {
      const b = e.target.closest('button');
      if (!b || !view.contains(b)) return;
      if (b.dataset.evidence) {
        const item = archive.get(b.dataset.evidence);
        if (item)
          root.dispatchEvent(
            new CustomEvent('creature:inspect', {
              bubbles: true,
              detail: {
                recordId: item.id,
                title: item.title,
                body: item.body,
                label: item.provenance,
              },
            }),
          );
        return;
      }
      const action = b.dataset.tm;
      if (Object.hasOwn(decisions, action)) {
        state.choice = action;
        state.option = null;
        state.stage = 1;
      } else if (action === 'review' && selected()) state.stage = 2;
      else if (action === 'stage') state.stage = 3;
      else if (action === 'night') state.stage = 4;
      else if (action === 'back') state.stage = Math.max(0, state.stage - 1);
      else if (action === 'restart' || action === 'fork') {
        const previous = record()?.title;
        state = empty();
        if (action === 'fork') state.previous = previous;
      } else return;
      save();
      render(true);
      if (action === 'night' || action === 'restart' || action === 'fork') notify();
    }
    view.addEventListener('click', click);
    view.addEventListener('change', change);
    render();
    return () => {
      view.removeEventListener('click', click);
      view.removeEventListener('change', change);
    };
  }
  window.CreatureTomorrow = { mount, record };
})();
