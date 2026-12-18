/** Card — vỏ kính mờ tối (glass), bo góc 2xl, có tuỳ chọn hover nổi. */
export default function Card({ children, className = '', padded = true, hover = false }) {
  return (
    <div className={`${hover ? 'glass-interactive' : 'glass'} ${padded ? 'p-5' : ''} ${className}`}>
      {children}
    </div>
  );
}

/** TableCard — vỏ glass cho bảng, kèm cuộn ngang trên mobile. */
export function TableCard({ children, className = '' }) {
  return (
    <div className={`glass overflow-hidden ${className}`}>
      <div className="overflow-x-auto">{children}</div>
    </div>
  );
}
