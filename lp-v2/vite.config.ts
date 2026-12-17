import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
// Base do GitHub Pages do repo comunidade-drive-v3, rota de teste.
export default defineConfig({
  base: '/comunidade-drive-v3/v2-teste/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  build: { outDir: '../v2-teste', emptyOutDir: true },
})
