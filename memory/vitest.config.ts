import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Tests use synthetic records. Keep scheduled filesystem outputs disabled.
    env: { FORGEFRAME_EDGE_SNAPSHOTS: '0', FORGEFRAME_DREAM_CURRICULUM: '0' },
    include: ['src/**/*.test.ts'],
  },
});
