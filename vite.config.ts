import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { LOCAL_PREVIEW_HOST } = loadEnv(mode, process.cwd(), 'LOCAL_')
  const allowedHosts = LOCAL_PREVIEW_HOST ? [LOCAL_PREVIEW_HOST] : []
  return {
    base: './',
    build: { target: 'safari16', chunkSizeWarningLimit: 2200 },
    preview: { port: 3000, strictPort: true, allowedHosts },
    server: { allowedHosts },
  }
})
