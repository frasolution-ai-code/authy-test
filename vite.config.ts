import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Relative asset URLs let the built app run from any subdirectory, including
  // GitHub Pages project sites or a plain file server.
  base: './',
  plugins: [react()],
})
