import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  // The 'base' property should be removed for Azure deployment
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: globalThis.process?.env.VMS_API_PROXY_TARGET || 'http://127.0.0.1:7071',
        changeOrigin: true,
      },
    },
  },
})
