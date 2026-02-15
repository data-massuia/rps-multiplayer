import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/rps-multiplayer/',
  server: {
    // Proxy API requests to the Express backend during development
    // This avoids CORS issues in dev mode
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
})
