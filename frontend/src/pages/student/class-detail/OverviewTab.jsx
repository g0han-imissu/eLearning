import { useNavigate } from 'react-router-dom';
import {
  PlayCircle, FileText, HelpCircle, ClipboardList, Video as VideoIcon, Megaphone, BookOpen, Clock,
} from 'lucide-react';
import StatCard from '../../../components/ui/StatCard';
import { Button } from '../../../components/ui/FormField';
import { fmtDate } from './format';

/* ================= Tổng quan ================= */
export default function OverviewTab({ overview, classId, onGoTab }) {
  const navigate = useNavigate();
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Video bài giảng" value={overview.stats.videos} icon={VideoIcon} gradient="from-indigo-500 to-violet-600" light="bg-indigo-500/10 text-indigo-300" />
        <StatCard label="Tài liệu" value={overview.stats.documents} icon={FileText} gradient="from-blue-500 to-indigo-600" light="bg-blue-500/10 text-blue-300" />
        <StatCard label="Quiz" value={overview.stats.quizzes} icon={HelpCircle} gradient="from-amber-500 to-orange-600" light="bg-amber-500/10 text-amber-300" />
        <StatCard label="Bài tập" value={overview.stats.assignments} icon={ClipboardList} gradient="from-emerald-500 to-teal-600" light="bg-emerald-500/10 text-emerald-300" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tiếp tục học */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2"><PlayCircle size={16} className="text-indigo-300" /> Tiếp tục học</h3>
          {overview.continueLearning ? (
            <button
              onClick={() => navigate(`/student/lecture/${classId}`)}
              className="w-full text-left bg-white/5 hover:bg-white/10 rounded-xl px-4 py-3 transition-colors"
            >
              <p className="text-sm font-medium text-white">{overview.continueLearning.title}</p>
              <p className="text-xs text-slate-500 mt-0.5">{overview.continueLearning.module?.title}</p>
            </button>
          ) : (
            <Button size="sm" onClick={() => navigate(`/student/lecture/${classId}`)}><BookOpen size={14} /> Vào học</Button>
          )}
          {overview.pendingQuizzes > 0 && (
            <button onClick={() => onGoTab('quizzes')} className="mt-3 text-xs text-amber-300 hover:underline">
              ⚠ Bạn còn {overview.pendingQuizzes} quiz chưa làm
            </button>
          )}
        </div>

        {/* Thông báo mới nhất */}
        <div className="glass p-5">
          <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2"><Megaphone size={16} className="text-amber-300" /> Thông báo mới nhất</h3>
          {overview.latestAnnouncement ? (
            <button onClick={() => onGoTab('announcements')} className="w-full text-left bg-white/5 hover:bg-white/10 rounded-xl px-4 py-3 transition-colors">
              <p className="text-sm font-medium text-white">{overview.latestAnnouncement.title}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {overview.latestAnnouncement.author?.fullName} · {fmtDate(overview.latestAnnouncement.createdAt)}
              </p>
            </button>
          ) : <p className="text-sm text-slate-500">Chưa có thông báo nào</p>}
        </div>
      </div>

      {/* Bài tập sắp đến hạn */}
      {overview.upcomingAssignments?.length > 0 && (
        <div className="glass p-5">
          <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2"><Clock size={16} className="text-red-300" /> Sắp đến hạn</h3>
          <div className="space-y-2">
            {overview.upcomingAssignments.map((a) => (
              <button key={a.id} onClick={() => onGoTab('assignments')} className="w-full flex items-center justify-between bg-white/5 hover:bg-white/10 rounded-xl px-4 py-3 transition-colors">
                <span className="text-sm text-white">{a.title}</span>
                <span className="text-xs text-red-300">{fmtDate(a.deadline)} {a.submissions?.length > 0 && '· đã nộp ✓'}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
