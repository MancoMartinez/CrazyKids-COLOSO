import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import tailwind from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), tailwind(), ...(mode === 'single' ? [{ name: 'inline-brand-icon', transformIndexHtml: { order: 'pre', handler: html => html.replace('/src/assets/ck-icon.png', 'data:image/png;base64,' + readFileSync(new URL('./src/assets/ck-icon.png', import.meta.url)).toString('base64')) } }, viteSingleFile()] : [])],
  build: { target: 'es2020', minify: 'terser', chunkSizeWarningLimit: 1800, outDir: mode === 'single' ? 'dist-single' : 'dist', assetsInlineLimit: mode === 'single' ? 10000000 : 4096 },
}));
