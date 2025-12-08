import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
// import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    host: '0.0.0.0', // 允许所有 IP 访问
    port: 5173,      // 端口（默认 5173，可自定义）
    strictPort: true // 如果端口被占用，直接报错（可选）
  },
  base: "./", // 设置为相对路径
  build:{
    outDir: 'dist',
  },
})
