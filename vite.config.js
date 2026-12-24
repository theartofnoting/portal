import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function devCspRelaxPlugin() {
  return {
    name: 'dev-csp-relax',
    apply: 'serve',
    transformIndexHtml(html) {
      return html
        .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
        .replace("connect-src 'self'", "connect-src 'self' ws: wss:");
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), devCspRelaxPlugin()],
  // AI Studio Preview only (isolated from GitHub baseline 9babc72)
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: process.env.DISABLE_HMR !== 'true'
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    assetsInlineLimit: 4096
  }
});
