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

/** The public app has no overview packet. Only scripts/build-private-overview.mjs supplies one. */
function emptyOverviewPacketPlugin() {
  return {
    name: 'empty-overview-packet',
    resolveId: (id) => (id === 'virtual:overview-packet' ? '\0empty-overview-packet' : null),
    load: (id) => (id === '\0empty-overview-packet' ? 'export default null;' : null)
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), devCspRelaxPlugin(), emptyOverviewPacketPlugin()],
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
