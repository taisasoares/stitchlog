import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react()],
    resolve: {
      alias: { '@shared': fileURLToPath(new URL('../backend/src', import.meta.url)) },
    },
    server: {
      fs: {
        allow: [
          '.',
          '../backend/src/recipe-content',
          '../backend/src/limits.ts',
          '../backend/src/recipes/recipes.constants.ts',
        ],
      },
      proxy: {
        '/api': {
          target: env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
  }
})
