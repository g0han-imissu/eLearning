import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function Confirm({ message, onConfirm, onCancel }) {
  const cancelRef = useRef(null);
  const cancelCb = useRef(onCancel);
  useEffect(() => { cancelCb.current = onCancel; }, [onCancel]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && cancelCb.current) cancelCb.current();
    };
    document.addEventListener('keydown', onKey);
    if (cancelRef.current) cancelRef.current.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div
      className="animate-overlay fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
      onClick={onCancel}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal w-full max-w-sm rounded-[var(--radius-lg)] border border-white/10 bg-slate-900/90 p-6 text-slate-200 shadow-2xl backdrop-blur-xl"
      >
        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[var(--radius)] bg-rose-500/15 text-rose-300 ring-1 ring-inset ring-rose-400/25">
          <AlertTriangle size={18} />
        </div>
        <p className="mb-6 text-sm leading-relaxed text-slate-200">{message}</p>
        <div className="flex justify-end gap-2">
          <button ref={cancelRef} onClick={onCancel} className="btn btn-ghost px-4 py-2 text-sm">
            Huỷ
          </button>
          <button onClick={onConfirm} className="btn btn-danger px-4 py-2 text-sm">
            Xác nhận
          </button>
        </div>
      </div>
    </div>
  );
}
