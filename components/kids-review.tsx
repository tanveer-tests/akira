'use client';
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/discover';
import { Loader2, ThumbsDown, ThumbsUp, TriangleAlert } from 'lucide-react';
import { Button } from './ui/button';
import { Segmented } from './ui/segmented';

type ReviewMovie = {
  id: number; tmdb_id: number; title: string; release_year: number | null;
  poster_path: string | null; advisory: string | null;
  approvals: number; rejections: number; my_vote: boolean | null;
};

const PAGE_SIZE = 30;

function ReviewMovieItem({ m, busy, vote }: { m: ReviewMovie; busy: boolean; vote: (id: number, approved: boolean) => void }) {
  const [imgOk, setImgOk] = useState(true);
  return (
    <li className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="aspect-[2/3] w-24 shrink-0 self-start overflow-hidden rounded-xl bg-slate-200 shadow-md shadow-slate-900/10 dark:bg-slate-700">
        {imgOk && m.poster_path ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`https://image.tmdb.org/t/p/w185${m.poster_path}`}
            alt={`${m.title} poster`}
            loading="lazy"
            onError={() => setImgOk(false)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center p-1 text-center text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {m.title}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div>
          <p className="font-display text-lg font-bold leading-tight">
            {m.title} {m.release_year && <span className="font-sans text-sm font-normal tabular-nums text-slate-500 dark:text-slate-400">{m.release_year}</span>}
          </p>
          <a className="text-sm text-brand-700 underline dark:text-brand-500" href={`https://www.themoviedb.org/movie/${m.tmdb_id}`}
            target="_blank" rel="noopener noreferrer">Film details and where to watch</a>
        </div>
        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{m.advisory ?? 'No advisory available.'}</p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" aria-hidden />{m.approvals} approve</span>
          <span className="flex items-center gap-1"><ThumbsDown className="h-3.5 w-3.5" aria-hidden />{m.rejections} reject</span>
          {m.my_vote !== null && <span className="font-semibold text-brand-700 dark:text-brand-500">Your vote: {m.my_vote ? 'approve' : 'reject'}</span>}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy} aria-pressed={m.my_vote === true} onClick={() => vote(m.id, true)}>Approve for Kids</Button>
          <Button variant="outline" disabled={busy} aria-pressed={m.my_vote === false} onClick={() => vote(m.id, false)}>Not suitable</Button>
        </div>
      </div>
    </li>
  );
}

const TABS = [
  { id: 'pending', label: 'Awaiting votes' }, { id: 'rejected', label: 'More rejections' }, { id: 'approved', label: 'Approved' },
] as const;
const EMPTY = {
  pending: 'No films are waiting for votes right now.',
  rejected: 'No films have more rejections than approvals.',
  approved: 'No films have been approved for Kids yet.',
};

export function KidsReview() {
  const [tab, setTab] = useState<'pending' | 'rejected' | 'approved'>('pending');
  const [movies, setMovies] = useState<ReviewMovie[]>([]);
  const [offset, setOffset] = useState(0);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async (status: 'pending' | 'rejected' | 'approved', start: number) => {
    if (!supabase) return;
    const { data, error } = await supabase.rpc('kids_review_queue', {
      p_status: status, p_limit: PAGE_SIZE + 1, p_offset: start,
    });
    if (error) throw error;
    const rows = data as ReviewMovie[];
    setMovies(rows.slice(0, PAGE_SIZE));
    setMore(rows.length > PAGE_SIZE);
  }, []);

  useEffect(() => {
    let active = true;
    if (!supabase) return;
    setMovies([]); setMore(false); setLoading(true);
    supabase.rpc('kids_review_queue', { p_status: tab, p_limit: PAGE_SIZE + 1, p_offset: offset })
      .then(({ data, error }) => {
        if (!active) return;
        setLoading(false);
        if (error) { setMessage(error.message); return; }
        const rows = data as ReviewMovie[];
        setMovies(rows.slice(0, PAGE_SIZE)); setMore(rows.length > PAGE_SIZE);
      });
    return () => { active = false; };
  }, [tab, offset]);

  const vote = async (id: number, approved: boolean) => {
    if (!supabase) return;
    setBusy(true); setMessage(null);
    try {
      // One vote per film per browser: a silent guest session stands in for an account.
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const { error: authError } = await supabase.auth.signInAnonymously();
        if (authError) throw authError;
      }
      const { error } = await supabase.rpc('vote_kids_movie', { p_movie_id: id, p_approved: approved });
      if (error) throw error;
      await load(tab, offset);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save your vote.');
    } finally { setBusy(false); }
  };

  if (!supabase) return <p className="text-sm text-slate-600 dark:text-slate-300">Community reviews require a connected Supabase project.</p>;
  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold">Community review</h2>
        <p className="mt-1 max-w-prose text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Community votes are not professional age ratings. A minimum number of approvals and an approval majority are required for Kids.
          A film can move between categories as votes change.
        </p>
      </div>
      <div className="flex max-w-xl gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-100">
        <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
        <p>
          <span className="font-semibold">Only review films you have watched.</span> Parents rely on these votes, so please take care and be considerate when you vote.
        </p>
      </div>
      {message && <p role="status" className="max-w-xl rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">{message}</p>}
      <Segmented label="Kids reviews" className="max-w-xl" items={TABS} value={tab} disabled={busy}
        onChange={(v) => { setTab(v); setOffset(0); }} />
      {loading ? (
        <p className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />Loading reviews…</p>
      ) : movies.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-600 dark:text-slate-400">{EMPTY[tab]}</p>
      )}
      <ul className="grid gap-3 lg:grid-cols-2">
        {movies.map((m) => (
          <ReviewMovieItem key={m.id} m={m} busy={busy} vote={vote} />
        ))}
      </ul>
      {(offset > 0 || more) && (
        <div className="flex gap-2">
          <Button variant="outline" disabled={offset === 0 || busy} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>Previous</Button>
          <Button variant="outline" disabled={!more || busy} onClick={() => setOffset(offset + PAGE_SIZE)}>Next</Button>
        </div>
      )}
    </section>
  );
}
