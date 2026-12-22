import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Pill-shaped tab switcher used for every set of tabs in the app. */
export function Segmented<T extends string>({ label, items, value, onChange, disabled, className }: {
  label: string; items: readonly { id: T; label: string; icon?: LucideIcon }[]; value: T; onChange: (v: T) => void; disabled?: boolean; className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn('grid auto-cols-fr grid-flow-col rounded-full bg-slate-100 p-1 dark:bg-slate-800', className)}>
      {items.map(({ id, label: text, icon: Icon }) => (
        <button key={id} role="tab" aria-selected={value === id} disabled={disabled} onClick={() => onChange(id)}
          className={cn('flex min-h-10 items-center justify-center gap-1.5 rounded-full px-3 text-center text-sm font-bold leading-tight transition-colors disabled:opacity-60',
            value === id ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-900 dark:text-brand-100' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white')}>
          {Icon && <Icon className="h-4 w-4" aria-hidden />}{text}
        </button>
      ))}
    </div>
  );
}
