import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' keeps every built asset relative, so the site can be dropped on
// any static host (Netlify, Vercel, GitHub Pages, S3, a plain folder) as-is.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2020',
    sourcemap: false,
  },
});
