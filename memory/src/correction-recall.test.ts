import { expect, it, vi } from 'vitest';
import { MemoryRetriever } from './retrieval.js';
import { MemoryStore } from './store.js';

// Characterize the October engine on a fresh database. Only the clock is simulated.
it.each([false, true])('replays a corrected travel preference with Hebbian recall %s', async (hebbian) => {
  const store = new MemoryStore({ dbPath: ':memory:' });
  const reader = new MemoryRetriever(store, null, { hebbian });
  const firstHour = Date.UTC(2026, 9, 8);
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(firstHour);
    const claim = store.create({ content: 'Standing preference: Sam takes Friday trips to Bell Yard.' });
    const correction = store.create({ content: 'I covered two launches. Ask me about each new trip.' });
    const ticket = store.create({ content: 'Bell Yard asked for a visit on Friday.' });
    store.supersede(claim.id, correction.id);

    const lookup = async () => {
      const [hit] = await reader.semanticQuery({ text: 'standing', limit: 1 });
      expect(hit.memory.id).toBe(claim.id);
      expect(hit.memory.supersededBy).toBe(correction.id);
      return hit.validity;
    };
    const before = await lookup();
    for (let hour = 1; hour <= 48; hour++) {
      vi.setSystemTime(firstHour + hour * 3_600_000);
      const hits = await reader.semanticQuery({ text: 'Bell', limit: 2 });
      expect(hits.map(hit => hit.memory.id).sort()).toEqual([claim.id, ticket.id].sort());
    }
    const after = await lookup();
    const edgeCount = store.getEdgesByType(claim.id, 'supersedes').length;
    expect(before).toBe(0);
    expect(edgeCount).toBe(hebbian ? 0 : 1);
    expect(after).toBe(hebbian ? 1 : 0);
    console.info(`Hebbian recall ${hebbian ? 'on' : 'off'} | 48 searches | old claim validity ${before} -> ${after} | correction pointer intact`);
  } finally {
    vi.useRealTimers();
    store.close();
  }
});
