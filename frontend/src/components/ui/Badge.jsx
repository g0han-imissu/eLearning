const variants = {
  green: 'bg-emerald-500/12 text-emerald-300 ring-emerald-400/25',
  red: 'bg-rose-500/12 text-rose-300 ring-rose-400/25',
  yellow: 'bg-amber-500/12 text-amber-300 ring-amber-400/25',
  blue: 'bg-sky-500/12 text-sky-300 ring-sky-400/25',
  gray: 'bg-[var(--surface-2)] text-slate-300 ring-white/10',
  purple: 'bg-violet-500/12 text-violet-300 ring-violet-400/25',
};

export default function Badge({ children, variant = 'gray', className = '' }) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none ring-1 ring-inset',
        variants[variant],
        className,
      ].filter(Boolean).join(' ')}
    >
      {children}
    </span>
  );
}
