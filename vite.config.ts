import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/** Arons Insel: eine App, ein Build nach dist/. */
export default defineConfig({
  base: './',
  plugins: [
    react(),
  ],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: { host: false, open: false },
})
