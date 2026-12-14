import { useEffect, useState } from 'react';
import { Activity, FileSpreadsheet } from 'lucide-react';
import { getReportsOverview } from '../../api/teacher.api';
import { Meter, RiskDistribution } from './ReportParts';
import ClassReportModal from './ClassReportModal';

// Bảng KPI theo lớp (dùng cho dashboard Org Admin): mỗi lớp một dòng + danh sách SV nguy cơ cao
export default function ClassKpiOverview() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [openClass, setOpenClass] = useState(null);

  useEffect(() => {
    getReportsOverview()
      .then((r) => setData(r.data.classes))
      .catch((e) => setError(e.response?.data?.message || 'Không tải được KPI lớp học'));
  }, []);

  const totals = (data || []).reduce(
    (acc, c) => ({
      HIGH: acc.HIGH + c.summary.risk.HIGH,
      MEDIUM: acc.MEDIUM + c.summary.risk.MEDIUM,
      LOW: acc.LOW + c.summary.risk.LOW,
    }),
    { HIGH: 0, MEDIUM: 0, LOW: 0 }
  );

  return (
    <div className="glass overflow-hidden">
      <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
        <h2 className="font-semibold text-white flex items-center gap-2">
          <Activity size={16} className="text-indigo-400" />KPI học tập theo lớp
        </h2>
        <span className="text-xs text-slate-500">{data ? `${data.length} lớp` : ''}</span>
      </div>

      {error && <p className="px-6 py-6 text-sm text-red-300">{error}</p>}
      {!data && !error && <p className="px-6 py-6 text-sm text-slate-500">Đang tải...</p>}

      {data && (
        <>
          <div className="px-6 py-4 border-b border-white/10">
            <p className="text-xs font-semibold text-slate-300 mb-2">Nguy cơ bỏ học — toàn tổ chức</p>
            <RiskDistribution risk={totals} />
          </div>
          {data.length === 0 ? (
            <p className="px-6 py-6 text-sm text-slate-500">Chưa có lớp học</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[720px]">
                <thead className="bg-white/[0.04] text-xs text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-6 py-2.5">Lớp</th>
                    <th className="text-right font-medium px-3 py-2.5">SV</th>
                    <th className="text-left font-medium px-3 py-2.5">Tiến độ TB</th>
                    <th className="text-right font-medium px-3 py-2.5">Quiz TB</th>
                    <th className="text-right font-medium px-3 py-2.5">Live TB</th>
                    <th className="text-left font-medium px-3 py-2.5">Nguy cơ cao</th>
                    <th className="px-6 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {data.map(({ class: c, summary: s, atRisk }) => (
                    <tr key={c.id} className="hover:bg-white/[0.03] align-top">
                      <td className="px-6 py-3">
                        <p className="text-white font-medium">{c.title}</p>
                        <p className="text-xs text-slate-500">{c.code}</p>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-200">{s.studentCount}</td>
                      <td className="px-3 py-3"><Meter value={s.avgProgress} /></td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-200">{s.avgQuizScore ?? '—'}{s.avgQuizScore != null && '%'}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-200">{s.avgAttendance ?? '—'}{s.avgAttendance != null && '%'}</td>
                      <td className="px-3 py-3 text-xs text-slate-300">
                        {atRisk.length === 0 ? <span className="text-slate-500">Không có</span> : (
                          <span title={atRisk.map((a) => `${a.fullName}: ${a.reasons.join(', ')}`).join('\n')}>
                            {atRisk.length} SV: {atRisk.slice(0, 2).map((a) => a.fullName).join(', ')}{atRisk.length > 2 ? '…' : ''}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3 text-right">
                        <button
                          onClick={() => setOpenClass(c)}
                          className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-indigo-200"
                        >
                          <FileSpreadsheet size={13} /> Chi tiết
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      {openClass && <ClassReportModal classItem={openClass} onClose={() => setOpenClass(null)} />}
    </div>
  );
}
