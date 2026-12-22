// Some networks (ISP DNS filtering) block *.supabase.co, which surfaces as "TypeError: Failed to fetch".
// Calls go to Supabase directly first, so per-IP rate limits still see the visitor's own IP; only after a
// network error do they retry through our own domain (/sb/*, served by worker/index.js), and stay on it
// for the rest of the session.
export function fallbackFetch(
  base: string, proxyBase: string,
  doFetch: typeof fetch = fetch, store: Pick<Storage, 'getItem' | 'setItem'> | null = null,
): typeof fetch {
  const KEY = 'akira-sb-proxy';
  return async (input, init) => {
    const href = typeof input === 'string' ? input : input instanceof URL ? input.href : null;
    if (!href?.startsWith(base)) return doFetch(input, init);
    const proxied = proxyBase + href.slice(base.length);
    if (store?.getItem(KEY)) return doFetch(proxied, init);
    try {
      return await doFetch(input, init);
    } catch (e) {
      if (!(e instanceof TypeError) || init?.signal?.aborted) throw e;
      const res = await doFetch(proxied, init);
      store?.setItem(KEY, '1');
      return res;
    }
  };
}
