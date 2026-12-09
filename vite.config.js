import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${process.env.BURDA_API_PORT || 3001}`,
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        contact: resolve(root, 'contact.html'),
        fleet: resolve(root, 'fleet.html'),
        about: resolve(root, 'about.html'),
        register: resolve(root, 'register.html'),
        login: resolve(root, 'login.html'),
      },
    },
  },
})
