/**
 * StatCard — thẻ số liệu kính mờ (dark glass): icon nền gradient phát sáng,
 * viền accent phía trên, ánh sáng góc nhẹ và hiệu ứng nhấc khi hover.
 *
 * Props: label, value, sub, icon (Component), gradient ('from-x to-y'), light ('bg-x/15 text-x-300')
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
    <div className="group relative glass-interactive p-5 overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${gradient} opacity-90`} />
      <div className={`pointer-events-none absolute -right-10 -top-10 w-28 h-28 rounded-full bg-gradient-to-br ${gradient} opacity-[0.12] blur-2xl group-hover:opacity-25 transition-opacity duration-300`} />

      <div className="relative flex items-center justify-between mb-4">
        {Icon && (
          <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg shadow-black/30 ring-1 ring-white/20 group-hover:scale-105 transition-transform duration-200`}>
            <Icon size={20} className="text-white" />
          </div>
        )}
        {sub && (
          <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ring-1 ring-inset ring-white/10 ${light}`}>
            {sub}
          </span>
        )}
      </div>
      <p className="relative text-3xl font-extrabold text-white tracking-tight tabular-nums">{value}</p>
      <p className="relative text-sm text-slate-400 mt-1">{label}</p>
    </div>
  );
}
