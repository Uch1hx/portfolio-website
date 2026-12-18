import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Builds everything into ONE dist/index.html (same as your old site),
// so deploying is still "replace index.html". Anything in /public
// (like the game folder) is copied next to it.
export default defineConfig({
  base: './',
  plugins: [react(), viteSingleFile()],
  build: { assetsInlineLimit: 100000000 },
});
