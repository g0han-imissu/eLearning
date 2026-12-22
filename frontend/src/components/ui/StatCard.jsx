const cx = (...parts) => parts.filter(Boolean).join(' ');

/**
 * StatCard — thẻ số liệu gọn: icon nhỏ, một con số, một nhãn.
 * Props giữ nguyên: label, value, sub, icon (Component), gradient, light.
 */
export default function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  gradient = 'from-indigo-500 to-violet-600',
  light = 'bg-indigo-500/15 text-indigo-300',
}) {
  return (
    <div className="glass-interactive relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        {Icon && (
          <div className={cx('flex h-10 w-10 items-center justify-center rounded-[var(--radius)] bg-gradient-to-br shadow-sm ring-1 ring-inset ring-white/20', gradient)}>
            <Icon size={18} className="text-white" />
          </div>
        )}
        {sub && (
          <span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ring-white/10', light)}>
            {sub}
          </span>
        )}
      </div>
      <p className="mt-4 text-2xl font-extrabold tracking-tight text-[color:var(--ink)] tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-[color:var(--ink-3)]">{label}</p>
    </div>
  );
}
