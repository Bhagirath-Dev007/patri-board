import netlify from '@netlify/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Runs the Node function and Blobs storage locally. Edge Functions are unused, and their emulator can crash dev.
  // Redirects and static files are left to Vite: the plugin would serve an old build from dist.
  plugins: [react(), tailwindcss(), ...(process.env.VITEST ? [] : [netlify({ edgeFunctions: { enabled: false }, redirects: { enabled: false }, staticFiles: { enabled: false } })])],
})
