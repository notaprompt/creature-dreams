/* Offline constellation study. Every edge comes from a record in the fixture. */
(function () {
  'use strict';
  const ns = 'http://www.w3.org/2000/svg';
  const mounted = new WeakMap();
  const roles = {
    source: 'Source',
    reading: 'Model reading',
    judgment: 'Human judgment',
    other: 'Other record',
  };
  const roleOf = (record) => {
    const origin = record.provenance || '';
    if (
      /^(?:fieldworker|Sam)[’']s (judgment|correction|decision|explicit rule)/i.test(
        origin,
      ) ||
      origin === 'Your choice in the 2027 sketch'
    )
      return 'judgment';
    if (record.kind === 'reflection' && origin === 'Sam’s own end-of-day journal') return 'source';
    if (record.kind === 'research' && /^Herald[’']s reading/.test(origin)) return 'reading';
    switch (record.kind) {
      case 'event':
      case 'email':
      case 'receipt':
      case 'note':
      case 'source':
      case 'voice-note':
      case 'observation':
      case 'research':
        return 'source';
      case 'trait':
      case 'reflection':
      case 'inference':
      case 'dream':
        return 'reading';
      case 'lesson':
      case 'principle':
      case 'judgment':
      case 'decision':
        return 'judgment';
      default:
        return 'other';
    }
  };
  function html(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function svg(tag, attrs = {}, text) {
    const node = document.createElementNS(ns, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text != null) node.textContent = text;
    return node;
  }
  function recordLink(record, label) {
    const a = html('a', '', label || record.title);
    a.href = '#record/' + encodeURIComponent(record.id);
    return a;
  }
  function glyph(role) {
    if (role === 'judgment') return svg('path', { d: 'M0 -10 9 0 0 10 -9 0Z' });
    if (role === 'reading') return svg('path', { d: 'M0 -9 8 -4 8 4 0 9 -8 4 -8 -4Z' });
    if (role === 'source') return svg('circle', { r: 6.5 });
    return svg('rect', { x: -5.8, y: -5.8, width: 11.6, height: 11.6, rx: 1.2 });
  }
  function mount(root, mode, input, { allRecords, focusId } = {}) {
    const previous = mounted.get(root);
    if (previous) previous();
    const records = new Map();
    for (const item of allRecords || input || []) {
      if (item && typeof item.id === 'string' && !records.has(item.id)) records.set(item.id, item);
    }
    const all = [...records.values()];
    const out = new Map(
      all.map((r) => [
        r.id,
        [...new Set(r.links || [])].filter((id) => records.has(id) && id !== r.id),
      ]),
    );
    const incoming = new Map(all.map((r) => [r.id, []]));
    for (const [from, ids] of out) for (const id of ids) incoming.get(id).push(from);
    const adjacent = (id) => [...new Set([...out.get(id), ...incoming.get(id)])];
    const profile = mode === 'graph-of-me';
    const focal = all.filter((r) =>
      ['trait', 'reflection', 'principle', 'judgment'].includes(r.kind),
    );
    const page = Array.isArray(allRecords);
    const included = page
      ? new Set(input.map((r) => r.id))
      : profile
      ? new Set(focal.flatMap((r) => [r.id, ...adjacent(r.id)]))
      : new Set(records.keys());
    const pool = all.filter((r) => included.has(r.id));
    const shell = html('section', 'cg-root');
    shell.setAttribute('aria-label', profile ? 'Graph of Me constellation' : 'Memory constellation');
    root.replaceChildren(shell);
    if (!pool.length) {
      shell.append(
        html(
          'p',
          'cg-empty',
          profile
            ? 'There are no profile records in this collection yet.'
            : 'There are no records to map yet.',
        ),
      );
      return;
    }

    const toolbar = html('div', 'cg-toolbar');
    const filter = html('select'),
      picker = html('select');
    function field(name, select) {
      const label = html('label', 'cg-field');
      select.setAttribute('aria-label', name);
      label.append(html('span', '', name), select);
      return label;
    }
    filter.add(new Option('All records', 'all'));
    for (const [role, title] of Object.entries(roles)) {
      if (pool.some((r) => roleOf(r) === role)) filter.add(new Option(title, role));
    }
    toolbar.append(field('Show', filter), field('Focus', picker));
    const stage = html('div', 'cg-stage');
    const diagram = svg('svg', {
      class: 'cg-svg',
      role: 'group',
      'aria-label': 'Memory constellation. Select a record to put it at the center.',
    });
    stage.append(diagram);
    const controls = html('div', 'cg-controls');
    const makeButton = (name, title) => {
      const button = html('button', '', name);
      button.type = 'button';
      button.setAttribute('aria-label', title);
      button.title = title;
      controls.append(button);
      return button;
    };
    const motion = makeButton('Pause signal', 'Pause signal animation');
    const orbit = makeButton('Orbit', 'Orbit view');
    const extent = makeButton(
      'Neighborhood',
      'Switch between the whole graph and the selected neighborhood',
    );
    const minus = makeButton('−', 'Zoom out'),
      plus = makeButton('+', 'Zoom in');
    const reset = makeButton('Recenter', 'Reset pan and zoom');
    if (page) extent.hidden = true;
    const switchRoom = html('a', '', profile ? 'Open Brain ↗' : 'Open Graph of Me ↗');
    switchRoom.href = profile ? '#brain' : '#graph-of-me';
    controls.append(switchRoom);
    const caption = html(
      'p',
      'cg-caption',
      page
        ? 'Lines connect records on this page. Open a record’s links to follow it further.'
        : 'Recall lights the selected record, then records one and two links away.',
    );
    const detail = html('section', 'cg-detail');
    detail.setAttribute('aria-label', 'Selected record');
    const live = html('p', 'cg-sr');
    live.setAttribute('role', 'status');
    shell.append(toolbar, stage, controls, caption, detail, live);

    const preferredKind = profile ? 'trait' : 'dream';
    let selected = (
      pool.find((r) => r.id === focusId) ||
      pool.find((r) => r.id === (profile ? 'friday-trait' : 'install-dream')) ||
      pool.find((r) => r.kind === preferredKind && adjacent(r.id).length) ||
      pool.find((r) => adjacent(r.id).length) ||
      pool[0]
    ).id;
    let shown = pool,
      previousWidth = 0;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let running = !reduced.matches,
      whole = page || (!profile && (root.clientWidth || 700) > 490);
    let panX = 0,
      panY = 0,
      zoom = 1,
      world,
      viewCenter,
      drag,
      skipClick = false;
    let lastPositions = new Map(),
      scene,
      frame = 0,
      yaw = 0.32,
      visible = true,
      disposed = false;
    let orbiting = !reduced.matches,
      previousFrame = 0,
      holding = false,
      traveling = false;
    const isReduced = () => reduced.matches;
    function cancelFrame() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previousFrame = 0;
    }
    function schedule() {
      if (!scene || disposed || !visible || document.hidden || isReduced() || !running) return;
      if (frame || !(traveling || (orbiting && !holding && !drag))) return;
      frame = requestAnimationFrame(advance);
    }
    function advance(time) {
      frame = 0;
      if (!shell.isConnected || disposed) return;
      if (!visible || document.hidden) {
        previousFrame = 0;
        return;
      }
      if (!previousFrame || time - previousFrame >= 1000 / 30) {
        if (orbiting && !holding && !drag)
          yaw += Math.min(time - (previousFrame || time), 80) * 0.000105;
        previousFrame = time;
        scene(time);
      }
      schedule();
    }
    function setHolding(value) {
      holding = value;
      if (!value) previousFrame = 0;
      schedule();
    }
    function updateView() {
      if (!world) return;
      world.setAttribute(
        'transform',
        'translate(' +
          (viewCenter.x + panX) +
          ' ' +
          (viewCenter.y + panY) +
          ') scale(' +
          zoom +
          ') translate(' +
          -viewCenter.x +
          ' ' +
          -viewCenter.y +
          ')',
      );
      minus.disabled = zoom <= 0.7;
      plus.disabled = zoom >= 2.5;
    }
    function setZoom(scale) {
      zoom = Math.max(0.7, Math.min(2.5, scale));
      updateView();
    }
    function updateControls() {
      shell.classList.toggle('cg-paused', !running);
      motion.textContent = running ? 'Pause signal' : 'Play signal';
      motion.setAttribute(
        'aria-label',
        running ? 'Pause signal animation' : 'Play signal animation',
      );
      motion.setAttribute('aria-pressed', String(running));
      motion.disabled = isReduced();
      orbit.setAttribute('aria-pressed', String(orbiting));
      orbit.disabled = isReduced();
      orbit.title = isReduced()
        ? 'Orbit disabled while reduced motion is on'
        : 'Toggle between orbit and the flat chart';
      stage.classList.toggle('cg-orbiting', orbiting);
      extent.textContent = whole ? 'Show neighborhood' : 'Show whole graph';
    }
    function motionPreference(e) {
      running = !e.matches;
      orbiting = !e.matches;
      cancelFrame();
      updateControls();
      draw();
    }
    function buildList() {
      shown = pool.filter((r) => filter.value === 'all' || roleOf(r) === filter.value);
      picker.replaceChildren();
      for (const r of shown) picker.add(new Option(r.title || r.id, r.id));
      if (!shown.some((r) => r.id === selected)) selected = shown[0].id;
      picker.value = selected;
    }
    function linkedSection(caption, ids) {
      if (!ids.length) return;
      const group = html('div', 'cg-links');
      const list = html('ul');
      for (const id of ids) {
        const item = html('li');
        const neighbor = records.get(id);
        item.append(recordLink(neighbor));
        if (page) {
          const follow = html('a', '', 'Follow links');
          follow.href = '#connections/r/' + encodeURIComponent(id);
          follow.setAttribute('aria-label', 'Follow links from ' + neighbor.title);
          item.append(document.createTextNode(' · '), follow);
        }
        list.append(item);
      }
      group.append(html('h4', '', caption), list);
      detail.append(group);
    }
    function inspect() {
      const r = records.get(selected);
      detail.replaceChildren();
      const role = roleOf(r);
      const meta = html('div', 'cg-meta cg-' + role);
      meta.append(html('span', 'cg-symbol'), document.createTextNode(roles[role] + ' · ' + r.kind));
      detail.append(meta, html('h3', '', r.title || r.id));
      if (r.body) detail.append(html('p', 'cg-copy', String(r.body).split(/\n\s*\n/)[0]));
      if (typeof r.provenance === 'string' && r.provenance.trim())
        detail.append(html('p', 'cg-byline', r.provenance));
      detail.append(recordLink(r, 'Open full record ↗'));
      root.dispatchEvent(
        new CustomEvent('creature:inspect', {
          bubbles: true,
          detail: {
            recordId: r.id,
            title: r.title || r.id,
            body: r.body || '',
            label: r.provenance || roles[role],
          },
        }),
      );
      linkedSection('Links from this record', out.get(r.id));
      linkedSection(
        'Mentioned by',
        incoming.get(r.id).filter((id) => !out.get(r.id).includes(id)),
      );
    }
    function choose(id, restoreFocus) {
      selected = id;
      picker.value = id;
      holding = false;
      panX = 0;
      panY = 0;
      draw(true);
      inspect();
      live.textContent = 'Centered on ' + records.get(id).title + '.';
      if (restoreFocus) diagram.querySelector('[aria-pressed="true"]').focus();
    }
    function draw(travel = false) {
      const width = Math.max(270, Math.round(stage.clientWidth || 680));
      previousWidth = width;
      const mobile = width < 490;
      const height = mobile ? 346 : Math.max(382, Math.min(520, width * 0.6));
      const center = { x: width / 2, y: height / 2 };
      const rx = width / 2 - (mobile ? 35 : 58),
        ry = height / 2 - 46;
      diagram.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      diagram.style.height = height + 'px';
      diagram.replaceChildren();
      const plate = svg('g', { class: 'cg-plate', 'aria-hidden': true });
      for (const scale of [0.59, 1]) {
        plate.append(
          svg('ellipse', { cx: center.x, cy: center.y, rx: rx * scale, ry: ry * scale }),
        );
      }
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI) / 30,
          step = i % 5 === 0 ? 7 : 3;
        plate.append(
          svg('line', {
            x1: center.x + (rx + 6) * Math.cos(a),
            y1: center.y + (ry + 6) * Math.sin(a),
            x2: center.x + (rx + 6 + step) * Math.cos(a),
            y2: center.y + (ry + 6 + step) * Math.sin(a),
          }),
        );
      }
      // Decorative stars stay fixed to the room, outside the camera and hit-test layers.
      const sky = svg('g', { class: 'cg-sky', 'aria-hidden': true, 'pointer-events': 'none' });
      let seed = 17037;
      const rand = () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < (mobile ? 52 : 106); i++) {
        sky.append(
          svg('circle', {
            cx: rand() * width,
            cy: rand() * height,
            r: 0.32 + rand() * 0.6,
            opacity: 0.16 + rand() * 0.5,
          }),
        );
      }
      diagram.append(sky);
      world = svg('g');
      viewCenter = center;
      diagram.append(world);
      world.append(plate);
      updateView();

      const available = new Set(shown.map((r) => r.id));
      const near = adjacent(selected).filter((id) => available.has(id));
      const far = [...new Set(near.flatMap(adjacent))].filter(
        (id) => id !== selected && available.has(id) && !near.includes(id),
      );
      const positions = new Map([[selected, { ...center, depth: 0 }]]);
      const nearLimit = mobile ? 6 : 8,
        farLimit = mobile ? 7 : 10;
      function ring(ids, scale, offset) {
        ids.forEach((id, i) => {
          const a = offset + (2 * Math.PI * i) / ids.length;
          // Distribute depth independently of the flat chart to avoid an edge-on disc.
          const unit = ((i * 0.61803398875 + scale * 1.91) % 1) * 2 - 1;
          positions.set(id, {
            x: center.x + rx * scale * Math.cos(a),
            y: center.y + ry * scale * Math.sin(a),
            depth: unit * (0.47 + scale * 0.5),
          });
        });
      }
      const second = [...near.slice(nearLimit), ...far].slice(0, farLimit);
      const seen = new Set([selected, ...near.slice(0, nearLimit), ...second]);
      const periphery = whole ? shown.map((r) => r.id).filter((id) => !seen.has(id)) : [];
      ring(
        near.slice(0, nearLimit),
        periphery.length ? 0.38 : second.length ? 0.59 : 0.86,
        -Math.PI / 2,
      );
      ring(second, periphery.length ? 0.71 : 1, -Math.PI / 2 + 0.38);
      ring(periphery, 1, -Math.PI / 2 + 0.14);
      const distance = new Map([
        [selected, 0],
        ...near.map((id) => [id, 1]),
        ...far.map((id) => [id, 2]),
      ]);
      const edges = svg('g', { 'aria-hidden': true });
      const drawnEdges = new Set(),
        wires = [];
      for (const src of positions.keys())
        for (const target of out.get(src)) {
          const key = JSON.stringify([src, target].sort());
          if (!positions.has(target) || drawnEdges.has(key)) continue;
          drawnEdges.add(key);
          const direct = src === selected || target === selected;
          const edge = svg('path', { class: 'cg-edge' + (direct ? ' cg-direct' : '') });
          edges.append(edge);
          const from = distance.get(src),
            to = distance.get(target);
          let signal;
          if (Number.isInteger(from) && Number.isInteger(to) && Math.abs(from - to) === 1) {
            signal = svg('path', {
              pathLength: 100,
              class: 'cg-signal cg-step-' + Math.min(from, to),
            });
            edges.append(signal);
          }
          wires.push({
            src,
            target,
            edge,
            signal,
            reversed: from > to,
            bend: direct ? 0.05 : 0.13,
          });
        }
      world.append(edges);
      const nodes = [],
        labelLayer = svg('g', { class: 'cg-labels', 'aria-hidden': true });
      for (const [id, p] of positions) {
        const r = records.get(id),
          active = id === selected,
          role = roleOf(r);
        const node = svg('g', {
          class: 'cg-node cg-' + role + (active ? ' cg-current' : ''),
          role: 'button',
          tabindex: '0',
          'aria-pressed': String(active),
          'aria-label': (r.title || id) + ', ' + roles[role],
        });
        const core = svg('g', { class: 'cg-core cg-hop-' + distance.get(id) });
        core.append(svg('circle', { class: 'cg-halo', r: active ? 17 : 10 }), glyph(role));
        node.append(
          svg('title', {}, r.title || id),
          svg('circle', { class: 'cg-hit', r: mobile ? 22 : 18 }),
          core,
        );
        node.addEventListener('click', () => {
          if (!skipClick) choose(id, false);
        });
        node.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            choose(id, true);
          }
        });
        world.append(node);
        const max = active ? (mobile ? 27 : 42) : mobile ? 17 : 24,
          title = r.title || id;
        const name = title.length > max ? title.slice(0, max - 1).trimEnd() + '…' : title;
        const label = svg(
          'text',
          { class: 'cg-label' + (active ? ' cg-label-center' : ''), 'text-anchor': 'middle' },
          name,
        );
        labelLayer.append(label);
        nodes.push({
          id,
          p,
          node,
          core,
          label,
          active,
          from: lastPositions.get(id),
          x: p.x,
          y: p.y,
          depth: 0,
          w: 0,
        });
      }
      world.append(labelLayer);
      for (const n of nodes)
        n.w = n.label.getComputedTextLength() || n.label.textContent.length * 7;
      const byId = new Map(nodes.map((n) => [n.id, n]));
      const start = performance.now(),
        smooth = travel && running && !isReduced();
      const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
      const intersects = (a, b) => a.x < b.r && a.r > b.x && a.y < b.b && a.b > b.y;
      const fixed = (v) => v.toFixed(2);
      const minimumGap = mobile ? 43 : 35;
      scene = (time) => {
        const progress = smooth ? clamp((time - start) / 520, 0, 1) : 1;
        traveling = progress < 1;
        const tween = 1 - Math.pow(1 - progress, 3);
        const pitch = 0.16 * Math.cos(yaw * 0.77),
          ca = Math.cos(yaw),
          sa = Math.sin(yaw);
        const cp = Math.cos(pitch),
          sp = Math.sin(pitch);
        for (const n of nodes) {
          n.x = n.p.x;
          n.y = n.p.y;
          n.depth = 0;
          if (orbiting && !n.active) {
            const x = (n.p.x - center.x) / rx,
              y = (n.p.y - center.y) / ry,
              z = n.p.depth;
            const side = x * ca + z * sa,
              front = -x * sa + z * ca;
            n.depth = front * cp - y * sp;
            const perspective = 2.9 / (3.12 - n.depth * 0.4);
            n.x = center.x + side * rx * perspective;
            n.y = center.y + (y * cp + front * sp) * ry * perspective;
          }
        }
        // A short screen-space relaxation keeps projected hit targets apart at each angle.
        // The selected star anchors the camera and all wires follow their actual endpoints.
        for (let pass = 0; orbiting && pass < 7; pass++) {
          let clear = true;
          for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            for (let j = i + 1; j < nodes.length; j++) {
              const b = nodes[j],
                dx = b.x - a.x,
                dy = b.y - a.y;
              const d = Math.hypot(dx, dy);
              if (d >= minimumGap) continue;
              clear = false;
              const correction = (minimumGap - d) / (a.active || b.active ? 1 : 2);
              const ux = d > 0.001 ? dx / d : 0.7,
                uy = d > 0.001 ? dy / d : 0.7;
              if (!a.active) {
                a.x -= correction * ux;
                a.y -= correction * uy;
              }
              if (!b.active) {
                b.x += correction * ux;
                b.y += correction * uy;
              }
            }
          }
          for (const n of nodes) {
            n.x = clamp(n.x, 23, width - 23);
            n.y = clamp(n.y, 25, height - 30);
          }
          if (clear) break;
        }
        for (const n of nodes) {
          if (traveling && n.from) {
            n.x = n.from.x + (n.x - n.from.x) * tween;
            n.y = n.from.y + (n.y - n.from.y) * tween;
          }
          const size = orbiting && !n.active ? clamp(0.94 + n.depth * 0.16, 0.77, 1.13) : 1;
          n.node.setAttribute('transform', 'translate(' + fixed(n.x) + ' ' + fixed(n.y) + ')');
          n.core.style.setProperty('--cg-depth', size.toFixed(3));
          lastPositions.set(n.id, { x: n.x, y: n.y });
        }
        for (const w of wires) {
          const a = byId.get(w.src),
            b = byId.get(w.target);
          const cx = (a.x + b.x) / 2 - (b.y - a.y) * w.bend,
            cy = (a.y + b.y) / 2 + (b.x - a.x) * w.bend;
          const curve = ' Q' + fixed(cx) + ',' + fixed(cy) + ' ';
          const ap = fixed(a.x) + ',' + fixed(a.y),
            bp = fixed(b.x) + ',' + fixed(b.y),
            path = 'M' + ap + curve + bp;
          w.edge.setAttribute('d', path);
          if (w.signal) w.signal.setAttribute('d', w.reversed ? 'M' + bp + curve + ap : path);
        }
        const covered = nodes.map((n) => ({ x: n.x - 11, y: n.y - 11, r: n.x + 11, b: n.y + 11 })),
          labels = [];
        for (const n of nodes) {
          const x = clamp(n.x, 7 + n.w / 2, width - 7 - n.w / 2);
          const ySteps = n.active ? [30, -22] : [26, -18];
          let chosen;
          for (const delta of ySteps) {
            const y = clamp(n.y + delta, 15, height - 5);
            const box = { x: x - n.w / 2 - 3, y: y - 13, r: x + n.w / 2 + 3, b: y + 3 };
            if (
              !labels.some((b) => intersects(box, b)) &&
              !covered.some((b) => intersects(box, b))
            ) {
              chosen = { y, box };
              break;
            }
          }
          if (!chosen && n.active) {
            const y = clamp(n.y + 30, 15, height - 5);
            chosen = { y, box: { x: x - n.w / 2 - 3, y: y - 13, r: x + n.w / 2 + 3, b: y + 3 } };
          }
          n.label.style.display = chosen ? '' : 'none';
          if (chosen) {
            labels.push(chosen.box);
            n.label.setAttribute('x', fixed(x));
            n.label.setAttribute('y', fixed(chosen.y));
          }
        }
      };
      scene(start);
      schedule();
    }

    filter.addEventListener('change', () => {
      buildList();
      choose(selected, false);
    });
    picker.addEventListener('change', () => choose(picker.value, false));
    motion.addEventListener('click', () => {
      running = !running;
      cancelFrame();
      updateControls();
      if (!running && traveling) draw();
      else schedule();
    });
    orbit.addEventListener('click', () => {
      orbiting = !orbiting;
      holding = false;
      cancelFrame();
      updateControls();
      draw(true);
    });
    extent.addEventListener('click', () => {
      whole = !whole;
      panX = 0;
      panY = 0;
      updateControls();
      draw(true);
    });
    minus.addEventListener('click', () => setZoom(zoom / 1.25));
    plus.addEventListener('click', () => setZoom(zoom * 1.25));
    reset.addEventListener('click', () => {
      panX = 0;
      panY = 0;
      setZoom(1);
    });
    diagram.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, originX: panX, originY: panY };
      skipClick = false;
    });
    diagram.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) {
        if (e.pointerType === 'mouse' && !diagram.contains(document.activeElement)) {
          const overNode = Boolean(e.target.closest('.cg-node'));
          if (holding !== overNode) setHolding(overNode);
        }
        return;
      }
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!skipClick && Math.hypot(dx, dy) < 5) return;
      skipClick = true;
      diagram.setPointerCapture(e.pointerId);
      panX = drag.originX + dx;
      panY = drag.originY + dy;
      updateView();
    });
    const endDrag = () => {
      drag = null;
      previousFrame = 0;
      schedule();
    };
    diagram.addEventListener('pointerup', endDrag);
    diagram.addEventListener('pointercancel', endDrag);
    diagram.addEventListener('pointerleave', () => {
      if (!skipClick) drag = null;
    });
    // A star stays put while a reader points at it or navigates its label by keyboard.
    diagram.addEventListener('pointerover', (e) => {
      if (e.pointerType === 'mouse' && e.target.closest('.cg-node')) setHolding(true);
    });
    diagram.addEventListener('pointerout', (e) => {
      if (e.pointerType === 'mouse' && !e.relatedTarget?.closest?.('.cg-node')) setHolding(false);
    });
    diagram.addEventListener('focusin', () => setHolding(true));
    diagram.addEventListener('focusout', (e) => {
      if (!diagram.contains(e.relatedTarget)) setHolding(false);
    });
    function visibilityChange() {
      if (document.hidden) cancelFrame();
      else schedule();
    }
    document.addEventListener('visibilitychange', visibilityChange);
    reduced.addEventListener('change', motionPreference);
    updateControls();
    buildList();
    draw();
    inspect();
    const observer = new ResizeObserver(() => {
      if (!shell.isConnected) {
        dispose();
        return;
      }
      if (Math.round(stage.clientWidth) !== previousWidth && stage.clientWidth) draw();
    });
    observer.observe(stage);
    const visibility = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) schedule();
      else cancelFrame();
    });
    visibility.observe(stage);
    const dispose = () => {
      disposed = true;
      cancelFrame();
      observer.disconnect();
      visibility.disconnect();
      document.removeEventListener('visibilitychange', visibilityChange);
      reduced.removeEventListener('change', motionPreference);
      if (mounted.get(root) === dispose) mounted.delete(root);
    };
    mounted.set(root, dispose);
    return dispose;
  }
  window.CreatureGraphs = { mount };
})();
