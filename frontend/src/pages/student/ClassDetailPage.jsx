import { useCallback, useEffect, useState, createElement } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, HelpCircle, ClipboardList, Megaphone, Users, FolderOpen, LayoutDashboard, BookOpen, Award, Video,
} from 'lucide-react';
import * as studentApi from '../../api/student.api';
import { Button } from '../../components/ui/FormField';
import OverviewTab from './class-detail/OverviewTab';
import ContentsTab from './class-detail/ContentsTab';
import AssignmentsTab from './class-detail/AssignmentsTab';
import QuizzesTab from './class-detail/QuizzesTab';
import GradesTab from './class-detail/GradesTab';
import MembersTab from './class-detail/MembersTab';
import AnnouncementsTab from './class-detail/AnnouncementsTab';
import ResourcesTab from './class-detail/ResourcesTab';

const TABS = [
  { key: 'overview', label: 'Tổng quan', icon: LayoutDashboard },
  { key: 'contents', label: 'Bài học', icon: BookOpen },
  { key: 'assignments', label: 'Bài tập', icon: ClipboardList },
  { key: 'quizzes', label: 'Quiz', icon: HelpCircle },
  { key: 'grades', label: 'Điểm', icon: Award },
  { key: 'members', label: 'Thành viên', icon: Users },
  { key: 'announcements', label: 'Thông báo', icon: Megaphone },
  { key: 'resources', label: 'Tài nguyên', icon: FolderOpen },
];

export default function ClassDetailPage() {
  const { classId } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');

  // Gọi lại sau khi đánh dấu bài học hoặc nộp quiz để % ở đầu trang khớp ngay
  const loadOverview = useCallback(() => studentApi.getClassOverview(classId)
    .then((r) => setOverview(r.data))
    .catch((e) => setError(e.response?.data?.message || 'Không tải được lớp học')), [classId]);
  useEffect(() => { loadOverview(); }, [loadOverview]);

  if (error) {
    return (
      <div className="glass p-12 text-center text-slate-400">
        <p className="font-medium">{error}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/student')}>Quay lại</Button>
      </div>
    );
  }
  if (!overview) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-40 bg-white/10 rounded-3xl" />
        <div className="h-12 bg-white/10 rounded-2xl" />
        <div className="h-64 bg-white/10 rounded-2xl" />
      </div>
    );
  }

  const cls = overview.class;
  const progress = Math.min(100, Math.max(0, Number(overview.enrollment.progress) || 0));

  return (
    <div className="space-y-6">
      {/* Hero Class Header */}
      <div className="on-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-800 p-6 sm:p-8 text-white shadow-2xl shadow-indigo-900/35 ring-1 ring-inset ring-white/20">
        <div className="pointer-events-none absolute -right-12 -top-12 w-52 h-52 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute right-24 -bottom-10 w-40 h-40 rounded-full bg-fuchsia-400/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />

        <div className="relative">
          <div className="flex items-center justify-between gap-3 mb-4">
            <button
              onClick={() => navigate('/student')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white bg-white/15 hover:bg-white/20 backdrop-blur-md px-3 py-1.5 rounded-full ring-1 ring-white/20 transition-all cursor-pointer"
            >
              <ArrowLeft size={14} /> Lớp học của tôi
            </button>
            <button
              onClick={() => navigate(`/student/live/${classId}`)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold bg-emerald-500/90 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-full shadow-lg shadow-emerald-900/30 ring-1 ring-white/20 transition-all cursor-pointer"
            >
              <Video size={13} /> Vào phòng Live
            </button>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
            <div>
              <span className="inline-block font-mono text-xs font-bold bg-black/25 backdrop-blur-md px-2.5 py-1 rounded-lg ring-1 ring-white/20 mb-2.5">
                {cls.code}
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{cls.title}</h1>
              <p className="text-sm text-indigo-100/90 mt-1.5">
                {cls.course?.title} · Giảng viên: <span className="font-semibold text-white">{cls.teacher?.fullName}</span>
              </p>
            </div>

            <div className="bg-white/15 backdrop-blur-md rounded-2xl px-5 py-3.5 ring-1 ring-white/20 min-w-[210px]">
              <div className="flex items-baseline justify-between gap-4 mb-2">
                <span className="text-xs font-medium text-indigo-100/85">Tiến độ học tập</span>
                <span className="text-2xl font-extrabold tabular-nums">{progress.toFixed(0)}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-black/25 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-300 via-emerald-300 to-amber-200 rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="glass p-1.5 flex gap-1 overflow-x-auto">
        {TABS.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all cursor-pointer ${
              tab === key
                ? 'bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600 text-white shadow-md shadow-indigo-600/30 ring-1 ring-inset ring-white/20'
                : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            {createElement(icon, { size: 15 })} {label}
          </button>
        ))}
      </div>

      <div className="animate-page" key={tab}>
        {tab === 'overview' && <OverviewTab overview={overview} classId={classId} onGoTab={setTab} />}
        {tab === 'contents' && <ContentsTab classId={classId} onProgressChange={loadOverview} />}
        {tab === 'assignments' && <AssignmentsTab classId={classId} />}
        {tab === 'quizzes' && <QuizzesTab classId={classId} onProgressChange={loadOverview} />}
        {tab === 'grades' && <GradesTab classId={classId} />}
        {tab === 'members' && <MembersTab classId={classId} />}
        {tab === 'announcements' && <AnnouncementsTab classId={classId} />}
        {tab === 'resources' && <ResourcesTab classId={classId} />}
      </div>
    </div>
  );
}
