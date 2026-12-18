import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Deployable site. Static files only, so it can be uploaded to Cloudflare as is.
    outDir: 'out',
    emptyOutDir: true,
  },
})
