/**
 * Card — vỏ kính dùng chung. Giữ nguyên API: children, className, padded, hover.
 */
export default function Card({ children, className = '', padded = true, hover = false }) {
  return (
    <div className={[hover ? 'glass-interactive' : 'glass', padded ? 'p-5' : '', className].filter(Boolean).join(' ')}>
      {children}
    </div>
  );
}

/** TableCard — vỏ kính cho bảng, kèm cuộn ngang trên mobile. */
export function TableCard({ children, className = '' }) {
  return (
    <div className={['glass overflow-hidden', className].filter(Boolean).join(' ')}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
