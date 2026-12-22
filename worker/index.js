// Forwards /sb/* to Supabase for visitors whose network blocks *.supabase.co (see lib/fallback-fetch.ts).
// Everything else is static assets; wrangler.jsonc only runs this Worker for /sb/*.
const ALLOWED = ['/rest/v1/', '/auth/v1/', '/functions/v1/'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.slice('/sb'.length);
    if (!url.pathname.startsWith('/sb/')) return env.ASSETS.fetch(request);
    if (!ALLOWED.some((p) => path.startsWith(p))) return new Response('Not found', { status: 404 });
    const headers = new Headers(request.headers);
    headers.delete('cookie');
    return fetch(new URL(path + url.search, env.SUPABASE_URL), {
      method: request.method, headers, body: request.body, redirect: 'manual',
    });
  },
};
