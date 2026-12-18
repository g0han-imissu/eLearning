const variants = {
  green: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25',
  red: 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-400/25',
  yellow: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25',
  blue: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25',
  gray: 'bg-white/[0.08] text-slate-300 ring-1 ring-white/12',
  purple: 'bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/25',
};

export default function Badge({ children, variant = 'gray', className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
}
