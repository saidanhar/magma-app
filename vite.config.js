import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      // saat development, panggilan ke /magma diteruskan ke server MAGMA
      // supaya tidak kena masalah CORS
      '/magma': {
        target: 'https://vsi.esdm.go.id',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/magma/, '/data'),
      },
    },
  },
})