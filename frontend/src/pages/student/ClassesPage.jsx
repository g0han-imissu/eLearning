import { useEffect, useState, createElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Video, LogIn, Clock, TrendingUp, Award, CheckCircle, GraduationCap, Sparkles, ArrowRight } from 'lucide-react';
import { getMyEnrollments, joinClassByCode } from '../../api/student.api';
import useAuthStore from '../../stores/authStore';

const COVER_GRADIENTS = [
  'from-indigo-500 via-violet-500 to-purple-600',
  'from-sky-500 via-blue-600 to-indigo-600',
  'from-emerald-500 via-teal-500 to-cyan-600',
  'from-rose-500 via-pink-500 to-fuchsia-600',
  'from-amber-500 via-orange-500 to-rose-500',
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
      <span className="text-xs font-semibold text-indigo-200 w-9 text-right tabular-nums">{pct.toFixed(0)}%</span>
    </div>
  );
}

export default function StudentClassesPage() {
  const user = useAuthStore((s) => s.user);
  const [enrollments, setEnrollments] = useState([]);
  const [kpi, setKpi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [joinMsg, setJoinMsg] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);
  const navigate = useNavigate();

  const load = async () => {
    try {
      // /student/enrollments trả kèm môn học và giảng viên (/student/me không có giảng viên)
      const enrs = (await getMyEnrollments()).data || [];
      const active = enrs.filter(e => e.status !== 'PENDING' && e.status !== 'DROPPED');
      setKpi({
        total: active.length,
        completed: active.filter(e => e.status === 'COMPLETED').length,
        avgProgress: active.length ? Math.round(active.reduce((s, e) => s + Number(e.progress), 0) / active.length) : 0,
        avgScore: active.length ? Math.round(active.reduce((s, e) => s + Number(e.avgScore), 0) / active.length) : 0,
      });
      setEnrollments(enrs);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleJoin = async () => {
    if (!joinCode.trim()) return;
    setJoining(true); setJoinMsg(''); setJoinError('');
    try {
      const r = await joinClassByCode(joinCode.trim().toUpperCase());
      setJoinMsg(r.data.message);
      setJoinCode('');
      load();
    } catch (e) {
      setJoinError(e.response?.data?.message || 'Lỗi tham gia lớp');
    } finally { setJoining(false); }
  };

  const active = enrollments.filter(e => e.status !== 'PENDING' && e.status !== 'DROPPED');
  const pending = enrollments.filter(e => e.status === 'PENDING');

  if (loading) {
    return (
      <div className="space-y-7 animate-pulse">
        <div className="h-36 bg-white/10 rounded-3xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-white/10 rounded-2xl" />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => <div key={i} className="h-56 bg-white/10 rounded-2xl" />)}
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
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 backdrop-blur-md px-3 py-1 rounded-full mb-3 ring-1 ring-white/20">
            <Sparkles size={12} className="text-amber-200" /> Không gian học tập
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Chào{user?.fullName ? `, ${user.fullName}` : ' bạn'} — Lớp học của tôi
          </h1>
          <p className="text-sm text-indigo-100/90 mt-1.5 max-w-xl">
            Theo dõi tiến độ học tập, bài giảng, bài kiểm tra và tham gia lớp trực tuyến ngay tại đây.
          </p>
        </div>
      </div>

      {/* KPI stats */}
      {kpi && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Đang theo học', value: kpi.total, icon: BookOpen, gradient: 'from-indigo-500 to-violet-600' },
            { label: 'Đã hoàn thành', value: kpi.completed, icon: CheckCircle, gradient: 'from-emerald-500 to-teal-600' },
            { label: 'Tiến độ TB', value: `${kpi.avgProgress}%`, icon: TrendingUp, gradient: 'from-sky-500 to-blue-600' },
            { label: 'Điểm TB', value: `${kpi.avgScore}đ`, icon: Award, gradient: 'from-amber-500 to-orange-500' },
          ].map(({ label, value, icon, gradient }) => (
            <div key={label} className="group relative glass-interactive p-4.5 flex items-center gap-4 overflow-hidden">
              <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${gradient} opacity-90`} />
              <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center flex-shrink-0 shadow-lg shadow-black/30 ring-1 ring-white/20 group-hover:scale-105 transition-transform`}>
                {createElement(icon, { size: 20, className: 'text-white' })}
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-extrabold text-white tabular-nums leading-tight">{value}</p>
                <p className="text-xs text-slate-400 mt-0.5 truncate">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Join by code */}
      <div className="glass p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
          <p className="text-sm font-bold text-white flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center">
              <LogIn size={16} />
            </span>
            Tham gia lớp học mới bằng mã lớp
          </p>
          <span className="text-xs text-slate-500">Ví dụ: WEB01, CSDL01</span>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            placeholder="Nhập mã lớp của bạn..."
            className="flex-1 bg-white/[0.05] border border-white/12 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400/50 focus:border-indigo-400/60 font-mono tracking-widest transition-all"
          />
          <button
            onClick={handleJoin}
            disabled={joining || !joinCode.trim()}
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-600 hover:brightness-110 disabled:opacity-50 text-white text-sm font-semibold px-6 py-3 rounded-xl shadow-lg shadow-indigo-600/30 ring-1 ring-inset ring-white/20 transition-all cursor-pointer"
          >
            {joining ? 'Đang gửi...' : 'Tham gia ngay'}
            {!joining && <ArrowRight size={15} />}
          </button>
        </div>
        {joinMsg && <p className="text-emerald-300 text-xs mt-2.5 font-medium">{joinMsg}</p>}
        {joinError && <p className="text-rose-400 text-xs mt-2.5 font-medium">{joinError}</p>}
      </div>

      {/* Pending requests */}
      {pending.length > 0 && (
        <div>
          <h2 className="text-xs font-bold text-amber-300/90 uppercase tracking-wider mb-3.5 flex items-center gap-2">
            <Clock size={14} /> Đang chờ duyệt ({pending.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pending.map((enr) => (
              <div key={enr.id} className="bg-amber-500/[0.08] backdrop-blur-md rounded-2xl border border-amber-400/25 p-5">
                <span className="inline-block text-xs font-mono font-bold text-amber-300 bg-amber-500/15 ring-1 ring-amber-400/25 px-2.5 py-0.5 rounded-lg mb-2.5">{enr.class?.code}</span>
                <h3 className="font-bold text-white text-base mb-1">{enr.class?.title}</h3>
                <p className="text-xs text-slate-300 mb-1">{enr.class?.course?.title}</p>
                <p className="text-xs text-slate-400 mb-3.5">GV: {enr.class?.teacher?.fullName}</p>
                <span className="inline-flex items-center gap-1.5 text-xs bg-amber-500/15 text-amber-300 font-semibold px-3 py-1 rounded-full ring-1 ring-amber-400/25">
                  <Clock size={11} /> Chờ giảng viên phê duyệt
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Active classes */}
      {active.length === 0 && pending.length === 0 ? (
        <div className="glass p-14 text-center">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center mx-auto mb-4">
            <GraduationCap size={32} />
          </div>
          <p className="font-bold text-white text-base">Chưa có lớp học nào</p>
          <p className="text-xs text-slate-400 mt-1.5">Nhập mã lớp ở khung trên để tham gia lớp học mới</p>
        </div>
      ) : active.length > 0 && (
        <div>
          <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
            Đang theo học ({active.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {active.map((enr, idx) => {
              const cover = COVER_GRADIENTS[idx % COVER_GRADIENTS.length];
              return (
                <div key={enr.id} className="group glass-interactive overflow-hidden flex flex-col">
                  {/* Gradient cover header */}
                  <div className={`on-dark-surface relative h-24 bg-gradient-to-br ${cover} p-4 flex flex-col justify-between overflow-hidden`}>
                    <div
                      className="pointer-events-none absolute inset-0 opacity-15"
                      style={{
                        backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
                        backgroundSize: '16px 16px',
                      }}
                    />
                    <div className="relative flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold text-white bg-black/25 backdrop-blur-md px-2.5 py-1 rounded-lg ring-1 ring-white/20">
                        {enr.class?.code}
                      </span>
                      {Number(enr.avgScore) > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-100 bg-black/25 backdrop-blur-md px-2.5 py-1 rounded-full ring-1 ring-white/20">
                          <Award size={11} className="text-amber-300" /> {Number(enr.avgScore).toFixed(0)}đ
                        </span>
                      )}
                    </div>
                    <p className="relative text-xs font-medium text-white/90 truncate">
                      {enr.class?.course?.title}
                    </p>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-white text-base leading-snug mb-1.5 group-hover:text-indigo-200 transition-colors">
                        {enr.class?.title}
                      </h3>
                      <p className="text-xs text-slate-400 mb-5">Giảng viên: {enr.class?.teacher?.fullName}</p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs text-slate-400">
                        <span>Tiến độ hoàn thành</span>
                      </div>
                      <ProgressBar value={Number(enr.progress)} />
                    </div>
                  </div>

                  <div className="px-5 pb-5 grid grid-cols-3 gap-2">
                    <button
                      onClick={() => navigate(`/student/class/${enr.classId}`)}
                      className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-indigo-500 to-violet-600 hover:brightness-110 text-white text-xs font-semibold rounded-xl py-2.5 shadow-md shadow-indigo-600/25 ring-1 ring-inset ring-white/15 transition-all cursor-pointer"
                    >
                      <BookOpen size={13} /> Vào lớp
                    </button>
                    <button
                      onClick={() => navigate(`/student/lecture/${enr.classId}`)}
                      className="flex items-center justify-center gap-1.5 bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-slate-100 text-xs font-semibold rounded-xl py-2.5 transition-all cursor-pointer"
                    >
                      Học bài
                    </button>
                    <button
                      onClick={() => navigate(`/student/live/${enr.classId}`)}
                      className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:brightness-110 text-white text-xs font-semibold rounded-xl py-2.5 shadow-md shadow-emerald-600/25 ring-1 ring-inset ring-white/15 transition-all cursor-pointer"
                    >
                      <Video size={13} /> Live
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
