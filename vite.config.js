import { defineConfig } from 'vite';
import os from 'node:os';
import path from 'node:path';

export default defineConfig({
  // Keep Vite's cache outside OneDrive: syncing locks its temp files and crashes the dev server.
  cacheDir: path.join(os.tmpdir(), 'shanvi-portfolio-vite'),
});
