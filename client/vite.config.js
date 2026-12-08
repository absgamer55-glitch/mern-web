import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Puts your real website address into index.html (share image + the name/logo data
// Google reads). Set VITE_SITE_URL, e.g. https://www.yourdomain.com. Without it those
// tags are left out instead of printing a broken address.
function siteUrl(value) {
  const site = (value || '').trim().replace(/\/+$/, '');
  return {
    name: 'site-url',
    transformIndexHtml(html) {
      if (!site) return html.replace(/<!--SITE_START-->[\s\S]*?<!--SITE_END-->/g, '');
      return html.replace(/__SITE_URL__/g, site).replace(/<!--SITE_(START|END)-->/g, '');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return { plugins: [react(), siteUrl(process.env.VITE_SITE_URL || env.VITE_SITE_URL)] };
});
