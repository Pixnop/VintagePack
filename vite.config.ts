import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
    // Optimisation du build (esbuild par defaut, plus rapide)
    // Code splitting pour de meilleurs temps de chargement
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'utils': ['jszip', 'file-saver', 'dompurify'],
          'zustand': ['zustand']
        }
      }
    },
    // Taille des chunks
    chunkSizeWarningLimit: 500
  },
  server: {
    proxy: {
      '/vsapi': {
        target: 'https://mods.vintagestory.at',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/vsapi/, '/api')
      },
      '/api/download': {
        target: 'https://mods.vintagestory.at',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/download/, '/download'),
        followRedirects: true
      }
    }
  }
})
