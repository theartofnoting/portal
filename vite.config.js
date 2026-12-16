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
  build: {
    outDir: 'dist',
    sourcemap: false,
    assetsInlineLimit: 4096
  }
});
