import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Puts your real website address into index.html (share image + the name/logo data
// Google reads). Set VITE_SITE_URL, e.g. https://www.yourdomain.com. Without it those
// tags are left out instead of printing a broken address.
//
// Also adds the Google Search Console ownership tag when VITE_GOOGLE_SITE_VERIFICATION is set
// (just the token, e.g. abc123..., not the whole <meta> line).
function siteUrl(value, gsc) {
  const site = (value || '').trim().replace(/\/+$/, '');
  const token = (gsc || '').trim().replace(/[^A-Za-z0-9_-]/g, '');
  const tag = token ? `<meta name="google-site-verification" content="${token}" />` : '';
  return {
    name: 'site-url',
    transformIndexHtml(html) {
      html = html.replace('<!--GSC_VERIFICATION-->', tag);
      if (!site) return html.replace(/<!--SITE_START-->[\s\S]*?<!--SITE_END-->/g, '');
      return html.replace(/__SITE_URL__/g, site).replace(/<!--SITE_(START|END)-->/g, '');
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return { plugins: [react(), siteUrl(process.env.VITE_SITE_URL || env.VITE_SITE_URL, process.env.VITE_GOOGLE_SITE_VERIFICATION || env.VITE_GOOGLE_SITE_VERIFICATION)] };
});
