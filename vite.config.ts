import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { offline } from './scripts/offline-plugin.mjs';

export default defineConfig({
  plugins: [react(), offline()],
  server: {
    port: 3000,
    open: true,
  },
});
