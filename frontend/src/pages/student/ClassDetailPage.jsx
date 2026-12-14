import { useEffect, useState } from 'react';
import { createElement } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, HelpCircle, ClipboardList, Megaphone, Users, FolderOpen, LayoutDashboard, BookOpen, Award,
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

  useEffect(() => {
    studentApi.getClassOverview(classId)
      .then((r) => setOverview(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Không tải được lớp học'));
  }, [classId]);

  if (error) {
    return (
      <div className="text-center py-16 text-slate-400">
        <p>{error}</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate('/student')}>Quay lại</Button>
      </div>
    );
  }
  if (!overview) return <p className="text-center py-16 text-slate-500">Đang tải...</p>;

  const cls = overview.class;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="glass p-5 sm:p-6">
        <button onClick={() => navigate('/student')} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white mb-3 transition-colors">
          <ArrowLeft size={14} /> Lớp học của tôi
        </button>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-indigo-300 font-semibold">{cls.code}</p>
            <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">{cls.title}</h1>
            <p className="text-sm text-slate-400 mt-1">
              {cls.course?.title} · GV: <span className="text-slate-200">{cls.teacher?.fullName}</span>
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-2xl font-bold text-white">{Number(overview.enrollment.progress).toFixed(0)}%</p>
              <p className="text-xs text-slate-400">tiến độ</p>
            </div>
            <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${overview.enrollment.progress}%` }} />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {TABS.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-colors ${
              tab === key ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            {createElement(icon, { size: 15 })} {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab overview={overview} classId={classId} onGoTab={setTab} />}
      {tab === 'contents' && <ContentsTab classId={classId} />}
      {tab === 'assignments' && <AssignmentsTab classId={classId} />}
      {tab === 'quizzes' && <QuizzesTab classId={classId} />}
      {tab === 'grades' && <GradesTab classId={classId} />}
      {tab === 'members' && <MembersTab classId={classId} />}
      {tab === 'announcements' && <AnnouncementsTab classId={classId} />}
      {tab === 'resources' && <ResourcesTab classId={classId} />}
    </div>
  );
}
