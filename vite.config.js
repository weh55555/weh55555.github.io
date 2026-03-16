import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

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
    extensions: ['.js', '.vue', '.json'] // 自动解析的扩展名
  },
  server: {
    host: '0.0.0.0', // 允许所有 IP 访问
    port: 8083,      // 端口（默认 5173，可自定义）
    strictPort: false // 如果端口被占用，自动使用可用端口
  },
  base: "/E10BizWeb/threejs/", // 设置为相对路径
  build:{
    outDir: 'dist',
      assetsDir: 'assets', // 静态资源存放目录
      rollupOptions: {
          output: {
              manualChunks: undefined // 避免分包路径异常
          }
      },
      preload: false // 禁用预加载（避免 Tomcat 解析异常）
  },
})
