import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Site com várias páginas: cada .html vira uma página no build
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        inicio: resolve(import.meta.dirname, 'index.html'),
        membros: resolve(import.meta.dirname, 'membros.html'),
        membro: resolve(import.meta.dirname, 'membro.html'),
      },
    },
  },
});
