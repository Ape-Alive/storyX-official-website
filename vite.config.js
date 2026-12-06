import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import Components from 'unplugin-vue-components/vite'
import { VantResolver } from '@vant/auto-import-resolver'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const remoteApiTarget =
    env.VITE_DEV_PROXY_TARGET || 'https://api.huihuoai.cn'

  const proxy = {
    // 首页故事视频同源代理：避免跨域 fetch/Blob 失败导致跳段卡顿
    '/media-story': {
      target: 'http://media.huihuoai.cn',
      changeOrigin: true,
      secure: false,
      rewrite: (path) => path.replace(/^\/media-story/, ''),
    },
  }

  // remote 模式：前端请求 /api → 代理到远程后台，规避浏览器跨域
  if (mode === 'remote') {
    proxy['/api'] = {
      target: remoteApiTarget,
      changeOrigin: true,
      secure: true,
    }
  }

  return {
    plugins: [
      vue(),
      Components({
        resolvers: [VantResolver()],
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 3020,
      open: true,
      proxy,
    },
  }
})
