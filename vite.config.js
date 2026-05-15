import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// Remplacez 'page_web_lead' par le nom exact de votre repo GitHub
export default defineConfig({
  base: '/page_web_lead/',
  plugins: [react()],
})
