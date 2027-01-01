import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import electron from 'vite-plugin-electron';
import renderer from 'vite-plugin-electron-renderer';

// https://vite.dev/config/
export default defineConfig({
  // The browser extension is a separate npm project: only the app is pre-bundled, so a fresh
  // clone without its dependencies does not fail the dependency scan.
  optimizeDeps: { entries: ['index.html'] },
  plugins: [
    react(), 
    tailwindcss(),
    electron([
      {
        entry: 'electron/main.dev.ts',
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              external: ['better-sqlite3', '@xenova/transformers', 'sharp', 'systeminformation', 'adm-zip', 'electron', 'tree-kill', '@google/genai'],
              output: {
                entryFileNames: '[name].mjs',
                format: 'esm',
              }
            },
          },
        },
      },
      {
        entry: 'electron/preload.ts',
        onstart(options) {
          if (options.startup) {
            // Some editors, extensions and AI coding tools set ELECTRON_RUN_AS_NODE for the
            // processes they start, and this plugin passes the environment through to the
            // spawned Electron, so it would start as plain Node and fail its first `electron`
            // import (ESM). `scripts/test-db.mjs` sets this on purpose for its own child
            // process and is unaffected since it doesn't go through this plugin.
            delete process.env.ELECTRON_RUN_AS_NODE;
            options.startup();
          } else {
            options.reload();
          }
        },
        vite: {
          build: {
            outDir: 'dist-electron',
            rollupOptions: {
              output: {
                format: 'cjs',
                entryFileNames: '[name].cjs',
                exports: 'none',
              },
              external: ['electron'],
            },
          },
        },
      },
    ]),
    renderer()
  ],
  resolve: {
    alias: {
      '@': '/src',
      '@shared': '/shared',
    },
  },
  server: {
    watch: {
      // The browser extension is a separate build: on Windows, a watched folder cannot be deleted, so watching
      // navigator_extension/dist made every `npm run build:*` of the extension fail with EPERM while `npm run dev` ran.
      ignored: ['**/navigator_extension/**', '**/out/**'],
    },
  },
})
