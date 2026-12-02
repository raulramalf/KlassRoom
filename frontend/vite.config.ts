import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Puerto fijo (1420) para que Tauri pueda apuntar al dev server.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:8080',
      '/ws': { target: 'ws://localhost:8080', ws: true },
    },
  },
})
