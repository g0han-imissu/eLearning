import { useCallback, useEffect, useMemo, useState } from 'react';
import { FileText, ListChecks, BarChart3, AlertTriangle, Clock, Shuffle } from 'lucide-react';
import { listQuizzes, getQuizAttempts } from '../../api/quiz.api';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import { Select } from '../../components/ui/FormField';
import QuizEditorModal from '../../components/quiz/QuizEditorModal';
import { Meter } from '../../components/report/ReportParts';

const fmtDate = (d) => (d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const fmtDur = (s) => `${Math.floor(s / 60)}p ${s % 60}s`;

// Kỳ thi online: mọi bài kiểm tra trong bài giảng (GV: của mình, Org Admin: cả tổ chức)
// — cài đặt, thống kê điểm, và cảnh báo lần làm có dấu hiệu gian lận (rời tab nhiều lần)
export default function ExamsPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [editing, setEditing] = useState(null);
  const [attemptsOf, setAttemptsOf] = useState(null);
  const [attempts, setAttempts] = useState(null);

  const load = useCallback(() => {
    listQuizzes()
      .then((r) => setItems(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Không tải được danh sách kỳ thi'));
  }, []);
  useEffect(() => { load(); }, [load]);

  const classes = useMemo(() => {
    const m = new Map();
    (items || []).forEach((q) => q.class && m.set(q.class.id, q.class));
    return [...m.values()];
  }, [items]);

  const shown = (items || []).filter((q) => !classFilter || q.class?.id === classFilter);

  const openAttempts = async (q) => {
    setAttemptsOf(q);
    setAttempts(null);
    const r = await getQuizAttempts(q.id);
    setAttempts(r.data);
  };

  return (
    <div className="space-y-7">
      <PageHeader title="Kì thi online" subtitle="Bài kiểm tra có giới hạn thời gian, chấm tự động và cảnh báo gian lận" icon={<FileText size={20} />} />

      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-4 py-3 text-sm">{error}</div>}
      {!items && !error && <p className="text-slate-500 text-sm">Đang tải...</p>}

      {items && (
        <div className="glass overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center gap-3 justify-between">
            <p className="text-sm text-slate-300">{shown.length} bài kiểm tra</p>
            <div className="w-64">
              <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                <option value="">Tất cả lớp</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
              </Select>
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-slate-500">
              Chưa có bài kiểm tra. Giảng viên tạo nội dung loại "Bài kiểm" trong trang Bài giảng, rồi bấm biểu tượng soạn câu hỏi.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[900px]">
                <thead className="bg-white/[0.04] text-xs text-slate-400">
                  <tr>
                    <th className="text-left font-medium px-6 py-2.5">Bài kiểm tra</th>
                    <th className="text-left font-medium px-3 py-2.5">Quy định</th>
                    <th className="text-right font-medium px-3 py-2.5">SV đã làm</th>
                    <th className="text-right font-medium px-3 py-2.5">Điểm TB</th>
                    <th className="text-left font-medium px-3 py-2.5">Tỉ lệ đạt</th>
                    <th className="text-left font-medium px-3 py-2.5">Nghi vấn</th>
                    <th className="px-6 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {shown.map((q) => (
                    <tr key={q.id} className="hover:bg-white/[0.03] align-top">
                      <td className="px-6 py-3">
                        <p className="text-white font-medium">{q.title}</p>
                        <p className="text-xs text-slate-500">{q.class ? `${q.class.code} · ` : ''}{q.lecture} · {q.questionCount} câu{!q.isPublished && ' · Chưa xuất bản'}</p>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-300 space-y-0.5">
                        <p className="flex items-center gap-1"><Clock size={12} />{q.timeLimitMin ? `${q.timeLimitMin} phút` : 'Không giới hạn'}</p>
                        <p>Đạt ≥ {q.passScore}%{q.maxAttempts ? ` · ${q.maxAttempts} lượt` : ''}</p>
                        {q.shuffleQuestions && <p className="flex items-center gap-1"><Shuffle size={12} />Xáo câu</p>}
                        {q.deadline && <p>Hạn {fmtDate(q.deadline)}</p>}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-200">{q.stats.studentCount}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-200">{q.stats.avgBestScore ?? '—'}{q.stats.avgBestScore != null && '%'}</td>
                      <td className="px-3 py-3"><Meter value={q.stats.passRate} /></td>
                      <td className="px-3 py-3 text-xs">
                        {q.stats.suspiciousAttempts > 0 ? (
                          <span className="inline-flex items-center gap-1 text-amber-200"><AlertTriangle size={12} />{q.stats.suspiciousAttempts} lần làm</span>
                        ) : <span className="text-slate-500">Không</span>}
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap space-x-3">
                        <button onClick={() => openAttempts(q)} className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-indigo-200"><BarChart3 size={13} />Kết quả</button>
                        <button onClick={() => setEditing(q.id)} className="inline-flex items-center gap-1 text-xs text-violet-300 hover:text-violet-200"><ListChecks size={13} />Soạn</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {editing && <QuizEditorModal quizId={editing} onClose={() => { setEditing(null); load(); }} />}

      {attemptsOf && (
        <Modal title={`Kết quả — ${attemptsOf.title}`} subtitle="Điểm do server chấm. Lần làm rời tab ≥ 3 lần được đánh dấu nghi vấn." onClose={() => setAttemptsOf(null)} size="xl">
          {!attempts ? <p className="py-8 text-center text-slate-500 text-sm">Đang tải...</p>
            : attempts.length === 0 ? <p className="py-8 text-center text-slate-500 text-sm">Chưa có lượt làm bài nào</p>
            : (
              <div className="overflow-x-auto rounded-xl ring-1 ring-white/10">
                <table className="w-full text-sm">
                  <thead className="bg-white/5 text-xs text-slate-400">
                    <tr>
                      <th className="text-left font-medium px-3 py-2">Sinh viên</th>
                      <th className="text-right font-medium px-3 py-2">Điểm</th>
                      <th className="text-left font-medium px-3 py-2">Kết quả</th>
                      <th className="text-right font-medium px-3 py-2">Thời gian làm</th>
                      <th className="text-right font-medium px-3 py-2">Rời tab</th>
                      <th className="text-left font-medium px-3 py-2">Nộp lúc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {attempts.map((a) => (
                      <tr key={a.id} className={a.suspicious ? 'bg-amber-500/[0.06]' : ''}>
                        <td className="px-3 py-2">
                          <p className="text-white">{a.student.fullName}</p>
                          <p className="text-xs text-slate-500">{a.student.email || a.student.username}</p>
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-200">{a.score}%</td>
                        <td className="px-3 py-2 text-xs">{a.passed ? <span className="text-emerald-300">Đạt</span> : <span className="text-red-300">Chưa đạt</span>}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-300">{fmtDur(a.durationSec)}</td>
                        <td className="px-3 py-2 text-right">
                          {a.suspicious ? (
                            <span className="inline-flex items-center gap-1 text-amber-200 text-xs"><AlertTriangle size={12} />{a.focusLostCount} · Nghi vấn</span>
                          ) : <span className="tabular-nums text-slate-400">{a.focusLostCount}</span>}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-400">{fmtDate(a.submittedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </Modal>
      )}
    </div>
  );
}
