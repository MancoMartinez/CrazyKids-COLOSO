import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Compila todo a un solo index.html, para entregarle el archivo al
// cliente sin servidor. `npm run single`.
export default defineConfig({
  plugins: [react(), tailwind(), viteSingleFile()],
  build: {
    outDir: 'dist-single',
    target: 'es2020',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    minify: 'terser',
  },
})
