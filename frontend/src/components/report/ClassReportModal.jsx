import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { getClassReport, downloadClassReport } from '../../api/teacher.api';
import Modal from '../ui/Modal';
import { Button } from '../ui/FormField';
import { RiskBadge, RiskDistribution, Meter, KpiTile } from './ReportParts';

const RISK_ORDER = { HIGH: 0, MEDIUM: 1, LOW: 2 };
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('vi-VN') : 'Chưa có');

// Báo cáo KPI của 1 lớp: tổng quan + bảng từng sinh viên + tải Excel
export default function ClassReportModal({ classItem, onClose }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    getClassReport(classItem.id)
      .then((r) => setReport(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Không tải được báo cáo'));
  }, [classItem.id]);

  const students = useMemo(
    () => [...(report?.students || [])].sort((a, b) => RISK_ORDER[a.riskLevel] - RISK_ORDER[b.riskLevel] || a.progress - b.progress),
    [report]
  );

  const download = async () => {
    setDownloading(true);
    try {
      const res = await downloadClassReport(classItem.id);
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bao-cao-${classItem.code || classItem.id}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setError('Không tải được file Excel');
    } finally {
      setDownloading(false);
    }
  };

  const s = report?.summary;

  return (
    <Modal title={`Báo cáo học tập — ${classItem.title}`} subtitle="Tiến độ, điểm, điểm danh và cảnh báo nguy cơ bỏ học" onClose={onClose} size="xl">
      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-4 py-3 mb-4 text-sm">{error}</div>}
      {!report && !error && <p className="text-center py-10 text-slate-500 text-sm">Đang tải...</p>}

      {report && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <Button size="sm" onClick={download} disabled={downloading}>
              <Download size={14} /> {downloading ? 'Đang xuất...' : 'Tải Excel'}
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <KpiTile label="Sinh viên" value={s.studentCount} />
            <KpiTile label="Tiến độ TB" value={s.avgProgress} unit="%" />
            <KpiTile label="Điểm quiz TB" value={s.avgQuizScore} unit="%" />
            <KpiTile label="Tham gia live TB" value={s.avgAttendance} unit="%" />
          </div>

          <div className="bg-white/5 ring-1 ring-white/10 rounded-xl p-4">
            <p className="text-xs font-semibold text-slate-300 mb-2">Phân bố nguy cơ bỏ học</p>
            <RiskDistribution risk={s.risk} />
          </div>

          {students.length === 0 ? (
            <p className="text-center py-8 text-slate-500 text-sm">Lớp chưa có sinh viên</p>
          ) : (
            <div className="overflow-x-auto rounded-xl ring-1 ring-white/10">
              <table className="w-full text-sm">
                <thead className="bg-white/5 text-xs text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-3 py-2">Sinh viên</th>
                    <th className="text-left font-medium px-3 py-2">Tiến độ</th>
                    <th className="text-right font-medium px-3 py-2">Quiz</th>
                    <th className="text-right font-medium px-3 py-2">Bài tập</th>
                    <th className="text-right font-medium px-3 py-2">Live</th>
                    <th className="text-left font-medium px-3 py-2">Hoạt động</th>
                    <th className="text-left font-medium px-3 py-2">Nguy cơ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {students.map((st) => (
                    <tr key={st.studentId} className="hover:bg-white/[0.03]">
                      <td className="px-3 py-2">
                        <p className="text-white font-medium">{st.fullName}</p>
                        <p className="text-xs text-slate-500">{st.email || st.username}</p>
                      </td>
                      <td className="px-3 py-2"><Meter value={st.progress} /></td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-200">{st.avgQuizScore ?? '—'}{st.avgQuizScore != null && '%'}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-200">{st.avgAssignment ?? '—'}{st.avgAssignment != null && '%'}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-200">
                        {st.attendance.total ? `${st.attendance.present}/${st.attendance.total}` : '—'}
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-400">{fmtDate(st.lastActiveAt)}</td>
                      <td className="px-3 py-2"><RiskBadge level={st.riskLevel} reasons={st.riskReasons} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="text-[11px] text-slate-500">
            Nguy cơ được tính từ: tiến độ &lt; 40%, điểm quiz &lt; 50%, tham gia live &lt; 60%, không hoạt động &gt; 14 ngày.
            Có 1 dấu hiệu là "Trung bình", từ 2 dấu hiệu là "Cao". Di chuột vào nhãn nguy cơ để xem lý do.
          </p>
        </div>
      )}
    </Modal>
  );
}
