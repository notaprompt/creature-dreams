/* Offline cockpit. Source links and measurements are local to this edition. */
(function () {
  'use strict';

  const validation = [
    [1, 3.098],
    [50, 2.813],
    [100, 2.658],
    [150, 2.374],
    [200, 2.335],
    [250, 2.785],
    [300, 2.653],
    [350, 2.502],
    [400, 2.511],
    [450, 2.728],
    [500, 2.774],
    [550, 2.578],
    [600, 2.575],
  ];

  function links(items) {
    return (
      '<p class="ci-sources">' +
      items.map(([path, name]) => `<a href="${path}">${name}</a>`).join(' · ') +
      '</p>'
    );
  }

  function ledger(rows) {
    return (
      '<dl class="ci-ledger">' +
      rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('') +
      '</dl>'
    );
  }

  // Buttons stay mounted when a panel changes so keyboard focus stays put.
  function reader(root, options, render) {
    const control = root.querySelector('.ci-controls');
    const panel = root.querySelector('.ci-panel');
    const buttons = options.map((label) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      control.appendChild(button);
      return button;
    });
    function select(index) {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      panel.innerHTML = render(index);
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
    select(0);
  }

  function room(root, title, kicker, lede, choice) {
    root.innerHTML = `<section class="ci" aria-label="${title}"><header class="ci-intro"><p class="ci-kicker">${kicker}</p><h2>${title}</h2><p>${lede}</p></header><div class="ci-controls" role="group" aria-label="${choice}"></div><div class="ci-panel" aria-live="polite"></div></section>`;
  }

  function model(root) {
    room(
      root,
      'What the dreamer took with it',
      'Self-model',
      'One field in a reflection could change which pair came first on the next pass.',
      'View reflection or original mechanism',
    );
    reader(root, ['Specimen reflection', 'Original mechanism', 'Model runtime'], (i) =>
      i === 2
        ? `<p class="ci-mark">Runtime profiles</p><h3>Where the words came from</h3>${ledger([
            [
              'Original daemon',
              'A configured loopback Ollama model could write the journal. When generation failed or was disabled, the journal could use a template.',
            ],
            [
              'This cockpit',
              'Sam’s reflection is scripted. The live system could ask a local model to write one.',
            ],
            [
              'Empty notebook',
              'With your own notes you can save an offline cycle or choose an installed local Ollama model for a written dream.',
            ],
          ])}${links([
            ['../memory/README.md', 'Run your own notebook'],
            ['../training/README.md', 'Separate voice experiments'],
          ])}`
        : i === 0
          ? `<p class="ci-mark">Sam’s week · scripted reflection</p>${ledger([
              ['Identity', 'I’m keeping track of the Bell Yard pilot.'],
              ['Trajectory', 'I read the install request alongside Sam’s train booking.'],
              [
                'Tension',
                'Even if Sam changed the train, the warm-restart fault would still need a bench test.',
              ],
              ['Next focus', 'pilot · travel'],
            ])}<p>A pair tagged “pilot” can move ahead of a pair about two deposits.</p>`
          : `<p class="ci-mark">Original implementation</p><h3>A focus, carried one cycle</h3><p>The local generator could read the previous self-model, summaries from this cycle and the seed tags. It returned an identity, a trajectory, a tension and a list of focus terms. Early runs kept returning words like “association.”</p>${ledger(
              [
                [
                  'At the end',
                  'The parser dropped generic graph terms and kept up to six focus terms.',
                ],
                [
                  'On the next pass',
                  'When enabled, focus matches reordered an existing shortlist of up to five pairs. Ties kept their order.',
                ],
                [
                  'At the boundary',
                  'Dream journals and self-model snapshots were excluded from ordinary seed selection. No generator meant no new model-written reflection.',
                ],
              ],
            )}${links([
              ['../memory/src/self-model.ts', 'Reflection and reorder'],
              ['../FIELD-NOTES.md', 'July field note'],
            ])}`,
    );
  }

  function lossPlot() {
    const x = (n) => 48 + ((n - 1) / 599) * 402;
    const y = (n) => 32 + ((3.1 - n) / 0.8) * 110;
    const points = validation
      .map(([step, loss]) => `${x(step).toFixed(1)},${y(loss).toFixed(1)}`)
      .join(' ');
    const grid = [3.1, 2.7, 2.3]
      .map(
        (n) =>
          `<line x1="48" x2="450" y1="${y(n)}" y2="${y(n)}"/><text x="39" y="${y(n) + 4}" text-anchor="end">${n.toFixed(1)}</text>`,
      )
      .join('');
    const dots = validation
      .map(([step, loss]) => `<circle cx="${x(step)}" cy="${y(loss)}" r="3"/>`)
      .join('');
    return `<figure class="ci-plot"><svg viewBox="0 0 478 180" role="img" aria-label="Held-out token loss for Qwen3 8B. It fell from 3.098 to 2.575 over 600 steps and reached a low of 2.335 at step 200. All thirteen readings follow below."><g class="ci-grid">${grid}</g><polyline points="${points}"/>${dots}<text x="48" y="164">1</text><text x="450" y="164" text-anchor="end">600 steps</text></svg><figcaption>Validation loss · Qwen3 8B</figcaption></figure><details><summary>All 13 readings</summary><table><thead><tr><th scope="col">Step</th><th scope="col">Validation loss</th></tr></thead><tbody>${validation.map(([s, v]) => `<tr><td>${s}</td><td>${v.toFixed(3)}</td></tr>`).join('')}</tbody></table></details>`;
  }

  function lora(root) {
    room(
      root,
      'The 8B model learned how I talk to a chatbot',
      'LoRA · three recorded local runs',
      'I read the base and tuned replies with their labels hidden. I recognized the voice I use in chat. I had wanted my voice in other settings.',
      'Choose recorded training run',
    );
    reader(root, ['8B', '30B v1', '30B v2'], (i) => {
      if (i === 0)
        return `<p class="ci-mark">Recorded run · Qwen3 8B</p><h3>Validation loss fell from 3.098 to 2.575</h3>${lossPlot()}<p>The loss measured prediction on held-out conversations. The voice trainer read a separate corpus from the dream curriculum.</p>${ledger(
          [
            ['Recipe', '4-bit base · rank 8 · 8 layers · scale 2'],
            ['Result', 'I kept using the base model.'],
          ],
        )}${links([
          ['../training/8b/val-curve.txt', 'Recorded series'],
          ['../training/8b/eval_ab.py', 'Blind comparison script'],
        ])}`;
      if (i === 1)
        return `<p class="ci-mark">Recorded run · Qwen3 30B-A3B v1</p><h3>Divergence</h3><p>The surviving measurements for this run come from the runner’s retrospective. They describe two different losses.</p>${ledger(
          [
            ['Validation', '2.701 at step 300'],
            ['Training', 'Rose from 3.28 to 6.82 by step 540'],
            ['Recipe', '4-bit base · rank 8 · 8 layers · scale 20 · fixed learning rate 0.00005'],
          ],
        )}${links([
          ['../training/30b/train.sh', 'Runner notes'],
          ['../training/30b/v1-adapter_config.json', 'Saved configuration'],
        ])}`;
      return `<p class="ci-mark">Recorded run · Qwen3 30B-A3B v2</p><h3>The trainer still saved an adapter</h3><p>The run completed its write after the loss became NaN. A file on disk was a poor test of whether the training had worked.</p>${ledger(
        [
          ['Step 90', 'First logged NaN in training loss'],
          ['Steps 100 to 400', 'Every recorded validation reading was NaN'],
          [
            'Recipe',
            '4-bit base · rank 8 · 16 layers · scale 20 · cosine schedule with 40 warmup steps',
          ],
        ],
      )}${links([
        ['../training/30b/v2-loss.txt', 'Recorded losses'],
        ['../training/30b/v2-adapter_config.json', 'Saved configuration'],
      ])}`;
    });
  }

  function keeper(root) {
    room(
      root,
      'When the machine could sleep',
      'Keeper · scheduler study',
      'Keeper and the daemon could both ask for a sleep cycle. Try the daemon’s default pressure bands with a fictional reading.',
      'Replay a scheduler reading',
    );
    const cases = [
      ['19 points', 'Wait', 'Below the 20-point maintenance threshold.'],
      ['20 points', 'NREM', 'Run graph maintenance. This phase alone writes no dream journal.'],
      [
        '50 points',
        'NREM then REM',
        'Maintenance comes first. The second phase can reach for pairs and write a journal entry.',
      ],
      [
        '6 hours since journal',
        'NREM then REM',
        'At 19 points, a journal six hours old can still trigger a full cycle under the daemon’s starvation override.',
      ],
    ];
    reader(
      root,
      cases.map((c) => c[0]),
      (i) =>
        `<p class="ci-mark">Illustrative trace · default configuration</p><h3>${cases[i][1]}</h3><p>${cases[i][2]}</p>${ledger(
          [
            [
              'Probe assumptions',
              'AC power, at least 30 minutes idle and the ten-minute interval has elapsed.',
            ],
            [
              'Pressure',
              'A weighted sum of unconsolidated records, time since the last dream, unscanned contradictions and records due for decay.',
            ],
            [
              'Why two clocks mattered',
              'One repair recorded 959 cycles that got past the guard. Consulting a shared journal timestamp gave the schedulers a common reference.',
            ],
          ],
        )}${links([
          ['../memory/src/dream-schedule.ts', 'Phase selection'],
          ['../daemon/daemon.ts', 'Daemon defaults'],
          ['../FIELD-NOTES.md', 'August field note'],
        ])}`,
    );
  }

  const seamRecords = [
    {
      id: 'F01',
      tier: 'public',
      tags: 'map, recording',
      text: 'The sound map uses a one-minute recording at each stop.',
    },
    {
      id: 'F02',
      tier: 'sensitive',
      tags: 'permission, interview',
      text: 'The fictional interviewee asked for the garden recording to be held until Friday.',
      gist: 'A recording has a release condition.',
    },
    {
      id: 'F03',
      tier: 'sensitive',
      tags: 'equipment',
      text: 'A borrowed recorder has a handwritten return address on its case.',
    },
    {
      id: 'F04',
      tier: 'local-only',
      tags: 'journal',
      text: 'I have a private note about which interviews I want to revisit.',
    },
  ];

  function spine(root) {
    room(
      root,
      'What the caller could read',
      'Spine · frontier seam',
      'The Spine chose a model for a job. The worker checked the task headed out. ForgeFrame made a separate decision about which memory rows a frontier caller could read.',
      'Choose memory read tier',
    );
    reader(root, ['Local read', 'Frontier read'], (i) => {
      const frontier = i === 1;
      const visible = seamRecords.filter((row) => !frontier || row.tier !== 'local-only');
      const rows = visible
        .map((row) => {
          const text =
            frontier && row.tier === 'sensitive'
              ? row.gist
                ? '[shape] ' + row.gist
                : '[withheld at frontier seam: sensitive]'
              : row.text;
          return `<article class="ci-record"><p class="ci-mark">${row.id} · ${row.tier}</p><p>${text}</p><small>Tags · ${row.tags}</small></article>`;
        })
        .join('');
      return `<p class="ci-mark">Fictional records · ${visible.length} visible</p><div class="ci-notes">${rows}</div><p>${frontier ? 'The local-only row disappears. Sensitive text gives way to a prepared gist or a withholding notice. Tags and IDs still travel.' : 'These four notes live only in this example. Switch the caller to see which parts survive a frontier read.'}</p>${links([['../system/seam.ts', 'Original frontier filter']])}`;
    });
  }

  const rooms = { model, lora, keeper, spine };
  window.CreatureInstruments = {
    mount(root, name, records) {
      if (!root || !Object.hasOwn(rooms, name)) return false;
      rooms[name](root, records);
      return true;
    },
  };
})();
