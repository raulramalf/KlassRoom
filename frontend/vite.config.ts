import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Puerto fijo (5173) para que Tauri pueda apuntar al dev server.
// 127.0.0.1 en vez de localhost: en Windows Node resuelve localhost a IPv6 (::1) y el backend
// escucha en IPv4, lo que provoca un 500 en el proxy de Vite.
export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://127.0.0.1:8080',
      '/ws': { target: 'ws://127.0.0.1:8080', ws: true },
    },
  },
})
