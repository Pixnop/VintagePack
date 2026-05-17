import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const TAURI_DEV = !!process.env.TAURI_ENV_PLATFORM;
const TAURI_DEBUG = !!process.env.TAURI_ENV_DEBUG;

export default defineConfig({
  base: './',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: '0.0.0.0',
    hmr: {
      protocol: 'ws',
      host: 'localhost',
      port: 1421,
    },
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
  build: {
    target: ['es2022', 'chrome120', 'safari16'],
    minify: TAURI_DEBUG ? false : 'esbuild',
    sourcemap: TAURI_DEBUG,
    outDir: 'dist',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks: {
          query: ['@tanstack/react-query'],
          motion: ['framer-motion'],
          virtual: ['@tanstack/react-virtual'],
          utils: ['dompurify', 'fuse.js', 'file-saver'],
        },
      },
    },
  },
});

void TAURI_DEV;
