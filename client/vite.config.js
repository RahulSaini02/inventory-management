import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3000,
    // The API only allows this origin, so fail loudly instead of moving to another port
    strictPort: true
  }
})
