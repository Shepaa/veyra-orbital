import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { devApi } from './server/dev-api-plugin.js'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  build: {
    // The lazily-loaded 3D chunk (three.js + R3F) is ~245 kB gzipped by itself; it never blocks
    // first paint, so the default 500 kB warning is noise for it.
    chunkSizeWarningLimit: 1000,
    // 404.html is the same app; Vercel serves it (with a 404 status) for paths it doesn't know.
    rolldownOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        notFound: fileURLToPath(new URL('./404.html', import.meta.url)),
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
})
