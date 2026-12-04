import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { VantResolver } from '@vant/auto-import-resolver'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [
    vue(),
    Components({
      resolvers: [VantResolver()],
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 3020,
    open: true,
    // 首页故事视频同源代理：避免跨域 fetch/Blob 失败导致跳段卡顿
    proxy: {
      '/media-story': {
        target: 'http://media.huihuoai.cn',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/media-story/, ''),
      },
    },
  }
})
