/* Offline counterpart of the facet sky. Original: ForgeFrame 08abcdc,
   packages/server/src/http.ts:1461–1576. The eight questions overlap. The
   original used corpus embeddings and reclustered groups of at least 34.
   This edition uses a small topic vocabulary, co-occurring tags, booking
   references and linked records. It computes no embeddings. */
(() => {
  'use strict';

  const topics = {
    rail: /\bamtrak|seat |seats |train |quiet car|eticket|rail fare|carriage|demo amt/,
    friday:
      /friday travel|friday trips|cover a launch|handoff|install window|install request|meeting|time window|train buffer|gate access/,
    pilot: /bell yard|warm restart|firmware|pilot|bench work|display|busy line|board revision/,
    fabrication: /fabrication|purchase order|plover|enclosure|coating|vendor drawing|demo po/,
    heat: /heat pump|household|upstairs|service visit|work order|thermostat|demo hvac/,
    money: /deposit|receipt|ledger|income|expense|invoice|paid|payment/,
    family: /family|parents|supper|shared trip|household calendar|jo’s|jo s/,
    friends: /friends|rehearsal|dinner with ari|electrician|sunday invitation/,
    timer: /timer|chime|repair caf|softer cap|prototype|kitchen timer/,
    map: /map|printing|pencil key|folded proof|handout|fold line|paper|grid square/,
    recorder:
      /recorder|field kit|microphone|shore|recording|listening room|instrument check|wind|missing observations/,
    privacy: /private|permission|nesting|sharing rule|public handout|family boundary/,
    preference:
      /preference|profile|quiet car|early riser|friday trips|human review|correction|whose preference/,
  };
  const topicNames = Object.keys(topics);
  // Each grouping has a readable title and the topics that lend it evidence.
  const groups = {
    seats: ['Amtrak and seat changes', 'rail'],
    friday: ['Friday travel', 'friday'],
    preference: ['Preferences and their exceptions', 'preference'],
    people: ['Jo, Ari and their invitations', 'family friends'],
    bench: ['Bell Yard and the bench', 'pilot'],
    order: ['Plover Metal and the enclosure order', 'fabrication'],
    studio: ['Bell Yard and the studio workbench', 'pilot fabrication timer'],
    timer: ['The kitchen timer', 'timer'],
    home: ['Home repair and the heat pump', 'heat'],
    ledger: ['Deposits, fees and receipts', 'money'],
    accounts: ['Two deposits, separate accounts', 'money heat fabrication'],
    friends: ['Ari and the rehearsal room', 'friends'],
    family: ['Dinner with Jo’s family', 'family'],
    proof: ['The printed shore map', 'map'],
    sound: ['The listening shore', 'recorder'],
    shore: ['The shore map and field kit', 'map recorder'],
    privacy: ['What the field book keeps private', 'privacy'],
  };
  // Match a record to more than one question when its own evidence warrants it.
  const facets = [
    [
      'identity',
      'WHO I AM',
      ['trait', 'reflection', 'principle'],
      /preference|profile|my voice|my own|solo travel|sharing rule/,
      'seats friday preference privacy shore',
    ],
    [
      'making',
      'WHAT I MAKE',
      ['research'],
      /prototype|pilot|firmware|fabrication|printing|sound map|bench|drawing|instrument checks/,
      'bench order timer proof sound',
    ],
    [
      'decisions',
      'WHAT I DECIDED',
      ['lesson', 'principle'],
      /human review|decision|accepted|cancelled|amended|seat change|correction|sharing rule/,
      'seats friday accounts privacy shore',
    ],
    [
      'people',
      'WHO I KNOW',
      [],
      /family|friends|\bari\b|\bjo\b|\binez\b|\bdev\b|volunteer|listening room|partner/,
      'family friends bench seats shore',
    ],
    [
      'events',
      'WHAT HAPPENED',
      ['event', 'receipt', 'email', 'note'],
      /booking|payment|received|test|check.in/,
      'seats studio home people shore',
    ],
    [
      'wants',
      'WHAT I WANT',
      ['task', 'question'],
      /request|invitation|intention|needs reply|to do|reaching toward/,
      'friday seats timer people shore',
    ],
    [
      'fears',
      'WHAT I FEAR',
      [],
      /uncertain|unresolved|fault|contra|failed|fails|warm restart|withhold|possible duplicate|missing observations|risk|privacy|private field|unknown|tentative/,
      'bench friday accounts privacy shore',
    ],
    [
      'campaign',
      'THE CAMPAIGN',
      [],
      /studio|pilot|customer|vendor|fabrication|workbench|prototype|firmware|purchase order/,
      'bench order friday timer ledger',
    ],
  ];
  const normalize = (s) =>
    String(s ?? '')
      .normalize('NFKD')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  const vector = () => Array(topicNames.length).fill(0);
  function add(target, source, weight) {
    for (let i = 0; i < target.length; i++) target[i] += source[i] * weight;
  }

  function features(record) {
    const tags = (record.tags ?? []).map(normalize).filter(Boolean);
    const refs = (record.references ?? []).map(normalize).filter(Boolean);
    const title = normalize(record.title),
      body = normalize(record.body),
      origin = normalize(record.provenance);
    const direct = topicNames.map((name) => {
      const regex = topics[name];
      return (
        tags.reduce((v, t) => v + (regex.test(t + ' ') ? 4 : 0), 0) +
        (regex.test(title + ' ') ? 3 : 0) +
        (regex.test(body + ' ') ? 1 : 0) +
        (regex.test(refs.join(' ') + ' ') ? 5 : 0)
      );
    });
    return {
      record,
      direct,
      terms: [title, ...tags, origin, normalize(record.status)].join(' '),
      tokens: [...new Set([...tags.map((t) => 'tag:' + t), ...refs.map((r) => 'ref:' + r)])],
      neighbors: new Set(),
    };
  }

  function build(records) {
    const rows = new Map();
    for (const record of records) {
      if (record?.id && !rows.has(record.id)) rows.set(record.id, features(record));
    }
    // Aggregate vectors by term once. This avoids comparing each memory with every other memory.
    const shared = new Map();
    for (const row of rows.values()) {
      for (const token of row.tokens) {
        if (!shared.has(token)) shared.set(token, { sum: vector(), count: 0 });
        const pool = shared.get(token);
        add(pool.sum, row.direct, 1);
        pool.count++;
      }
      for (const id of row.record.links ?? []) {
        if (id === row.record.id || !rows.has(id)) continue;
        row.neighbors.add(id);
        rows.get(id).neighbors.add(row.record.id);
      }
    }
    const result = facets.map(([id, title, , , choices]) => ({
      id,
      title,
      ids: [],
      groups: choices.split(' ').map((k) => ({ id: k, title: groups[k][0], ids: [] })),
    }));
    for (const row of rows.values()) {
      const score = row.direct.slice();
      for (const token of row.tokens) {
        const pool = shared.get(token);
        if (pool.count < 2) continue;
        const weight =
          (token.startsWith('ref:') ? 0.7 : 0.3) /
          ((pool.count - 1) * Math.sqrt(row.tokens.length || 1));
        // Leave this record out of its neighborhood to avoid counting its own tags twice.
        for (let i = 0; i < score.length; i++) score[i] += (pool.sum[i] - row.direct[i]) * weight;
      }
      for (const id of row.neighbors) add(score, rows.get(id).direct, 0.45 / row.neighbors.size);
      const memberships = facets.map(
        ([, , kinds, re]) => kinds.includes(row.record.kind) || re.test(row.terms),
      );
      if (!memberships.some(Boolean)) memberships[4] = true;
      for (let f = 0; f < facets.length; f++) {
        if (!memberships[f]) continue;
        const facet = result[f];
        facet.ids.push(row.record.id);
        let best = null,
          top = 0;
        for (const group of facet.groups) {
          if (group.id === 'remaining') continue;
          const weight = Math.max(
            ...groups[group.id][1].split(' ').map((t) => score[topicNames.indexOf(t)]),
          );
          if (weight > top) {
            top = weight;
            best = group;
          }
        }
        if (!best) {
          best = facet.groups.find((g) => g.id === 'remaining');
          if (!best) {
            best = { id: 'remaining', title: 'Other entries in the archive', ids: [] };
            facet.groups.push(best);
          }
        }
        best.ids.push(row.record.id);
      }
    }
    for (const facet of result) facet.groups = facet.groups.filter((g) => g.ids.length);
    return {
      facets: result,
      method: 'Offline topic grouping from tags, references and linked records.',
      source: {
        revision: '08abcdc',
        file: 'packages/server/src/http.ts',
        start: 1461,
        end: 1576,
        originalSubdivisionMinimum: 34,
      },
    };
  }
  window.CreatureAtlas = { build };
})();
