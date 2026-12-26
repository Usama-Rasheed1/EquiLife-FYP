import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Building while the dev server runs would otherwise crash it on Windows
  server: { watch: { ignored: ['**/dist/**'] } },
})
