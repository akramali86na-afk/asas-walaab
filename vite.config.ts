import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  // './' keeps every asset path relative, so the same build works at a domain root
  // (Netlify/Vercel/own server) and in a GitHub Pages sub-folder (/<repo>/).
  base: './',
  plugins: [react()],
  resolve: { alias: { '@instinct/files': path.resolve(__dirname, 'src/instinct-files-shim.tsx') } },
});
