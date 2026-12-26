import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Second line of defence behind the sanitiser: the page may only talk to its own origin. Left out of the dev server,
// which needs inline scripts.
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  base: '/dev-digest-ai-marketplace/',
  plugins: [
    react(),
    {
      name: 'content-security-policy',
      apply: 'build',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
    },
  ],
  test: { environment: 'jsdom', include: ['test/**/*.test.tsx'] },
});
