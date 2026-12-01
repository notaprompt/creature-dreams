// Offline replays. Instrument frames and human decisions here belong to this tab.
(function () {
  'use strict';
  const mounted = new WeakMap();
  const sessions = new WeakMap();
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[char],
    );

  const candidates = [
    { sources: ['studio-payment', 'pump-deposit'], dream: 'deposit-dream' },
    { sources: ['pilot-window', 'friday-train'], dream: 'install-dream' },
  ];
  const dreamStages = ['Source notes', 'REM shortlist', 'Dream entry', 'Human review'];
  const grades = { fire: 'Keep connection', shrug: 'Leave open', miss: 'Dismiss' };
  const axes = ['joy', 'trust', 'fear', 'surprise', 'sadness', 'disgust', 'anger', 'anticipation'];
  const tokens = ['The', 'little', 'red', 'light', 'stayed', 'on.'];
  // Hand-drawn samples for the token scrubber. No model executes in the offline edition.
  const readings = [
    [0.28, 0.37, 0.21, 0.31, 0.29, 0.17, 0.14, 0.4],
    [0.31, 0.39, 0.2, 0.36, 0.29, 0.16, 0.12, 0.48],
    [0.26, 0.32, 0.33, 0.53, 0.28, 0.14, 0.19, 0.56],
    [0.27, 0.37, 0.3, 0.68, 0.24, 0.12, 0.18, 0.62],
    [0.24, 0.42, 0.24, 0.52, 0.26, 0.15, 0.15, 0.73],
    [0.25, 0.44, 0.21, 0.38, 0.27, 0.16, 0.14, 0.58],
  ];
  const judgmentStages = ['Pilot request', 'Proposed trait', 'Correction'];

  function control(action, label, options = {}) {
    const { pressed, disabled, value } = options;
    return (
      '<button type="button" data-act="' +
      action +
      '"' +
      (value == null ? '' : ' data-value="' + escape(value) + '"') +
      (pressed == null ? '' : ' aria-pressed="' + pressed + '"') +
      (disabled ? ' disabled' : '') +
      '>' +
      escape(label) +
      '</button>'
    );
  }

  function mount(root, room, records) {
    const previous = mounted.get(root);
    if (previous) previous();
    if (!Array.isArray(records) || !['dreams', 'interoception', 'judgment'].includes(room)) return;
    const index = new Map(records.map((record) => [record.id, record]));
    const needed = {
      dreams: [
        'studio-payment',
        'pump-deposit',
        'deposit-dream',
        'pilot-window',
        'friday-train',
        'install-dream',
        'family-boundary',
      ],
      interoception: ['recorder-note'],
      judgment: [
        'pilot-window',
        'friday-train',
        'friday-trait',
        'friday-correction',
        'family-boundary',
        'handoff-decision',
      ],
    };
    const panel = document.createElement('section');
    panel.className = 'il-room il-' + room;
    root.replaceChildren(panel);
    if (!needed[room].every((id) => index.has(id))) {
      const message = document.createElement('p');
      message.textContent =
        'This study uses the records from Sam’s week. Open the populated edition to run it.';
      panel.append(message);
      return;
    }
    if (!sessions.has(records))
      sessions.set(records, {
        dreamStep: 0,
        focus: false,
        selectedDream: null,
        grades: {},
        cursor: 0,
        probe: 'surprise',
        sealed: null,
        pressure: 28,
        judgmentStep: 0,
      });
    const state = sessions.get(records);
    let timer = null;

    function link(id, label) {
      return (
        '<a href="#record/' +
        encodeURIComponent(id) +
        '">' +
        escape(label || index.get(id).title) +
        '</a>'
      );
    }
    function sources(ids) {
      return '<div class="il-sources">' + ids.map((id) => link(id)).join('') + '</div>';
    }
    function signal(recordId, title, body, label) {
      root.dispatchEvent(
        new CustomEvent('creature:inspect', {
          bubbles: true,
          detail: { recordId, title, body, label },
        }),
      );
    }
    function field(label, text) {
      return (
        '<div class="il-read"><span>' +
        escape(label) +
        '</span><strong>' +
        escape(text) +
        '</strong></div>'
      );
    }
    function title(kicker, heading, blurb) {
      return (
        '<header class="il-title"><div class="il-eyebrow">' +
        escape(kicker) +
        '</div><h2>' +
        escape(heading) +
        '</h2><p>' +
        escape(blurb) +
        '</p></header>'
      );
    }
    function steps(names, active, action) {
      return (
        '<div class="il-steps" role="group" aria-label="Replay stages">' +
        names
          .map((name, i) => control(action, name, { value: i, pressed: active === i }))
          .join('') +
        '</div>'
      );
    }
    function transport(current, last, stepAction, playAction) {
      return (
        '<div class="il-transport">' +
        control(stepAction, 'Previous', { value: current - 1, disabled: current === 0 }) +
        control(playAction, timer ? 'Pause replay' : current === last ? 'Replay' : 'Play replay') +
        control(stepAction, 'Next', { value: current + 1, disabled: current === last }) +
        '</div>'
      );
    }
    function stop() {
      if (timer != null) window.clearInterval(timer);
      timer = null;
    }
    function ordered() {
      return state.focus ? [...candidates].sort((a, b) => hits(b) - hits(a)) : candidates;
    }
    function hits(pair) {
      const focus = ['pilot', 'travel'];
      return pair.sources.reduce(
        (n, id) => n + focus.filter((tag) => index.get(id).tags.includes(tag)).length,
        0,
      );
    }
    function choice() {
      return ordered().find((pair) => pair.dream === state.selectedDream) || ordered()[0];
    }
    function nightFigure(pair) {
      const retained = state.grades[pair.dream] === 'fire' && state.dreamStep === 3;
      const linked = state.dreamStep > 0;
      return (
        '<svg class="il-night-map" viewBox="0 0 360 95" role="img" aria-label="' +
        (retained
          ? 'Related edge kept'
          : linked
            ? 'A candidate association between two sources'
            : 'Two separate source notes') +
        '"><g class="il-orbit"><ellipse cx="77" cy="47" rx="43" ry="33"/><ellipse cx="283" cy="47" rx="43" ry="33"/></g>' +
        '<path class="il-thread ' +
        (retained ? 'il-kept' : linked ? 'il-trial' : '') +
        '" d="M77 47 Q127 10 180 47 T283 47"/><g class="il-stars"><circle cx="77" cy="47" r="5"/>' +
        '<circle cx="283" cy="47" r="5"/></g><g class="il-motes"><circle cx="48" cy="37" r="2"/><circle cx="103" cy="66" r="2"/>' +
        '<circle cx="264" cy="66" r="2"/><circle cx="314" cy="37" r="2"/></g></svg>'
      );
    }
    function dream() {
      const pair = choice(),
        stage = state.dreamStep,
        rank = ordered();
      let article;
      if (stage === 0) {
        article =
          '<h3>Before the journal</h3><p>Two payments caught its attention. So did a customer request and a train booking.</p>' +
          '<div class="il-comparison">' +
          candidates.map((p) => '<div class="il-slip">' + sources(p.sources) + '</div>').join('') +
          '</div><p class="il-note">Ordinary seed selection skips a protected principle and the dream journal. ' +
          link('family-boundary', 'Read Sam’s sharing rule') +
          '.</p>';
      } else if (stage === 1) {
        article =
          '<h3>Which pair comes first?</h3><p>Try “pilot” and “travel” as the focus for this pass. Which pair moves up?</p>' +
          '<div class="il-controls">' +
          control('focus', state.focus ? 'Saved focus on' : 'Apply saved focus', {
            pressed: state.focus,
          }) +
          link('handoff-question', 'Read the question') +
          '</div><ol class="il-rank">' +
          rank
            .map(
              (p) =>
                '<li>' +
                control('pair', p.sources.map((id) => index.get(id).title).join(' + '), {
                  value: p.dream,
                  pressed: p === pair,
                }) +
                '<span>' +
                (state.focus ? hits(p) + ' matching tags' : 'Original replay order') +
                '</span></li>',
            )
            .join('') +
          '</ol>';
      } else if (stage === 2) {
        article =
          '<h3>' +
          link(pair.dream) +
          '</h3><blockquote>' +
          escape(index.get(pair.dream).body) +
          '</blockquote>' +
          sources(pair.sources) +
          '<p class="il-note">Scripted journal entry · ' +
          escape(index.get(pair.dream).date) +
          '</p>';
      } else {
        const grade = state.grades[pair.dream];
        article =
          '<h3>Keep this association?</h3>' +
          sources(pair.sources) +
          '<div class="il-controls">' +
          Object.entries(grades)
            .map(([value, label]) => control('grade', label, { value, pressed: grade === value }))
            .join('') +
          '</div><p class="il-result" role="status">' +
          (grade === 'fire'
            ? 'Related edge kept at 0.5 for this replay.'
            : grade === 'shrug'
              ? 'Left open. No edge added.'
              : grade === 'miss'
                ? 'Dismissed. No edge added.'
                : 'Your grade applies to the connection between these two notes.') +
          '</p><p class="il-note">In the SQLite notebook, <code>fire</code> saves the connection. Both source notes keep their original wording.</p>';
      }
      return (
        title(
          'Sleep journal · offline replay',
          'The night shift',
          'Revisit two fictional associations. Both source records stay within reach.',
        ) +
        steps(dreamStages, stage, 'dream-step') +
        nightFigure(pair) +
        '<article class="il-entry">' +
        article +
        '</article>' +
        transport(stage, 3, 'dream-step', 'play-night')
      );
    }
    function trace(axis, cursor) {
      const values = readings.map((row) => row[axes.indexOf(axis)]);
      const xy = (i, y) => [18 + i * 53, 64 - y * 52];
      const points = values.map((v, i) => xy(i, v).join(',')).join(' ');
      const [x, y] = xy(cursor, values[cursor]);
      return (
        '<svg class="il-trace" viewBox="0 0 300 76" role="img" aria-label="' +
        escape(axis) +
        ' synthetic score trace">' +
        '<path d="M18 13H283M18 39H283M18 64H283" class="il-grid"/><polyline points="' +
        points +
        '"/>' +
        '<path class="il-cursor" d="M' +
        x +
        ' 8V67"/><circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="4"/></svg>'
      );
    }
    function pressureScore() {
      // The ForgeFrame weights are applied to a separate, hypothetical store.
      return state.pressure * 0.4 + 18 * 0.3 + 2 * 0.2 + 12 * 0.1;
    }
    function golem() {
      const cursor = state.cursor,
        score = readings[cursor][axes.indexOf(state.probe)],
        pressure = pressureScore();
      const reco = pressure >= 50 ? 'Full cycle' : pressure >= 20 ? 'NREM' : 'Below NREM threshold';
      return (
        title(
          'Golem · simulated specimen',
          'Inside the instrument',
          'Scrub a hand-drawn probe trace, then seal a frame to keep it on this page.',
        ) +
        '<div class="il-display"><div class="il-eyebrow">Token strip · scripted text</div><div class="il-tokens">' +
        tokens
          .map((token, i) => control('cursor', token, { value: i, pressed: i === cursor }))
          .join('') +
        '</div>' +
        trace(state.probe, cursor) +
        '<div class="il-caption"><span>' +
        escape(state.probe) +
        '</span><strong>' +
        score.toFixed(2) +
        '</strong><span>frame ' +
        (cursor + 1) +
        ' / ' +
        tokens.length +
        '</span></div></div>' +
        '<div class="il-axis" role="group" aria-label="Probe axis">' +
        axes
          .map((axis) => control('axis', axis, { value: axis, pressed: axis === state.probe }))
          .join('') +
        '</div>' +
        transport(cursor, tokens.length - 1, 'cursor', 'play-probe') +
        '<p class="il-note">Golem’s prototype compared model activations with eight affect anchors. A high “surprise” score meant a close match to an anchor. How that would relate to felt surprise was an open question.</p>' +
        '<div class="il-controls">' +
        control('seal', 'Seal this frame') +
        '</div><p class="il-result" role="status">' +
        (state.sealed
          ? 'Sealed in this tab · frame ' +
            (state.sealed.cursor + 1) +
            ' · ' +
            escape(state.sealed.axis) +
            ' ' +
            state.sealed.score.toFixed(2)
          : 'No frame sealed.') +
        '</p><p class="il-note">Golem’s original Seal saved a local-only ForgeFrame record with the specimen, prompt, probe readings and generation details. This replay holds the selected frame in this tab.</p>' +
        '<article class="il-pressure"><div class="il-eyebrow">ForgeFrame · separate instrument</div><h3>Sleep pressure</h3>' +
        '<label for="il-pending">Unconsolidated records · <strong>' +
        state.pressure +
        '</strong></label>' +
        '<input type="range" id="il-pending" min="0" max="120" step="1" value="' +
        state.pressure +
        '" aria-label="Hypothetical unconsolidated record count">' +
        '<div class="il-metrics">' +
        field('Pressure', pressure.toFixed(1)) +
        field('Recommendation', reco) +
        '</div><p class="il-note">Hypothetical store with 18 hours since its last dream, two unscanned contradictions and 12 records due for decay. The original default thresholds were 20 for NREM and 50 for a full cycle.</p></article>'
      );
    }
    function judgment() {
      const step = state.judgmentStep;
      const ids = [
        ['pilot-window', 'friday-train'],
        ['friday-trait'],
        ['friday-correction', 'family-boundary'],
      ][step];
      const headings = [
        'A customer asked about Friday',
        'Does one trip make a preference?',
        'Keep the exception local',
      ];
      const note = [
        'Inez needs coverage. The calendar already has a train on it.',
        'Sam covered two launches on Fridays. The model turned it into a claim about future trips.',
        'Sam corrected the reading. The customer can hear when Sam is free. The reason stays at home.',
      ][step];
      return (
        title(
          'Guardian · fictional case',
          'Who said it first?',
          'Read the request, the proposed preference and Sam’s correction.',
        ) +
        steps(judgmentStages, step, 'judgment-step') +
        '<div class="il-history">' +
        judgmentStages
          .map(
            (stage, i) =>
              '<span class="' + (i <= step ? 'il-lit' : '') + '">' + escape(stage) + '</span>',
          )
          .join('') +
        '</div><article class="il-entry"><h3>' +
        headings[step] +
        '</h3>' +
        ids
          .map(
            (id) =>
              '<div class="il-slip"><div class="il-eyebrow">' +
              escape(index.get(id).provenance) +
              '</div><p>' +
              escape(index.get(id).body) +
              '</p>' +
              link(id) +
              '</div>',
          )
          .join('') +
        '<p class="il-result">' +
        note +
        '</p>' +
        (step === 2 ? sources(['handoff-decision', 'cover-note']) : '') +
        '</article>' +
        '<div class="il-controls">' +
        control('judgment-step', 'Previous', { value: step - 1, disabled: step === 0 }) +
        control(
          'judgment-step',
          step === 2 ? 'Read again' : step === 1 ? 'Reveal the correction' : 'Read the inference',
          { value: (step + 1) % 3 },
        ) +
        '</div>'
      );
    }
    function announce() {
      if (room === 'dreams') {
        const pair = choice();
        const grade = state.grades[pair.dream];
        signal(
          state.dreamStep < 2 ? pair.sources[0] : pair.dream,
          dreamStages[state.dreamStep],
          state.dreamStep === 3 && grade
            ? 'Human grade · ' + grade
            : pair.sources.map((id) => index.get(id).title).join(' + '),
          'Sleep replay',
        );
      } else if (room === 'interoception') {
        signal(
          'recorder-note',
          'Frame ' + (state.cursor + 1) + ' · ' + tokens[state.cursor],
          state.probe +
            ' ' +
            readings[state.cursor][axes.indexOf(state.probe)].toFixed(2) +
            ' · simulated probe',
          'Golem',
        );
      } else {
        const id = ['pilot-window', 'friday-trait', 'friday-correction'][state.judgmentStep];
        signal(id, index.get(id).title, index.get(id).body, index.get(id).provenance);
      }
    }
    function render(updateInspector = true) {
      const focused = panel.contains(document.activeElement) ? document.activeElement : null;
      const action = focused?.dataset.act,
        value = focused?.dataset.value;
      const pendingFocused = focused?.id === 'il-pending';
      panel.innerHTML =
        room === 'dreams' ? dream() : room === 'interoception' ? golem() : judgment();
      if (action) {
        const controls = [...panel.querySelectorAll('button')];
        const next =
          controls.find(
            (el) => el.dataset.act === action && el.dataset.value === value && !el.disabled,
          ) ||
          controls.find(
            (el) => el.dataset.act === action && el.getAttribute('aria-pressed') === 'true',
          );
        if (next) next.focus({ preventScroll: true });
      } else if (pendingFocused) panel.querySelector('input')?.focus({ preventScroll: true });
      if (updateInspector) announce();
    }
    function play(key, last) {
      if (timer) {
        stop();
        render();
        return;
      }
      if (state[key] === last) state[key] = 0;
      timer = window.setInterval(
        () => {
          if (!panel.isConnected) {
            stop();
            return;
          }
          state[key]++;
          if (state[key] >= last) stop();
          render();
        },
        key === 'cursor' ? 1000 : 2600,
      );
      render();
    }
    function click(event) {
      const button = event.target.closest('button[data-act]');
      if (!button || !panel.contains(button)) return;
      const action = button.dataset.act,
        value = button.dataset.value;
      if (action === 'play-night') {
        play('dreamStep', 3);
        return;
      }
      if (action === 'play-probe') {
        play('cursor', tokens.length - 1);
        return;
      }
      stop();
      switch (action) {
        case 'dream-step':
          state.dreamStep = Number(value);
          break;
        case 'focus':
          state.focus = !state.focus;
          state.selectedDream = null;
          break;
        case 'pair':
          state.selectedDream = value;
          break;
        case 'grade':
          state.grades[choice().dream] = value;
          break;
        case 'cursor':
          state.cursor = Number(value);
          break;
        case 'axis':
          state.probe = value;
          break;
        case 'seal':
          state.sealed = {
            cursor: state.cursor,
            axis: state.probe,
            score: readings[state.cursor][axes.indexOf(state.probe)],
          };
          render(false);
          signal(
            'recorder-note',
            'Sealed frame ' + (state.cursor + 1),
            state.probe + ' ' + state.sealed.score.toFixed(2) + ' · held in this tab',
            'Synthetic reading',
          );
          return;
        case 'judgment-step':
          state.judgmentStep = Number(value);
          break;
        default:
          return;
      }
      render();
    }
    function pressureChange(event) {
      if (event.target.id !== 'il-pending') return;
      state.pressure = Number(event.target.value);
      const region = panel.querySelector('.il-pressure');
      const pressure = pressureScore();
      region.querySelector('label strong').textContent = state.pressure;
      const metrics = region.querySelectorAll('.il-read strong');
      metrics[0].textContent = pressure.toFixed(1);
      metrics[1].textContent =
        pressure >= 50 ? 'Full cycle' : pressure >= 20 ? 'NREM' : 'Below NREM threshold';
      signal(
        null,
        'Sleep pressure ' + pressure.toFixed(1),
        state.pressure + ' unconsolidated records · ' + metrics[1].textContent,
        'Hypothetical store',
      );
    }
    panel.addEventListener('click', click);
    panel.addEventListener('input', pressureChange);
    function cleanup() {
      stop();
      panel.removeEventListener('click', click);
      panel.removeEventListener('input', pressureChange);
      mounted.delete(root);
    }
    mounted.set(root, cleanup);
    render();
    return cleanup;
  }
  window.CreatureInnerLife = { mount };
})();
