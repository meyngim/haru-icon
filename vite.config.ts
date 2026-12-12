import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { defineConfig } from 'vite';

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [
    laravel({
      input: ['resources/css/app.css', 'resources/js/app.tsx'],
      refresh: true,
    }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: [
      // The icon package is used from source, not from npm.
      { find: /^@haruicon\/react$/, replacement: path.resolve(root, 'packages/react/src/index.ts') },
      { find: /^@\//, replacement: `${path.resolve(root, 'resources/js')}/` },
    ],
    // packages/react has its own copy of React for its own build. Use one copy.
    dedupe: ['react', 'react-dom'],
  },
});
