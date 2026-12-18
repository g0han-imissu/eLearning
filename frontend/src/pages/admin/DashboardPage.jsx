import { useEffect, useState, createElement } from 'react';
import { Users, BookOpen, GraduationCap, School, Clock, UserCheck, TrendingUp, ArrowUpRight, Sparkles } from 'lucide-react';
import { getUsers } from '../../api/users.api';
import { getPrograms, getCourses, getClasses } from '../../api/learning.api';
import { getLectures } from '../../api/content.api';
import useAuthStore from '../../stores/authStore';
import ClassKpiOverview from '../../components/report/ClassKpiOverview';

export default function AdminDashboard() {
  const user = useAuthStore((s) => s.user);
  const [stats, setStats] = useState(null);
  const [recentUsers, setRecentUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      getUsers(),
      getPrograms({ limit: 100 }),
      getCourses({ limit: 100 }),
      getClasses({ limit: 100 }),
      getLectures({ limit: 100 }),
    ]).then(([usersRes, programsRes, coursesRes, classesRes, lecturesRes]) => {
      const users = usersRes.status === 'fulfilled' ? (usersRes.value.data || []) : [];
      const programs = programsRes.status === 'fulfilled' ? (programsRes.value.data?.data || []) : [];
      const courses = coursesRes.status === 'fulfilled' ? (coursesRes.value.data?.data || []) : [];
      const classes = classesRes.status === 'fulfilled' ? (classesRes.value.data?.data || []) : [];
      const lectures = lecturesRes.status === 'fulfilled' ? (lecturesRes.value.data?.data || []) : [];

      setStats({
        totalUsers: users.length,
        activeUsers: users.filter(u => u.status === 'ACTIVE').length,
        pendingUsers: users.filter(u => u.status === 'PENDING').length,
        teachers: users.filter(u => u.roles?.some(r => r.role?.name === 'TEACHER')).length,
        students: users.filter(u => u.roles?.some(r => r.role?.name === 'STUDENT')).length,
        programs: programs.length,
        courses: courses.length,
        classes: classes.length,
        openClasses: classes.filter(c => c.status === 'OPEN').length,
        lectures: lectures.length,
      });
      setRecentUsers(users.slice(0, 8));
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-7 animate-pulse">
        <div className="h-36 bg-white/10 rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-32 bg-white/10 rounded-2xl" />)}
        </div>
      </div>
    );
  }
  if (!stats) return <div className="text-rose-400 text-sm">Không thể tải dữ liệu. Vui lòng thử lại.</div>;

  const cards = [
    { label: 'Tổng người dùng', value: stats.totalUsers, sub: `${stats.activeUsers} hoạt động`, icon: Users, gradient: 'from-sky-500 to-blue-600', light: 'bg-sky-500/15 text-sky-300' },
    { label: 'Chờ kích hoạt', value: stats.pendingUsers, sub: 'Cần xét duyệt', icon: Clock, gradient: 'from-amber-500 to-orange-500', light: 'bg-amber-500/15 text-amber-300' },
    { label: 'Giảng viên', value: stats.teachers, sub: `${stats.students} học viên`, icon: UserCheck, gradient: 'from-emerald-500 to-teal-500', light: 'bg-emerald-500/15 text-emerald-300' },
    { label: 'Lớp học', value: stats.classes, sub: `${stats.openClasses} đang mở`, icon: School, gradient: 'from-purple-500 to-violet-600', light: 'bg-purple-500/15 text-purple-300' },
    { label: 'Chương trình', value: stats.programs, sub: `${stats.courses} môn học`, icon: BookOpen, gradient: 'from-indigo-500 to-blue-600', light: 'bg-indigo-500/15 text-indigo-300' },
    { label: 'Bài giảng', value: stats.lectures, sub: 'Tổng bài giảng', icon: GraduationCap, gradient: 'from-rose-500 to-pink-500', light: 'bg-rose-500/15 text-rose-300' },
  ];

  const statusColor = { ACTIVE: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/25', PENDING: 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/25', INACTIVE: 'bg-white/10 text-slate-400 ring-1 ring-white/10' };
  const statusDot = { ACTIVE: 'bg-emerald-400', PENDING: 'bg-amber-400', INACTIVE: 'bg-slate-400' };
  const statusLabel = { ACTIVE: 'Hoạt động', PENDING: 'Chờ duyệt', INACTIVE: 'Vô hiệu' };
  const roleColor = { ADMIN: 'bg-purple-500/15 text-purple-300 ring-1 ring-purple-400/25', ORG_ADMIN: 'bg-purple-500/15 text-purple-300 ring-1 ring-purple-400/25', TEACHER: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/25', STUDENT: 'bg-white/10 text-slate-300 ring-1 ring-white/10' };
  const roleLabel = { ADMIN: 'Quản trị', ORG_ADMIN: 'Quản trị', TEACHER: 'Giảng viên', STUDENT: 'Học viên' };

  return (
    <div className="space-y-8">
      {/* Hero banner */}
      <div className="on-dark-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-800 px-6 py-7 sm:px-8 sm:py-9 text-white shadow-2xl shadow-indigo-900/35 ring-1 ring-inset ring-white/20">
        <div className="pointer-events-none absolute -right-12 -top-12 w-56 h-56 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="pointer-events-none absolute right-24 -bottom-10 w-44 h-44 rounded-full bg-fuchsia-400/25 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 backdrop-blur-md px-3 py-1 rounded-full mb-3.5 ring-1 ring-white/20">
              <Sparkles size={12} className="text-amber-200" /> Tổng quan hệ thống
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Xin chào{user?.fullName ? `, ${user.fullName}` : ''}
            </h1>
            <p className="text-sm text-indigo-100/90 mt-2 max-w-xl leading-relaxed">
              Bức tranh toàn cảnh về người dùng, chương trình đào tạo, lớp học và chỉ số KPI trong tổ chức của bạn.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="bg-white/12 backdrop-blur-md rounded-2xl px-4 py-3 ring-1 ring-white/20 min-w-[125px]">
              <p className="text-[11px] text-indigo-100/75 font-medium">Lớp đang mở</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{stats.openClasses}</p>
            </div>
            <div className="bg-white/12 backdrop-blur-md rounded-2xl px-4 py-3 ring-1 ring-white/20 min-w-[125px]">
              <p className="text-[11px] text-indigo-100/75 font-medium">Đang hoạt động</p>
              <p className="text-2xl font-extrabold tabular-nums mt-0.5">{stats.activeUsers}</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map(({ label, value, sub, icon, gradient, light }) => (
          <div key={label} className="group relative glass-interactive p-5 overflow-hidden">
            <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${gradient} opacity-90`} />
            <div className={`pointer-events-none absolute -right-10 -top-10 w-28 h-28 rounded-full bg-gradient-to-br ${gradient} opacity-[0.12] blur-2xl group-hover:opacity-25 transition-opacity duration-300`} />
            <div className="relative flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg shadow-black/30 ring-1 ring-white/20 group-hover:scale-105 transition-transform duration-200`}>
                {createElement(icon, { size: 22, className: 'text-white' })}
              </div>
              <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ring-1 ring-inset ring-white/10 ${light}`}>{sub}</span>
            </div>
            <p className="relative text-3xl font-extrabold text-white mb-0.5 tracking-tight tabular-nums">{value}</p>
            <p className="relative text-sm text-slate-400 flex items-center gap-1">
              {label}
              <ArrowUpRight size={14} className="text-slate-600 group-hover:text-indigo-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
            </p>
          </div>
        ))}
      </div>

      {/* KPI học tập theo lớp + cảnh báo nguy cơ bỏ học */}
      <ClassKpiOverview />

      {/* Recent users table */}
      <div className="glass overflow-hidden">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <h2 className="font-bold text-white flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
              <TrendingUp size={16} />
            </span>
            Người dùng mới nhất
          </h2>
          <span className="text-xs font-medium text-slate-400 bg-white/[0.05] px-2.5 py-1 rounded-full">
            {recentUsers.length} người dùng
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead>
              <tr className="bg-white/[0.04] border-b border-white/10">
                {['Người dùng', 'Email', 'Vai trò', 'Trạng thái'].map(h => (
                  <th key={h} className="text-left px-6 py-3.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.07]">
              {recentUsers.map(u => (
                <tr key={u.id} className="hover:bg-white/[0.05] transition-colors">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500/30 to-violet-500/30 ring-1 ring-white/15 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {u.avatarUrl
                          ? <img src={u.avatarUrl} alt="" className="w-full h-full object-cover" />
                          : <span className="text-xs font-bold text-indigo-200">{u.fullName?.[0]?.toUpperCase()}</span>}
                      </div>
                      <span className="font-semibold text-white">{u.fullName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3.5 text-slate-400">{u.email}</td>
                  <td className="px-6 py-3.5">
                    <div className="flex gap-1.5 flex-wrap">
                      {u.roles?.map(r => (
                        <span key={r.role?.name} className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${roleColor[r.role?.name] || 'bg-white/10 text-slate-300'}`}>
                          {roleLabel[r.role?.name] || r.role?.name}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-6 py-3.5">
                    <span className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold ${statusColor[u.status]}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${statusDot[u.status] || 'bg-slate-400'}`} />
                      {statusLabel[u.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
