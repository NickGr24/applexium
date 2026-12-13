import react from '@vitejs/plugin-react'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

/**
 * Dev-only playground for the redesign concepts (2026-12). Nothing here is
 * part of the production build: `npm run build` never looks at `concepts/`,
 * and none of these pages are in src/site/pages.json.
 *
 *   npm run concepts   →  http://localhost:5180/
 */
const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  root,
  publicDir: resolve(root, '../public'),
  plugins: [react()],
  server: { port: 5180, strictPort: true, fs: { strict: false } },
  build: {
    outDir: resolve(root, '../dist-concepts'),
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: resolve(root, 'index.html'),
        atrium: resolve(root, 'atrium/index.html'),
        colonada: resolve(root, 'colonada/index.html'),
        galerie: resolve(root, 'galerie/index.html'),
        lumina: resolve(root, 'lumina/index.html'),
        fir: resolve(root, 'fir/index.html'),
        semnal: resolve(root, 'semnal/index.html'),
      },
    },
  },
})
