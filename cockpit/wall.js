/* Offline wall. Coordinates are a composition of the field week. Only record links become filaments. */
(function () {
  'use strict';
  const mounts = new WeakMap();
  const colors = {
    amber: [243, 185, 102],
    rose: [226, 145, 160],
    lilac: [180, 151, 225],
    olive: [166, 181, 113],
    bone: [221, 216, 174],
    blue: [141, 169, 207],
  };
  // x, y, depth, palette. Positions are illustrative, independent of epistemic strength.
  const atlas = {
    'recorder-note': [0.23, 0.31, 0.59, 'lilac'],
    'tap-task': [0.1, 0.27, 0.12, 'lilac'],
    'first-tap': [0.29, 0.16, -0.18, 'blue'],
    'return-visit': [0.46, 0.12, 0.24, 'blue'],
    reflection: [0.49, 0.28, 0.86, 'lilac'],
    'map-note': [0.43, 0.56, 0.63, 'amber'],
    'print-proof': [0.25, 0.65, 0.24, 'amber'],
    'key-trial': [0.38, 0.71, 0.67, 'amber'],
    'second-key': [0.56, 0.72, 0.12, 'bone'],
    dream: [0.53, 0.42, 0.9, 'rose'],
    'kept-pair': [0.62, 0.56, 0.68, 'amber'],
    'print-quote': [0.19, 0.54, -0.25, 'amber'],
    'proof-receipt': [0.12, 0.64, -0.6, 'amber'],
    'room-booking': [0.4, 0.84, -0.35, 'olive'],
    'reading-fee': [0.33, 0.93, -0.71, 'olive'],
    'cells-receipt': [0.47, 0.92, -0.5, 'bone'],
    'nest-rule': [0.65, 0.79, 0.24, 'olive'],
    'private-mark': [0.76, 0.89, -0.45, 'olive'],
    'public-caption': [0.73, 0.7, -0.21, 'olive'],
    'handout-reply': [0.84, 0.76, -0.62, 'olive'],
    'first-visit': [0.72, 0.48, 0.11, 'rose'],
    'wire-note': [0.71, 0.32, 0.43, 'rose'],
    'wind-dream': [0.74, 0.17, 0.73, 'lilac'],
    'wind-note': [0.84, 0.23, 0.24, 'lilac'],
    'second-visit': [0.87, 0.36, 0.58, 'rose'],
    'dawn-trait': [0.81, 0.48, 0.93, 'rose'],
    'corrected-trait': [0.92, 0.54, 0.65, 'bone'],
    'key-hours': [0.86, 0.61, -0.4, 'rose'],
    'key-lesson': [0.96, 0.39, -0.53, 'rose'],
  };
  const chapters = [
    'handoff-decision',
    'pilot-window',
    'friday-correction',
    'install-dream',
    'dream',
    'kept-pair',
    'deposit-correction',
    'quiet-pilot',
    'wind-dream',
    'mic-return',
    'second-key',
  ];
  const regionMap = {
    studio: [0.46, 0.29, 'amber'],
    home: [0.58, 0.69, 'olive'],
    travel: [0.68, 0.22, 'lilac'],
    people: [0.31, 0.24, 'rose'],
    money: [0.82, 0.59, 'bone'],
    shore: [0.23, 0.63, 'blue'],
    calendar: [0.66, 0.42, 'rose'],
    self: [0.5, 0.48, 'lilac'],
  };
  function regionFor(area) {
    const key = String(area || '').toLowerCase();
    if (/shore|field|coast|sound|weekend/.test(key)) return regionMap.shore;
    if (/studio|work|pilot|product/.test(key)) return regionMap.studio;
    if (/finance|money|ledger|budget/.test(key)) return regionMap.money;
    if (/travel|rail|train/.test(key)) return regionMap.travel;
    if (/friend|people|family|social/.test(key)) return regionMap.people;
    if (/home|house|repair/.test(key)) return regionMap.home;
    if (/calendar|time|commitment/.test(key)) return regionMap.calendar;
    return regionMap.self;
  }
  const rgb = (color, a) => 'rgba(' + color[0] + ',' + color[1] + ',' + color[2] + ',' + a + ')';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const frac = (value) => value - Math.floor(value);
  function hash(text) {
    let n = 2166136261;
    for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
    return n >>> 0;
  }
  function random(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function element(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function anchor(href, text) {
    const a = element('a', '', text);
    a.href = href;
    return a;
  }
  function button(text, fn) {
    const b = element('button', '', text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function glow(ctx, x, y, r, color, alpha) {
    if (r <= 0 || alpha < 0.001) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgb(color, alpha));
    g.addColorStop(0.22, rgb(color, alpha * 0.51));
    g.addColorStop(0.62, rgb(color, alpha * 0.14));
    g.addColorStop(1, rgb(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function point(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // A fixed dust plate, painted once per size. Decorative stars have no paths or hit targets.
  function backdrop(width, height, scale, project) {
    const plate = element('canvas');
    plate.width = Math.round(width * scale);
    plate.height = Math.round(height * scale);
    const ctx = plate.getContext('2d');
    ctx.scale(scale, scale);
    ctx.fillStyle = '#08090e';
    ctx.fillRect(0, 0, width, height);
    const rand = random(117203);
    const band = [
      [0.1, 0.31, 'lilac'],
      [0.28, 0.38, 'lilac'],
      [0.43, 0.49, 'amber'],
      [0.53, 0.45, 'rose'],
      [0.64, 0.45, 'rose'],
      [0.78, 0.34, 'lilac'],
      [0.87, 0.45, 'rose'],
      [0.64, 0.7, 'olive'],
    ];
    // Paint drifting, filamentary clouds on a small plate; high-DPI dust sits above.
    const haze = element('canvas');
    haze.width = Math.max(90, Math.round(width / 3.4));
    haze.height = Math.max(80, Math.round(height / 3.4));
    const hc = haze.getContext('2d'),
      data = hc.createImageData(haze.width, haze.height);
    const lattice = new Float32Array(128 * 128);
    for (let i = 0; i < lattice.length; i++) lattice[i] = rand();
    const smooth = (t) => t * t * (3 - 2 * t);
    function noise(x, y) {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = smooth(x - i),
        v = smooth(y - j);
      const at = (a, b) => lattice[(a & 127) + (b & 127) * 128];
      return (
        (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
        (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
      );
    }
    const knots = band.map(([x, y, c]) => ({ ...project(x, y), c: colors[c] }));
    for (let j = 0; j < haze.height; j++)
      for (let i = 0; i < haze.width; i++) {
        const x = i / haze.width,
          y = j / haze.height,
          nx = x * 7.1,
          ny = y * 5.4,
          warp = noise(nx, ny);
        const coarse = noise(nx * 1.8 + warp * 3, ny * 2.3 - warp * 2);
        const dust = noise(nx * 5 + coarse * 6, ny * 5 - warp * 3);
        const ridge = Math.pow(Math.max(0, 1 - Math.abs(dust - 0.49) * 3.1), 2.7);
        const density =
          (0.12 + 0.9 * ridge) * (0.24 + 0.83 * coarse) * (0.62 + 0.35 * noise(nx * 19, ny * 19));
        let rr = 0,
          gg = 0,
          bb = 0;
        for (const k of knots) {
          const dx = x - k.x / width,
            dy = y - k.y / height;
          const w = Math.exp(-((dx * dx) / 0.016 + (dy * dy) / 0.022)) * 0.41;
          rr += k.c[0] * w;
          gg += k.c[1] * w;
          bb += k.c[2] * w;
        }
        const pos = 4 * (i + j * haze.width);
        data.data[pos] = 8 + rr * density * 0.4;
        data.data[pos + 1] = 9 + gg * density * 0.36;
        data.data[pos + 2] = 15 + bb * density * 0.46;
        data.data[pos + 3] = 255;
      }
    hc.putImageData(data, 0, 0);
    ctx.drawImage(haze, 0, 0, width, height);
    const total = Math.round(clamp((width * height) / 290, 540, 5500));
    for (let i = 0; i < total; i++) {
      const x = rand() * width,
        y = rand() * height,
        rare = rand(),
        r = rare > 0.985 ? 0.85 + rand() * 0.48 : 0.17 + rand() * 0.55;
      const c = rand() > 0.72 ? colors.lilac : rand() > 0.48 ? colors.amber : colors.bone;
      const alpha = 0.14 + Math.pow(rand(), 2) * 0.58;
      point(ctx, x, y, r, rgb(c, alpha));
      if (rare > 0.994) glow(ctx, x, y, 4, c, 0.15);
    }
    // Denser fine dust follows the painted clouds, never a semantic edge.
    for (let i = 0; i < total * 0.75; i++) {
      const k = knots[i % knots.length],
        jitter = () => rand() + rand() + rand() - 1.5;
      const x = k.x + jitter() * width * 0.17,
        y = k.y + jitter() * height * 0.13;
      point(ctx, x, y, 0.15 + rand() * 0.46, rgb(k.c, 0.09 + rand() * 0.38));
    }
    return plate;
  }

  function mount(root, records, options = {}) {
    mounts.get(root)?.();
    const embedded = Boolean(options.embedded);
    const byId = new Map((records || []).filter((r) => r?.id).map((r) => [r.id, r]));
    const wall = element('section', 'cw-wall' + (embedded ? ' cw-embedded' : ''));
    wall.setAttribute('aria-label', 'Memory wall');
    wall.tabIndex = -1;
    root.replaceChildren(wall);
    if (!byId.size) {
      wall.append(element('p', 'cw-empty', 'No records in this collection.'));
      return;
    }
    const canvas = element('canvas', 'cw-canvas');
    canvas.setAttribute('aria-hidden', 'true');
    const nav = element('nav', 'cw-nav');
    nav.setAttribute('aria-label', 'Graph views');
    nav.append(
      embedded ? anchor('#wall', 'Wall display ↗') : anchor('#brain', '← Brain'),
      anchor('#connections', 'Inspect memories'),
    );
    const picker = element('select', 'cw-picker');
    picker.setAttribute('aria-label', 'Choose a record');
    for (const r of byId.values()) picker.add(new Option(r.title || r.id, r.id));
    const pickLabel = element('label', 'cw-pick', 'Records ▾');
    pickLabel.append(picker);
    nav.append(pickLabel);
    const info = element('div', 'cw-info'),
      meta = element('p', 'cw-meta'),
      headline = element('h2', 'cw-title'),
      refs = element('div', 'cw-sources'),
      tools = element('div', 'cw-tools'),
      status = element('p', 'cw-status');
    status.setAttribute('role', 'status');
    info.append(meta, headline, refs);
    wall.append(canvas, nav, info, tools, status);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const seq = chapters.filter((id) => byId.has(id));
    let selected = seq[0] || byId.keys().next().value,
      playing = !reduced.matches,
      focus = false,
      disposed = false,
      visible = true;
    let width = 1,
      height = 1,
      dpr = 1,
      clock = 0,
      elapsed = 1.7,
      raf = 0,
      last = 0,
      plate,
      viewX = 0.5,
      viewY = 0.5,
      zoom = 1;
    const ctx = canvas.getContext('2d'),
      nodes = [],
      nodeById = new Map(),
      regions = new Map();
    const hasAreas = Array.from(byId.values()).some((r) => r.area);
    if (hasAreas)
      for (const record of byId.values()) {
        const area = String(record.area || 'Field notes');
        if (!regions.has(area)) regions.set(area, { name: area, center: regionFor(area), ids: [] });
        regions.get(area).ids.push(record.id);
      }
    for (const region of regions.values()) region.ids.sort((a, b) => hash(a) - hash(b));
    for (const [id, record] of byId) {
      const prescribed = atlas[id];
      const fallback = random(hash(id));
      let [x, y, z, palette] = prescribed || [
        0.34 + fallback() * 0.45,
        0.26 + fallback() * 0.42,
        fallback() - 0.5,
        'bone',
      ];
      const area = String(record.area || 'Field notes');
      if (hasAreas) {
        const region = regions.get(area),
          [cx, cy, tint] = region.center;
        if (prescribed && region.center === regionMap.shore) {
          x = cx + (x - 0.5) * 0.43;
          y = cy + (y - 0.5) * 0.51;
        } else {
          const i = region.ids.indexOf(id),
            radius = Math.sqrt((i + 0.55) / region.ids.length);
          const angle = i * 2.39996 + fallback() * 0.36 + (hash(area) % 19);
          x = cx + 0.143 * radius * Math.cos(angle);
          y = cy + 0.18 * radius * Math.sin(angle);
        }
        palette = tint;
      }
      const node = {
        id,
        record,
        area,
        x,
        y,
        z,
        color: colors[palette],
        seed: hash(id) % 1000,
        sx: 0,
        sy: 0,
        heat: 0,
        degree: 0,
      };
      nodes.push(node);
      nodeById.set(id, node);
    }
    const links = [],
      seen = new Set();
    for (const to of nodes)
      for (const id of to.record.links || []) {
        const from = nodeById.get(id),
          key = JSON.stringify([id, to.id]);
        if (!from || from === to || seen.has(key)) continue;
        seen.add(key);
        from.degree++;
        to.degree++;
        links.push({ from, to, seed: hash(key), curve: null });
      }
    let activeEdges = [],
      waves = [];
    const earlier = [
      'pilot-window',
      'pilot-dry-run',
      'friday-train',
      'family-supper',
      'friday-trait',
      'firmware-hold',
      'pump-quote',
      'studio-invoice',
      'studio-payment',
    ];
    const duration = 15.5,
      period = 7.55;
    function change(id) {
      if (!nodeById.has(id)) return;
      selected = id;
      elapsed = 1.05;
      const record = byId.get(id);
      activeEdges = links.filter((e) => e.to.id === id);
      const outbound = activeEdges.length === 0;
      if (outbound) activeEdges = links.filter((e) => e.from.id === id);
      const layered = [
        'friday-correction',
        'handoff-decision',
        'install-dream',
        'deposit-correction',
      ].includes(id);
      let previous = [];
      if (layered && !outbound) {
        const evidence = {
          'handoff-question': 'pilot-window',
          'pilot-dry-run': 'firmware-hold',
          'family-boundary': 'family-supper',
          'friday-correction': 'friday-train',
          'friday-trait': 'cover-note',
          'friday-train': 'family-supper',
          'deposit-dream': 'studio-payment',
        };
        for (const parent of activeEdges.slice(0, 4)) {
          const cited = links.filter((e) => e.to === parent.from && !activeEdges.includes(e));
          const first =
            cited.find((e) => e.from.id === evidence[parent.from.id]) ||
            cited.find((e) => earlier.includes(e.from.id)) ||
            cited[0];
          if (first && !previous.includes(first)) previous.push(first);
        }
      }
      waves = [
        ...previous.map((edge, i) => ({ edge, delay: i * 0.33 })),
        ...activeEdges.map((edge, i) => ({ edge, delay: (previous.length ? 2.35 : 0) + i * 0.45 })),
      ];
      const sourceIds = activeEdges.slice(0, 4).map((e) => (outbound ? e.to.id : e.from.id));
      meta.textContent =
        'Fictional week  ·  ' + (record.date || '') + '  ·  ' + (record.provenance || record.kind);
      headline.replaceChildren(anchor('#record/' + encodeURIComponent(id), record.title || id));
      refs.replaceChildren();
      if (sourceIds.length)
        refs.append(document.createTextNode(outbound ? 'Cited by  ' : 'Sources  '));
      for (const otherId of sourceIds)
        refs.append(
          anchor('#record/' + encodeURIComponent(otherId), byId.get(otherId).title || otherId),
        );
      picker.value = id;
      if (root.isConnected)
        root.dispatchEvent(
          new CustomEvent('creature:inspect', {
            bubbles: true,
            detail: {
              recordId: id,
              title: record.title,
              body: record.body,
              label: record.provenance || record.kind,
            },
          }),
        );
      if (focus && (!playing || reduced.matches)) camera(true);
      draw();
    }
    function next() {
      const pick = seq.length ? seq : [...byId.keys()];
      change(pick[(pick.indexOf(selected) + 1) % pick.length]);
    }
    function controls() {
      pause.textContent = playing ? 'Pause' : 'Play';
      pause.setAttribute('aria-pressed', String(playing));
      pause.disabled = reduced.matches;
      frame.setAttribute('aria-pressed', String(focus));
      frame.textContent = focus ? 'Unfocus' : 'Focus';
      full.textContent = document.fullscreenElement === wall ? 'Exit fullscreen' : 'Fullscreen';
    }
    function toggle() {
      if (reduced.matches) return;
      playing = !playing;
      last = 0;
      controls();
      if (playing) schedule();
      else stop();
    }
    function toggleFocus() {
      focus = !focus;
      controls();
      if (!playing || reduced.matches) {
        camera(true);
        draw();
      } else schedule();
    }
    async function screen() {
      try {
        if (document.fullscreenElement === wall) await document.exitFullscreen();
        else if (wall.requestFullscreen) await wall.requestFullscreen();
        else if (embedded) location.hash = 'wall';
      } catch {
        status.textContent = 'Fullscreen is unavailable. The wall remains open.';
      }
      controls();
    }
    const pause = button('Pause', toggle),
      advance = button('Next', next),
      frame = button('Focus', toggleFocus),
      full = button('Fullscreen', screen);
    pause.title = 'Pause or resume the wall';
    advance.title = 'Next record';
    frame.title = 'Frame the selected record and its sources';
    tools.append(pause, advance, frame);
    if (wall.requestFullscreen || embedded) tools.append(full);
    picker.addEventListener('change', () => change(picker.value));
    function base(x, y) {
      const portrait = width < height * 0.9;
      if (portrait) {
        // In portrait the shoreline runs from lower left to upper right.
        return { x: width * (0.03 + 0.94 * x), y: height * (0.23 + 0.48 * (y - 0.17 * x)) };
      }
      return { x: width * (0.035 + 0.925 * x), y: height * (0.075 + 0.75 * y) };
    }
    function camera(snap = false) {
      const r = nodeById.get(selected),
        others = activeEdges.slice(0, 3).map((e) => (e.to.id === selected ? e.from : e.to));
      const mean = (key) => others.reduce((s, n) => s + n[key], r[key] * 2) / (others.length + 2);
      const tx = focus ? mean('x') : 0.5,
        ty = focus ? mean('y') : 0.5,
        tz = focus ? 1.5 : 1;
      const amt = snap ? 1 : 0.07;
      viewX += (tx - viewX) * amt;
      viewY += (ty - viewY) * amt;
      zoom += (tz - zoom) * amt;
    }
    function positions() {
      const target = base(viewX, viewY),
        mid = base(0.5, 0.5);
      for (const n of nodes) {
        const drift = clock * 0.06;
        const dx =
          (Math.sin(drift + n.x * 1.7) * 0.013 + Math.cos(drift * 0.65 + n.y) * 0.006) * n.z;
        const dy = Math.cos(drift * 0.83 + n.y * 2.2) * 0.01 * n.z;
        const p = base(n.x + dx, n.y + dy);
        n.sx = mid.x + (p.x - target.x) * zoom;
        n.sy = mid.y + (p.y - target.y) * zoom;
        n.heat = 0;
      }
    }
    function filament(edge) {
      const a = edge.from,
        b = edge.to,
        dx = b.sx - a.sx,
        dy = b.sy - a.sy;
      const k = ((edge.seed % 201) / 200 - 0.5) * 0.42;
      return {
        a,
        b,
        x1: a.sx + dx * 0.33 - dy * k,
        y1: a.sy + dy * 0.33 + dx * k,
        x2: a.sx + dx * 0.69 + dy * k * 0.48,
        y2: a.sy + dy * 0.69 - dx * k * 0.48,
      };
    }
    function position(c, t) {
      const u = 1 - t;
      return {
        x: u * u * u * c.a.sx + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.b.sx,
        y: u * u * u * c.a.sy + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.b.sy,
      };
    }
    function wire(c, color, w) {
      ctx.beginPath();
      ctx.moveTo(c.a.sx, c.a.sy);
      ctx.bezierCurveTo(c.x1, c.y1, c.x2, c.y2, c.b.sx, c.b.sy);
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke();
    }
    function streak(c, t, color) {
      const tail = 0.23;
      for (let i = 0; i < 11; i++) {
        const a = clamp(t - tail + (tail * i) / 11, 0, 1),
          b = clamp(t - tail + (tail * (i + 1)) / 11, 0, 1);
        if (a === b) continue;
        const start = position(c, a),
          end = position(c, b),
          v = (i + 1) / 11;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.strokeStyle = rgb(color, 0.42 * v);
        ctx.lineWidth = 2.7 + v * 3;
        ctx.stroke();
        ctx.strokeStyle = rgb([255, 239, 207], v * 0.87);
        ctx.lineWidth = 0.7 + v * 0.85;
        ctx.stroke();
      }
      if (t >= 0 && t <= 1) {
        const h = position(c, t);
        glow(ctx, h.x, h.y, 13, color, 0.58);
        point(ctx, h.x, h.y, 1.65, '#fff0d5');
      }
    }
    function draw() {
      if (!plate || !ctx || disposed) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(plate, 0, 0, width, height);
      positions();
      ctx.lineCap = 'round';
      ctx.globalCompositeOperation = 'screen';
      const activeSet = new Set(waves.map((w) => w.edge));
      for (const e of links) {
        e.curve = filament(e);
        const active = activeSet.has(e);
        const ambient = e.from.area === e.to.area ? 0.16 : 0.073;
        const a = active ? 0.69 : ambient + (e.from.z + 1) * 0.035,
          c = e.to.color;
        wire(e.curve, rgb(c, a), active ? 1.2 : 0.74);
        if (active) wire(e.curve, rgb(c, 0.072), 4.6);
      }
      waves.forEach(({ edge: e, delay }) => {
        const phase = frac((elapsed + 0.78 - delay) / period) * period,
          travel = 2.4,
          t = phase / travel;
        if (t <= 1.23) streak(e.curve, t, e.to.color);
        e.from.heat = Math.max(e.from.heat, Math.exp(-phase * 1.5) * 0.77);
        const age = phase >= travel ? phase - travel : phase + period - travel;
        e.to.heat = Math.max(e.to.heat, Math.exp(-age * 1.28));
      });
      for (const n of nodes) {
        const hot = n.id === selected,
          k = hot ? 1 : 0.43 + 0.18 * n.z;
        const r = (hot ? 3.2 : 1.7) + Math.sqrt(n.degree) * 0.52 + n.heat * 2.55;
        const spread = (hot ? 54 : 23) + n.heat * 34;
        glow(ctx, n.sx, n.sy, spread, n.color, k * 0.66 + n.heat * 0.34);
        glow(ctx, n.sx, n.sy, r * 3.4, n.color, 0.48 + n.heat * 0.28);
        point(ctx, n.sx, n.sy, r, n.color === colors.bone ? '#e6ddba' : rgb(n.color, 0.82));
        point(
          ctx,
          n.sx - 0.17 * r,
          n.sy - 0.18 * r,
          Math.max(0.85, r * 0.46),
          hot ? '#fff6e0' : '#e7ddce',
        );
        if (n.heat > 0.28) {
          const ray = 5 + n.heat * 13;
          ctx.beginPath();
          ctx.moveTo(n.sx - ray, n.sy);
          ctx.lineTo(n.sx + ray, n.sy);
          ctx.strokeStyle = rgb(n.color, n.heat * 0.4);
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      if (hasAreas) {
        const occupied = [];
        const priorities = new Map([[nodeById.get(selected).area, 100]]);
        for (const { edge } of waves)
          for (const n of [edge.from, edge.to]) {
            const score = activeEdges.includes(edge) ? 4 : 1;
            priorities.set(n.area, (priorities.get(n.area) || 0) + score);
          }
        const regionOrder = [...regions.values()].sort(
          (a, b) => (priorities.get(b.name) || 0) - (priorities.get(a.name) || 0),
        );
        ctx.font = (width < 580 ? '10px' : '11px') + ' ui-monospace, monospace';
        for (const region of regionOrder) {
          if (region.ids.length < 2) continue;
          const [cx, cy, tint] = region.center,
            p = base(cx, cy - 0.19),
            target = base(viewX, viewY),
            mid = base(0.5, 0.5);
          const label =
            region.name.charAt(0).toUpperCase() + region.name.slice(1) + ' · ' + region.ids.length;
          const sw = ctx.measureText(label).width;
          const lx = clamp(mid.x + (p.x - target.x) * zoom - sw * 0.42, 12, width - sw - 12),
            ly = mid.y + (p.y - target.y) * zoom;
          if (ly < 54 || ly > height * 0.75 || (width < 480 && occupied.length >= 3)) continue;
          if (
            occupied.some((b) => lx < b.x + b.w + 7 && lx + sw > b.x - 7 && Math.abs(ly - b.y) < 18)
          )
            continue;
          occupied.push({ x: lx, y: ly, w: sw });
          ctx.strokeStyle = 'rgba(9,10,15,.76)';
          ctx.lineWidth = 3;
          ctx.strokeText(label, lx, ly);
          ctx.fillStyle = rgb(
            colors[tint],
            region.name === nodeById.get(selected).area ? 0.94 : 0.8,
          );
          ctx.fillText(label, lx, ly);
        }
      }
    }
    function resize() {
      const bounds = wall.getBoundingClientRect();
      const w = Math.round(bounds.width),
        h = Math.round(bounds.height);
      const dpi = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(6000000 / Math.max(1, w * h)),
      );
      if (!w || !h || (w === width && h === height && dpi === dpr && plate)) return;
      width = w;
      height = h;
      dpr = dpi;
      canvas.width = Math.round(w * dpi);
      canvas.height = Math.round(h * dpi);
      plate = backdrop(w, h, dpi, base);
      draw();
    }
    function tick(t) {
      raf = 0;
      if (disposed || !visible || document.hidden || !playing || reduced.matches) return;
      if (!last || t - last >= 1000 / 30) {
        const dt = last ? Math.min(0.13, (t - last) / 1000) : 0;
        last = t;
        clock += dt;
        elapsed += dt;
        if (elapsed >= duration) next();
        camera();
        draw();
      }
      schedule();
    }
    function stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    }
    function schedule() {
      if (!raf && visible && !document.hidden && playing && !disposed && !reduced.matches)
        raf = requestAnimationFrame(tick);
    }
    function visibility() {
      if (document.hidden) stop();
      else schedule();
    }
    function motion(e) {
      playing = !e.matches;
      stop();
      controls();
      draw();
      schedule();
    }
    function fullChange() {
      controls();
      resize();
    }
    function keyboard(e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (embedded && !wall.contains(document.activeElement) && document.fullscreenElement !== wall)
        return;
      if (e.key === 'Escape') {
        if (document.fullscreenElement === wall) {
          e.preventDefault();
          document.exitFullscreen().catch(() => {});
        } else if (!embedded) {
          e.preventDefault();
          location.hash = 'brain';
        }
        return;
      }
      if (['BUTTON', 'A', 'SELECT', 'INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.key === ' ') {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFocus();
      }
    }
    canvas.addEventListener('click', (e) => {
      const b = canvas.getBoundingClientRect(),
        x = e.clientX - b.left,
        y = e.clientY - b.top;
      let nearest = null,
        distance = e.pointerType === 'touch' ? 25 : 18;
      for (const n of nodes) {
        const d = Math.hypot(n.sx - x, n.sy - y);
        if (d < distance) {
          nearest = n;
          distance = d;
        }
      }
      if (nearest) {
        change(nearest.id);
        wall.focus({ preventScroll: true });
      }
    });
    const ro = new ResizeObserver(resize);
    ro.observe(wall);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) schedule();
      else stop();
    });
    io.observe(wall);
    document.addEventListener('visibilitychange', visibility);
    document.addEventListener('fullscreenchange', fullChange);
    document.addEventListener('keydown', keyboard);
    reduced.addEventListener('change', motion);
    controls();
    resize();
    change(selected);
    schedule();
    function cleanup() {
      disposed = true;
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', visibility);
      document.removeEventListener('fullscreenchange', fullChange);
      document.removeEventListener('keydown', keyboard);
      reduced.removeEventListener('change', motion);
      if (document.fullscreenElement === wall) document.exitFullscreen().catch(() => {});
      if (mounts.get(root) === cleanup) mounts.delete(root);
    }
    mounts.set(root, cleanup);
    return cleanup;
  }
  window.CreatureWall = { mount };
})();
