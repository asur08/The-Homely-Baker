import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

// next/image imports images as { src, width, height }; do the same in tests.
const staticImages = {
  name: 'static-images',
  enforce: 'pre' as const,
  load(id: string) {
    if (!/\.(png|jpe?g|webp)$/.test(id)) return null;
    return `export default { src: ${JSON.stringify(id)}, width: 780, height: 1560 };`;
  },
};

export default defineConfig({
  plugins: [staticImages, react()],
  resolve: {
    alias: {
      '@': rootDir,
      'server-only': path.join(rootDir, 'tests/stubs/server-only.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
