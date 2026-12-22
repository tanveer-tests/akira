'use client';
import { useState } from 'react';
import { ExternalLink, Sparkles, Clock, Tv, Globe, Film } from 'lucide-react';
import { CATEGORIES, KIDS_VALUES, countryName, dedupeProviders, getOttWatchUrl, langName, valueLabel } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { MovieResult } from '@/lib/types';

/** Content level 0-3 as a dot colour: the only place severity uses colour. */
export const SEV_DOT = ['bg-emerald-500', 'bg-lime-500', 'bg-amber-500', 'bg-rose-500'];

export function MovieCard({ m }: { m: MovieResult }) {
  const [imgOk, setImgOk] = useState(true);
  const flags = CATEGORIES.filter((c) => m[c.key] > 0);
  const uniqueProviders = dedupeProviders(m.providers);
  const watch = uniqueProviders.find((p) => p.type === 'flatrate') ?? uniqueProviders[0];
  const watchUrl = watch ? getOttWatchUrl(watch.provider_id, watch.name, m.title) : null;
  const slugs = (m.value_slugs ?? []).slice(0, 4);
  const values = slugs.map(valueLabel);
  const kidsValues = slugs.every((s) => KIDS_VALUES.some((v) => v.slug === s));

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex gap-4">
        <div className="aspect-[2/3] w-32 shrink-0 overflow-hidden rounded-xl bg-slate-200 shadow-md shadow-slate-900/10 dark:bg-slate-700 lg:w-36">
          {imgOk && m.poster_path ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`https://image.tmdb.org/t/p/w342${m.poster_path}`} alt={`${m.title} poster`} loading="lazy"
              className="h-full w-full object-cover" onError={() => setImgOk(false)} />
          ) : (
            <div className="flex h-full items-center justify-center p-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">{m.title}</div>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
          <h2 className="font-display text-xl font-bold leading-tight">{m.title}</h2>
          <p className="flex flex-wrap items-center gap-x-3 text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {m.release_year}
            {m.runtime_min && <span className="flex items-center gap-1"><Clock className="h-3 w-3" aria-hidden />{m.runtime_min} min</span>}
            {m.recommended_min_age != null && <span>Ages {m.recommended_min_age}+</span>}
          </p>
          {(m.original_language || m.is_black_and_white) && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
              {m.original_language && (
                <span className="flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5" aria-hidden />
                  {langName(m.original_language)}
                  {m.origin_countries.length > 0 && `, ${m.origin_countries.slice(0, 2).map(countryName).join(', ')}`}
                </span>
              )}
              {m.is_black_and_white && <span className="flex items-center gap-1"><Film className="h-3.5 w-3.5" aria-hidden />Black &amp; white</span>}
            </p>
          )}
          {m.original_language && m.original_language !== 'en' && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {m.subtitle_languages.length > 0
                ? `Subtitles: ${m.subtitle_languages.map(langName).join(', ')} (confirm in the app)`
                : 'Subtitles or dubs vary by app: check before you start.'}
            </p>
          )}
          {uniqueProviders.length > 0 && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
              <Tv className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden />
              <span>{uniqueProviders.map((p) => `${p.name}${p.type === 'ads' ? ' (ads)' : p.type === 'free' ? ' (free)' : ''}`).join(', ')}</span>
            </p>
          )}
          {m.review_status === 'ai_reviewed' && (
            <p className="flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-300">
              <Sparkles className="h-3 w-3" aria-hidden />AI-reviewed, unverified
            </p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {m.takeaway && <p><b className="font-semibold text-slate-900 dark:text-white">Why watch:</b> {m.takeaway}</p>}
        <div>
          <p><b className="font-semibold text-slate-900 dark:text-white">What to know:</b> {m.advisory ?? 'No advisory yet.'}</p>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
            {flags.length === 0 && <li className="flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', SEV_DOT[0])} aria-hidden />No content flags</li>}
            {flags.map((c) => (
              <li key={c.key} className="flex items-center gap-1.5">
                <span className={cn('h-2 w-2 rounded-full', SEV_DOT[m[c.key]])} aria-hidden />{c.label}: {c.levels[m[c.key]]}
              </li>
            ))}
          </ul>
        </div>
        {values.length > 0 && (
          <p className="text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">{kidsValues ? 'Values:' : 'Themes:'}</span> {values.join(', ')}
          </p>
        )}
        {watch && watchUrl && (
          <a href={watchUrl} target="_blank" rel="noopener noreferrer"
            className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand-600 font-semibold text-white transition hover:bg-brand-700 active:scale-[.98]">
            Watch on {watch.name} <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
        )}
      </div>
    </article>
  );
}
