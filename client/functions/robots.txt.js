// /robots.txt, with the sitemap address filled in from whatever domain is being visited.
export function onRequestGet({ request }) {
  const origin = new URL(request.url).origin;
  // Private pages are not for Google (they are also marked noindex in the page itself).
  const hide = ['/admin', '/cart', '/orders', '/profile', '/support', '/login', '/register', '/payment/', '/unsubscribe/'];
  const body = `User-agent: *\nAllow: /\n${hide.map((p) => `Disallow: ${p}`).join('\n')}\n\nSitemap: ${origin}/sitemap.xml\n`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
