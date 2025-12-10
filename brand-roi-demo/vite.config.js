import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      'Accept-Ranges': 'bytes'
    }
  },
  build: {
    assetsInlineLimit: 0 // Don't inline large assets like videos
  }
})
