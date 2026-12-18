import { Sparkles } from 'lucide-react';

/**
 * PageHeader — tiêu đề trang hiện đại.
 * - variant="plain" (mặc định): tiêu đề + mô tả + slot hành động bên phải.
 * - variant="hero": banner gradient indigo→tím (dùng cho dashboard/trang chính).
 */
export default function PageHeader({ title, subtitle, actions, variant = 'plain', icon, eyebrow }) {
  if (variant === 'hero') {
    return (
      <div className="on-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-800 px-6 py-7 sm:px-8 sm:py-9 text-white shadow-2xl shadow-indigo-900/35 ring-1 ring-inset ring-white/20">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute right-24 -bottom-10 w-44 h-44 rounded-full bg-fuchsia-400/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div>
            {eyebrow && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 backdrop-blur-md px-3 py-1 rounded-full mb-3.5 ring-1 ring-white/20">
                <Sparkles size={12} className="text-amber-200" />
                {eyebrow}
              </div>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
            {subtitle && <p className="text-sm text-indigo-100/90 mt-2 max-w-2xl leading-relaxed">{subtitle}</p>}
          </div>
          {actions && <div className="flex-shrink-0">{actions}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        {icon && (
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/35 ring-1 ring-white/20 flex-shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-white tracking-tight truncate">{title}</h1>
          {subtitle && <p className="text-sm text-slate-400 mt-1">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="flex-shrink-0">{actions}</div>}
    </div>
  );
}
