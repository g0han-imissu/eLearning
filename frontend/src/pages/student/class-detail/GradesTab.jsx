import { useEffect, useState } from 'react';
import { HelpCircle, BookOpen, Award } from 'lucide-react';
import * as studentApi from '../../../api/student.api';
import Badge from '../../../components/ui/Badge';
import StatCard from '../../../components/ui/StatCard';

/* ================= Điểm ================= */
export default function GradesTab({ classId }) {
  const [data, setData] = useState(null);
  useEffect(() => { studentApi.getClassGrades(classId).then((r) => setData(r.data)); }, [classId]);
  if (!data) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Tiến độ" value={`${Number(data.summary.progress).toFixed(0)}%`} icon={BookOpen} gradient="from-indigo-500 to-violet-600" light="bg-indigo-500/10 text-indigo-300" />
        <StatCard label="Điểm quiz TB" value={Number(data.summary.avgScore).toFixed(1)} icon={HelpCircle} gradient="from-amber-500 to-orange-600" light="bg-amber-500/10 text-amber-300" />
        <StatCard label="Trạng thái" value={{ ENROLLED: 'Đang học', IN_PROGRESS: 'Đang học', COMPLETED: 'Hoàn thành' }[data.summary.status] || data.summary.status} icon={Award} gradient="from-emerald-500 to-teal-600" light="bg-emerald-500/10 text-emerald-300" />
      </div>

      <div className="glass overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10"><h3 className="font-semibold text-white text-sm">Quiz</h3></div>
        {data.quizzes.length === 0 ? <p className="text-center py-8 text-slate-500 text-sm">Chưa có quiz</p> : (
          <div className="divide-y divide-white/10">
            {data.quizzes.map((q, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <span className="text-sm text-slate-200">{q.title}</span>
                <span className="text-sm">
                  {q.bestScore !== null
                    ? <Badge variant={q.passed ? 'green' : 'red'}>{Number(q.bestScore).toFixed(0)}%</Badge>
                    : <span className="text-slate-500 text-xs">Chưa làm</span>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10"><h3 className="font-semibold text-white text-sm">Bài tập</h3></div>
        {data.assignments.length === 0 ? <p className="text-center py-8 text-slate-500 text-sm">Chưa có bài tập</p> : (
          <div className="divide-y divide-white/10">
            {data.assignments.map((a, i) => (
              <div key={i} className="px-5 py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-200">{a.title}</span>
                  <span className="text-sm font-semibold text-white">
                    {a.score !== null ? `${a.score}/${a.maxScore}` : <span className="text-slate-500 text-xs font-normal">{a.status === 'SUBMITTED' ? 'Chờ chấm' : 'Chưa nộp'}</span>}
                  </span>
                </div>
                {a.feedback && <p className="text-xs text-indigo-300 mt-1">💬 {a.feedback}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
