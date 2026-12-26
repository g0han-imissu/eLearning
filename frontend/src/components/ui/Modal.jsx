import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const cx = (...parts) => parts.filter(Boolean).join(' ');

export default function Modal({ title, subtitle, onClose, children, size = 'md' }) {
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && closeRef.current) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    if (panelRef.current) panelRef.current.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      if (previous && previous.focus) previous.focus();
    };
  }, []);

  return (
    <div
      className="animate-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        onClick={(e) => e.stopPropagation()}
        className={cx(
          'animate-modal relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[var(--radius-lg)] border border-white/10 bg-slate-900/90 text-slate-200 shadow-2xl shadow-black/50 backdrop-blur-xl focus:outline-none',
          sizes[size] || sizes.md
        )}
      >
        <div className="relative flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="mt-1 h-5 w-1 flex-shrink-0 rounded-full bg-gradient-to-b from-indigo-400 to-violet-500" />
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold leading-tight text-white">{title}</h2>
              {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Đóng"
            className="-mr-1.5 flex-shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
