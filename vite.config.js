import { defineConfig } from 'vite';
import os from 'node:os';
import path from 'node:path';

export default defineConfig({
  // Keep Vite's cache outside OneDrive: syncing locks its temp files and crashes the dev server.
  cacheDir: path.join(os.tmpdir(), 'shanvi-portfolio-vite'),
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(import.meta.dirname, 'index.html'),
        project: path.resolve(import.meta.dirname, 'project.html'),
      },
    },
  },
});
