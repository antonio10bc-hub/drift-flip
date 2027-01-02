import { defineConfig } from 'vite';

// el menú de historia (src/test/story-menu.js) solo existe con `npm run dev`: su primera parte tiene que ir antes que el juego
const historia = { name: 'historia', apply: 'serve', transformIndexHtml: () => [{ tag: 'script', attrs: { src: '/src/test/story-box.js' }, injectTo: 'head-prepend' }] };

export default defineConfig({
  plugins: [historia],
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
        },
      },
    },
  },
});
