import { Sparkles } from 'lucide-react';

const cx = (...parts) => parts.filter(Boolean).join(' ');

/**
 * PageHeader — tiêu đề trang.
 * variant="plain" (mặc định): icon nhỏ + tiêu đề + mô tả + vùng hành động bên phải.
 * variant="hero": banner gradient, dùng cho dashboard và trang chủ của mỗi vai trò.
 */
export default function PageHeader({ title, subtitle, actions, variant = 'plain', icon, eyebrow }) {
  if (variant === 'hero') {
    return (
      <div className="on-dark-surface relative overflow-hidden rounded-[var(--radius-xl)] bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 px-6 py-7 text-white shadow-xl shadow-indigo-950/30 ring-1 ring-inset ring-white/15 sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {eyebrow && (
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-semibold ring-1 ring-inset ring-white/20">
                <Sparkles size={12} className="text-amber-200" />
                {eyebrow}
              </div>
            )}
            <h1 className="text-xl font-extrabold leading-tight sm:text-2xl">{title}</h1>
            {subtitle && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100/85">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        {icon && (
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[var(--radius)] bg-[color:var(--accent-soft)] text-[color:var(--accent-ink)] ring-1 ring-inset ring-indigo-400/25">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold text-[color:var(--ink)] sm:text-2xl">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-[color:var(--ink-3)]">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
