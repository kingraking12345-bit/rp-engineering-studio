import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // relative asset paths so the built site works from any sub-path (GitHub Pages serves a project at /<repository-name>/)
  base: './',
  // manifold-3d is an Emscripten module that locates its own .wasm; pre-bundling would break that lookup.
  optimizeDeps: { exclude: ['manifold-3d'] },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
});
