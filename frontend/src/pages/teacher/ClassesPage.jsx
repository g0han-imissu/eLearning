import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Video, Users, Calendar, CheckCircle, XCircle, Bell, BarChart2, Award,
  BookOpen, ClipboardList, Megaphone, FileSpreadsheet, Sparkles,
} from 'lucide-react';
import { getMyClasses, getClassStudents, getClassRequests, handleEnrollmentRequest } from '../../api/teacher.api';
import useAuthStore from '../../stores/authStore';
import Modal from '../../components/ui/Modal';
import AssignmentsModal from '../../components/teacher/AssignmentsModal';
import AnnouncementsModal from '../../components/teacher/AnnouncementsModal';
import ClassReportModal from '../../components/report/ClassReportModal';

const COVER_GRADIENTS = [
  'from-indigo-600 via-violet-600 to-purple-700',
  'from-sky-500 via-blue-600 to-indigo-600',
  'from-emerald-500 via-teal-600 to-cyan-600',
  'from-rose-500 via-pink-500 to-fuchsia-600',
];

function ProgressBar({ value }) {
  const pct = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex-1 h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-indigo-400 via-violet-400 to-sky-400 rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-semibold text-slate-400 w-9 text-right tabular-nums">{pct.toFixed(0)}%</span>
    </div>
  );
}

export default function TeacherClassesPage() {
  const user = useAuthStore((s) => s.user);
  const [classes, setClasses] = useState([]);
  const [pendingMap, setPendingMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [studentsModal, setStudentsModal] = useState(null);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [expandedClass, setExpandedClass] = useState(null);
  const [assignmentsModal, setAssignmentsModal] = useState(null);
  const [announcementsModal, setAnnouncementsModal] = useState(null);
  const [reportModal, setReportModal] = useState(null);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    const res = await getMyClasses();
    const list = res.data.data || res.data || [];
    setClasses(list);
    setLoading(false);

    const results = await Promise.all(
      list.map(cls =>
        getClassRequests(cls.id)
          .then(r => ({ id: cls.id, requests: r.data }))
          .catch(() => ({ id: cls.id, requests: [] }))
      )
    );
    const map = {};
    results.forEach(r => { map[r.id] = r.requests; });
    setPendingMap(map);
  }, []);

  useEffect(() => { load(); }, [load]);

  const openStudents = async (cls) => {
    setStudentsLoading(true);
    setStudentsModal({ classTitle: cls.title, metrics: null, enrollments: [] });
    try {
      const r = await getClassStudents(cls.id);
      setStudentsModal({ classTitle: cls.title, ...r.data });
    } finally { setStudentsLoading(false); }
  };

  const handleApprove = async (classId, studentId) => {
    await handleEnrollmentRequest(classId, studentId, 'approve');
    load();
  };
  const handleReject = async (classId, studentId) => {
    await handleEnrollmentRequest(classId, studentId, 'reject');
    load();
  };

  const totalPending = Object.values(pendingMap).reduce((s, r) => s + r.length, 0);
  const totalStudents = classes.reduce((s, c) => s + (c._count?.enrollments ?? 0), 0);

  const statusColor = {
    ENROLLED: 'bg-sky-500/15 text-sky-300',
    IN_PROGRESS: 'bg-amber-500/15 text-amber-300',
    COMPLETED: 'bg-emerald-500/15 text-emerald-300',
    DROPPED: 'bg-white/10 text-slate-400',
  };
  const statusLabel = { ENROLLED: 'Đã ghi danh', IN_PROGRESS: 'Đang học', COMPLETED: 'Hoàn thành', DROPPED: 'Đã rời' };

  if (loading) {
    return (
      <div className="space-y-7 animate-pulse">
        <div className="h-36 bg-white/10 rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => <div key={i} className="h-64 bg-white/10 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <div className="on-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-800 px-6 py-7 sm:px-8 sm:py-8 text-white shadow-2xl shadow-indigo-900/35 ring-1 ring-inset ring-white/20">
        <div className="pointer-events-none absolute -right-12 -top-12 w-52 h-52 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute right-24 -bottom-10 w-40 h-40 rounded-full bg-fuchsia-400/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 backdrop-blur-md px-3 py-1 rounded-full mb-3 ring-1 ring-white/20">
              <Sparkles size={12} className="text-amber-200" /> Không gian giảng dạy
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Lớp học của tôi{user?.fullName ? ` — ${user.fullName}` : ''}
            </h1>
            <p className="text-sm text-indigo-100/90 mt-1.5 max-w-xl">
              Quản lý lớp đang giảng dạy, duyệt học viên, giao bài tập, xem báo cáo KPI và mở phòng dạy trực tuyến.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="bg-white/12 backdrop-blur-md rounded-2xl px-4 py-3 ring-1 ring-white/20 min-w-[110px]">
              <p className="text-[11px] text-indigo-100/80 font-medium">Lớp phụ trách</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{classes.length}</p>
            </div>
            <div className="bg-white/12 backdrop-blur-md rounded-2xl px-4 py-3 ring-1 ring-white/20 min-w-[110px]">
              <p className="text-[11px] text-indigo-100/80 font-medium">Tổng học viên</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{totalStudents}</p>
            </div>
            {totalPending > 0 && (
              <div className="bg-amber-400/20 backdrop-blur-md rounded-2xl px-4 py-3 ring-1 ring-amber-300/40 min-w-[125px]">
                <p className="text-[11px] text-amber-100 font-medium flex items-center gap-1">
                  <Bell size={11} /> Chờ duyệt
                </p>
                <p className="text-2xl font-extrabold tabular-nums mt-0.5 text-amber-200">{totalPending}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {classes.length === 0 ? (
        <div className="glass p-14 text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center mx-auto mb-4">
            <BookOpen size={30} />
          </div>
          <p className="font-bold text-white text-base">Chưa có lớp học nào được phân công</p>
          <p className="text-xs text-slate-400 mt-1">Liên hệ quản trị viên tổ chức để được gán lớp giảng dạy.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {classes.map((cls, idx) => {
            const requests = pendingMap[cls.id] || [];
            const isExpanded = expandedClass === cls.id;
            const cover = COVER_GRADIENTS[idx % COVER_GRADIENTS.length];
            return (
              <div key={cls.id} className="group glass-interactive overflow-hidden flex flex-col">
                {/* Gradient cover header */}
                <div className={`on-dark-surface relative h-24 bg-gradient-to-br ${cover} p-4 flex flex-col justify-between overflow-hidden`}>
                  <div
                    className="pointer-events-none absolute inset-0 opacity-15"
                    style={{
                      backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                      backgroundSize: '16px 16px',
                    }}
                  />
                  <div className="relative flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono font-bold text-white bg-black/25 backdrop-blur-md px-2.5 py-1 rounded-lg ring-1 ring-white/20">
                      {cls.code}
                    </span>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-black/25 backdrop-blur-md text-white ring-1 ring-white/20">
                      {cls.status === 'OPEN' ? 'Đang mở' : cls.status === 'DRAFT' ? 'Nháp' : cls.status}
                    </span>
                  </div>
                  <p className="relative text-xs font-medium text-white/90 truncate">{cls.course?.title}</p>
                </div>

                {/* Card body */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-white text-base leading-snug mb-2 group-hover:text-indigo-300 transition-colors">
                      {cls.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mb-5">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08]">
                        <Users size={13} className="text-indigo-400" /> {cls._count?.enrollments ?? 0} học viên
                      </span>
                      {cls.startDate && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/[0.08]">
                          <Calendar size={13} className="text-sky-400" /> {new Date(cls.startDate).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {requests.length > 0 && (
                      <button
                        onClick={() => setExpandedClass(isExpanded ? null : cls.id)}
                        className="w-full flex items-center justify-between bg-amber-500/12 hover:bg-amber-500/20 border border-amber-400/25 text-amber-300 text-xs font-semibold rounded-xl px-3.5 py-2.5 transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5"><Bell size={13} /> {requests.length} yêu cầu chờ duyệt</span>
                        <span>{isExpanded ? '▲' : '▼'}</span>
                      </button>
                    )}

                    <button
                      onClick={() => openStudents(cls)}
                      className="w-full flex items-center justify-center gap-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-semibold rounded-xl py-2.5 transition-all cursor-pointer"
                    >
                      <BarChart2 size={14} className="text-indigo-400" /> Quản lý học viên
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setAssignmentsModal(cls)}
                        className="flex items-center justify-center gap-1.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-semibold rounded-xl py-2.5 transition-all cursor-pointer"
                      >
                        <ClipboardList size={13} className="text-sky-400" /> Bài tập
                      </button>
                      <button
                        onClick={() => setAnnouncementsModal(cls)}
                        className="flex items-center justify-center gap-1.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-semibold rounded-xl py-2.5 transition-all cursor-pointer"
                      >
                        <Megaphone size={13} className="text-amber-400" /> Thông báo
                      </button>
                    </div>

                    <button
                      onClick={() => setReportModal(cls)}
                      className="w-full flex items-center justify-center gap-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-200 text-xs font-semibold rounded-xl py-2.5 transition-all cursor-pointer"
                    >
                      <FileSpreadsheet size={14} className="text-emerald-400" /> Báo cáo &amp; xuất Excel
                    </button>

                    <button
                      onClick={() => navigate(`/teacher/live/${cls.id}`)}
                      className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600 hover:brightness-110 text-white text-xs font-semibold rounded-xl py-2.5 shadow-lg shadow-indigo-600/30 ring-1 ring-inset ring-white/20 transition-all cursor-pointer"
                    >
                      <Video size={14} /> Vào phòng dạy
                    </button>
                  </div>
                </div>

                {/* Pending requests panel */}
                {isExpanded && requests.length > 0 && (
                  <div className="border-t border-white/10 bg-amber-500/[0.06] p-4 space-y-2">
                    <p className="text-xs font-bold text-amber-300 uppercase tracking-wide mb-2">Yêu cầu tham gia</p>
                    {requests.map(req => (
                      <div key={req.student?.id} className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2.5 border border-white/10">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-amber-500/15 flex items-center justify-center text-xs font-bold text-amber-300 flex-shrink-0">
                            {req.student?.fullName?.[0]}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-100 truncate">{req.student?.fullName}</p>
                            <p className="text-xs text-slate-500 truncate">{req.student?.email}</p>
                          </div>
                        </div>
                        <div className="flex gap-1.5 flex-shrink-0 ml-2">
                          <button onClick={() => handleApprove(cls.id, req.student?.id)} className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 transition-colors cursor-pointer" title="Duyệt"><CheckCircle size={14} /></button>
                          <button onClick={() => handleReject(cls.id, req.student?.id)} className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 transition-colors cursor-pointer" title="Từ chối"><XCircle size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Students modal */}
      {studentsModal && (
        <Modal title={`Học viên — ${studentsModal.classTitle}`} onClose={() => setStudentsModal(null)}>
          {studentsLoading ? (
            <p className="text-slate-500 text-sm py-8 text-center">Đang tải...</p>
          ) : (
            <div className="space-y-4">
              {studentsModal.metrics && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Tổng', value: studentsModal.metrics.totalStudents, color: 'text-indigo-300', bg: 'bg-indigo-500/10' },
                    { label: 'Đang học', value: studentsModal.metrics.inProgressStudents, color: 'text-amber-300', bg: 'bg-amber-500/10' },
                    { label: 'Hoàn thành', value: studentsModal.metrics.completedStudents, color: 'text-emerald-300', bg: 'bg-emerald-500/10' },
                    { label: 'TB tiến độ', value: `${Math.round(studentsModal.metrics.avgProgress)}%`, color: 'text-sky-300', bg: 'bg-sky-500/10' },
                  ].map(s => (
                    <div key={s.label} className={`${s.bg} rounded-xl p-3 text-center border border-white/10`}>
                      <p className={`text-xl font-extrabold tabular-nums ${s.color}`}>{s.value}</p>
                      <p className="text-xs text-slate-400 mt-1">{s.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {(studentsModal.enrollments || []).length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-6">Chưa có học viên nào.</p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {(studentsModal.enrollments || []).map(enr => (
                    <div key={enr.id || enr.student?.id} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-500/15 border border-white/10 flex items-center justify-center text-xs font-bold text-indigo-300">
                            {enr.student?.fullName?.[0]}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-100">{enr.student?.fullName}</p>
                            <p className="text-xs text-slate-500">{enr.student?.email}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="flex items-center gap-1 text-xs font-semibold text-amber-300">
                            <Award size={11} /> {Number(enr.avgScore).toFixed(0)}đ
                          </span>
                          <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${statusColor[enr.status] || 'bg-white/10 text-slate-400'}`}>
                            {statusLabel[enr.status] || enr.status}
                          </span>
                        </div>
                      </div>
                      <ProgressBar value={Number(enr.progress)} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Modal>
      )}

      {assignmentsModal && <AssignmentsModal classItem={assignmentsModal} onClose={() => setAssignmentsModal(null)} />}
      {announcementsModal && <AnnouncementsModal classItem={announcementsModal} onClose={() => setAnnouncementsModal(null)} />}
      {reportModal && <ClassReportModal classItem={reportModal} onClose={() => setReportModal(null)} />}
    </div>
  );
}
