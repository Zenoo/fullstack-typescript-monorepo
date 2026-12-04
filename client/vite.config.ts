import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const serverDir = fileURLToPath(new URL('../server', import.meta.url));

export default defineConfig(({ mode }) => {
  const { PORT = '50380' } = loadEnv(mode, serverDir, ['PORT']);
  const proxy = { '/api': `http://localhost:${PORT}` };

  return {
    plugins: [react()],
    build: {
      outDir: 'build',
    },
    optimizeDeps: {
      include: ['@fullstack-typescript-monorepo/prisma'],
      exclude: ['@fullstack-typescript-monorepo/core'],
    },
    server: {
      port: 3000,
      strictPort: true,
      proxy,
      fs: {
        allow: [resolve(serverDir, '..')],
      },
    },
    preview: {
      proxy,
    },
  };
});
