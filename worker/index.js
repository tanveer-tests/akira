// Runs only for /sb/* and for requests no static file matched (wrangler.jsonc: not_found_handling "none").
const ALLOWED = ['/rest/v1/', '/auth/v1/', '/functions/v1/'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/sb/')) return proxySupabase(request, url, env);
    // A miss. _headers marks /_next/static/* immutable, and that would also pin a 404 for a year if a
    // browser asks for a new chunk mid-deploy, so misses are served here with no-store instead.
    const page = await env.ASSETS.fetch(new Request(new URL('/404.html', url)));
    return new Response(request.method === 'HEAD' ? null : page.body, {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
    });
  },
};

// Forwards Supabase calls for visitors whose network blocks *.supabase.co (see lib/fallback-fetch.ts).
function proxySupabase(request, url, env) {
  const path = url.pathname.slice('/sb'.length);
  if (!ALLOWED.some((p) => path.startsWith(p))) return new Response('Not found', { status: 404 });
  const headers = new Headers(request.headers);
  headers.delete('cookie');
  return fetch(new URL(path + url.search, env.SUPABASE_URL), {
    method: request.method, headers, body: request.body, redirect: 'manual',
  });
}
