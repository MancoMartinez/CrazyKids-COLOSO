import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

/* Un solo index.html. Sin servidor, sin red, sin fuentes remotas. */
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  build: { outDir: 'dist-single', minify: 'terser', assetsInlineLimit: 100000000 },
})
