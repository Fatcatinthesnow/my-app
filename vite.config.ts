import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // The Cynthia tab's chunk holds Pokémon Showdown's whole simulator and its data (about 1.1 MB
    // gzipped). It's loaded only when that tab opens, so the size is expected; the main app stays small.
    chunkSizeWarningLimit: 7000,
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
