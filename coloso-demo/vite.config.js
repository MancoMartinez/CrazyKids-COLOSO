import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
import tailwind from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';

// Tres formas de compilar: demo (dist), demo en un solo archivo (dist-single) y con servidor (dist-servidor).
export default defineConfig(({ mode }) => {
  const single = mode === 'single',
    servidor = mode === 'servidor';
  return {
    base: servidor ? '/' : './',
    // Con servidor, «#datos» apunta a remota.js: los datos reales no entran en los archivos de la web.
    resolve: { conditions: servidor ? ['coloso-servidor'] : [] },
    plugins: [react(), tailwind(), ...(single ? [{ name: 'inline-brand-icon', transformIndexHtml: { order: 'pre', handler: html => html.replace('/src/assets/ck-icon.png', 'data:image/png;base64,' + readFileSync(new URL('./src/assets/ck-icon.png', import.meta.url)).toString('base64')) } }, viteSingleFile()] : [])],
    build: {
      target: 'es2020',
      minify: 'terser',
      chunkSizeWarningLimit: 1800,
      outDir: single ? 'dist-single' : servidor ? 'dist-servidor' : 'dist',
      assetsInlineLimit: single ? 10000000 : 4096,
      ...(servidor ? { manifest: true, rollupOptions: { input: ['app.html', 'acceso.html'] } } : {}),
    },
  };
});
