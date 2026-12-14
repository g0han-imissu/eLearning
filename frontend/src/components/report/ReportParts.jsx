import { RISK } from './riskLevels';

export function RiskBadge({ level, reasons = [] }) {
  const r = RISK[level] || RISK.LOW;
  const Icon = r.icon;
  return (
    <span
      title={reasons.length ? reasons.join(' • ') : 'Không có dấu hiệu bất thường'}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ring-1 ${r.badge}`}
    >
      <Icon size={12} aria-hidden /> {r.label}
    </span>
  );
}

// Thanh phân đoạn: tỉ lệ sinh viên theo mức nguy cơ. Khe 2px giữa các đoạn, nhãn + số bên dưới.
export function RiskDistribution({ risk }) {
  const order = ['HIGH', 'MEDIUM', 'LOW'];
  const total = order.reduce((s, k) => s + (risk?.[k] || 0), 0);
  if (!total) return <p className="text-xs text-slate-500">Chưa có sinh viên</p>;
  return (
    <div>
      <div className="flex h-3 w-full gap-[2px] rounded-full overflow-hidden" role="img"
        aria-label={order.map((k) => `${RISK[k].label}: ${risk[k] || 0}`).join(', ')}>
        {order.map((k) => (risk[k] ? (
          <div
            key={k}
            title={`Nguy cơ ${RISK[k].label.toLowerCase()}: ${risk[k]} sinh viên (${Math.round((risk[k] / total) * 100)}%)`}
            style={{ width: `${(risk[k] / total) * 100}%`, background: RISK[k].color }}
          />
        ) : null))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {order.map((k) => {
          const Icon = RISK[k].icon;
          return (
            <span key={k} className="inline-flex items-center gap-1.5 text-xs text-slate-300">
              <Icon size={12} style={{ color: RISK[k].color }} aria-hidden />
              Nguy cơ {RISK[k].label.toLowerCase()}: <span className="font-semibold text-white">{risk[k] || 0}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

// Meter: một tỉ lệ 0–100 trên track cùng tông
export function Meter({ value, className = '' }) {
  if (value === null || value === undefined) return <span className="text-xs text-slate-500">—</span>;
  const v = Math.max(0, Math.min(100, Number(value)));
  return (
    <div className={`flex items-center gap-2 min-w-[96px] ${className}`} title={`${v}%`}>
      <div className="flex-1 h-1.5 bg-indigo-500/15 rounded-full overflow-hidden">
        <div className="h-full bg-indigo-400 rounded-full" style={{ width: `${v}%` }} />
      </div>
      <span className="text-xs text-slate-300 tabular-nums w-10 text-right">{v}%</span>
    </div>
  );
}

// Ô KPI gọn
export function KpiTile({ label, value, unit = '' }) {
  return (
    <div className="bg-white/5 ring-1 ring-white/10 rounded-xl px-4 py-3">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-2xl font-bold text-white tabular-nums mt-0.5">
        {value === null || value === undefined ? '—' : `${value}${unit}`}
      </p>
    </div>
  );
}
