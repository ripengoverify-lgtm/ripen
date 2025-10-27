import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/back': {
        // IMPORTANT: If your XAMPP Apache runs on port 80, use this (default):
        target: 'https://harvesttogo.is-great.org/back',
        // If Apache runs on port 8080 or other, uncomment and update this instead:
        // target: 'https://harvesttogo.is-great.org:8080/back',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/back/, '')
      }
    }
  }
})
