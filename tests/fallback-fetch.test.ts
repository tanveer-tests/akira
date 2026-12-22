import assert from 'node:assert/strict';
import { fallbackFetch } from '../lib/fallback-fetch.ts';

const BASE = 'https://x.supabase.co';
const PROXY = 'https://site.test/sb';
const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const ok = new Response('ok');

// Direct works: no proxy, nothing remembered.
{
  const calls: string[] = []; const s = store();
  const f = fallbackFetch(BASE, PROXY, (async (u: any) => { calls.push(String(u)); return ok; }) as typeof fetch, s);
  await f(`${BASE}/rest/v1/rpc/a?x=1`, { method: 'POST', body: '{}' });
  assert.deepEqual(calls, [`${BASE}/rest/v1/rpc/a?x=1`]);
  assert.equal(s.getItem('akira-sb-proxy'), null);
}
// Blocked network: retries through the proxy once, then goes straight to it.
{
  const calls: string[] = []; const s = store();
  const f = fallbackFetch(BASE, PROXY, (async (u: any, init?: RequestInit) => {
    calls.push(`${init?.method} ${u}`);
    if (String(u).startsWith(BASE)) throw new TypeError('Failed to fetch');
    return ok;
  }) as typeof fetch, s);
  await f(`${BASE}/rest/v1/rpc/a`, { method: 'POST', body: '{}' });
  await f(`${BASE}/auth/v1/signup`, { method: 'POST' });
  assert.deepEqual(calls, [
    `POST ${BASE}/rest/v1/rpc/a`, `POST ${PROXY}/rest/v1/rpc/a`, `POST ${PROXY}/auth/v1/signup`,
  ]);
}
// HTTP errors and aborts are not network blocks; other hosts are untouched.
{
  const calls: string[] = [];
  const f = fallbackFetch(BASE, PROXY, (async (u: any, init?: RequestInit) => {
    calls.push(String(u));
    if (init?.signal) throw new TypeError('aborted');
    return new Response('nope', { status: 500 });
  }) as typeof fetch, store());
  assert.equal((await f(`${BASE}/rest/v1/x`)).status, 500);
  const ac = new AbortController(); ac.abort();
  await assert.rejects(f(`${BASE}/rest/v1/y`, { signal: ac.signal }), TypeError);
  await f('https://api.themoviedb.org/3/x');
  assert.deepEqual(calls, [`${BASE}/rest/v1/x`, `${BASE}/rest/v1/y`, 'https://api.themoviedb.org/3/x']);
}
console.log('FALLBACK-FETCH-OK');
