import { useEffect, useState, useCallback } from 'react';
import { createElement } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, PlayCircle, FileText, HelpCircle, ClipboardList, Video as VideoIcon,
  Megaphone, Users, FolderOpen, LayoutDashboard, BookOpen, Award, CheckCircle2,
  Circle, Clock, Search, Upload, MessageCircle, ChevronDown, ChevronRight, ExternalLink,
} from 'lucide-react';
import * as studentApi from '../../api/student.api';
import { createConversation } from '../../api/chat.api';
import { uploadFile } from '../../api/upload.api';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import StatCard from '../../components/ui/StatCard';
import QuizRunner from '../../components/quiz/QuizRunner';
import { Button, Input, Textarea } from '../../components/ui/FormField';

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

const fmtDate = (d) => (d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const fmtDuration = (sec) => (sec ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}` : '');

const Avatar = ({ u, size = 'w-10 h-10' }) => (
  <div className={`${size} rounded-full bg-indigo-500/15 flex items-center justify-center overflow-hidden flex-shrink-0`}>
    {u.avatarUrl ? <img src={u.avatarUrl} alt="" className="w-full h-full object-cover" /> : <span className="font-bold text-indigo-300">{u.fullName?.[0]}</span>}
  </div>
);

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

/* ================= Tổng quan ================= */
function OverviewTab({ overview, classId, onGoTab }) {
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

/* ================= Bài học ================= */
function ContentsTab({ classId }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [openModules, setOpenModules] = useState({});

  const load = useCallback(() => {
    studentApi.getClassContents(classId).then((r) => {
      setData(r.data);
      const open = {};
      r.data.lectures.forEach((l) => l.modules.forEach((m) => { open[m.id] = true; }));
      setOpenModules(open);
    });
  }, [classId]);
  useEffect(() => { load(); }, [load]);

  const toggleComplete = async (contentId, current) => {
    await studentApi.saveContentProgress(classId, contentId, { completed: !current });
    load();
  };

  if (!data) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;
  if (data.lectures.length === 0) return <p className="text-center py-10 text-slate-500">Chưa có bài học nào được công bố</p>;

  const icons = { VIDEO: PlayCircle, DOCUMENT: FileText, QUIZ: HelpCircle };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => navigate(`/student/lecture/${classId}`)}><BookOpen size={14} /> Mở trình học đầy đủ</Button>
      </div>
      {data.lectures.map((lecture) => (
        <div key={lecture.id} className="glass overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10">
            <p className="font-semibold text-white text-sm">{lecture.title}</p>
            {lecture.description && <p className="text-xs text-slate-500 mt-0.5">{lecture.description}</p>}
          </div>
          {lecture.modules.map((mod) => (
            <div key={mod.id}>
              <button
                onClick={() => setOpenModules((o) => ({ ...o, [mod.id]: !o[mod.id] }))}
                className="w-full flex items-center gap-2 px-5 py-3 text-left hover:bg-white/5 transition-colors"
              >
                {openModules[mod.id] ? <ChevronDown size={15} className="text-slate-500" /> : <ChevronRight size={15} className="text-slate-500" />}
                <span className="text-sm font-medium text-slate-200">{mod.title}</span>
                <span className="text-xs text-slate-500 ml-auto">{mod.contents.length} nội dung</span>
              </button>
              {openModules[mod.id] && mod.contents.map((c) => {
                const Icon = icons[c.type] || FileText;
                const prog = data.progress[c.id];
                return (
                  <div key={c.id} className="flex items-center gap-3 pl-12 pr-5 py-2.5 border-t border-white/5 hover:bg-white/[0.03]">
                    <button onClick={() => toggleComplete(c.id, prog?.completed)} title={prog?.completed ? 'Bỏ đánh dấu' : 'Đánh dấu hoàn thành'}>
                      {prog?.completed
                        ? <CheckCircle2 size={17} className="text-emerald-300" />
                        : <Circle size={17} className="text-slate-600 hover:text-slate-400" />}
                    </button>
                    <Icon size={15} className={c.type === 'QUIZ' ? 'text-amber-300' : c.type === 'VIDEO' ? 'text-indigo-300' : 'text-blue-300'} />
                    <button onClick={() => navigate(`/student/lecture/${classId}`)} className="text-sm text-slate-200 hover:text-white text-left flex-1 truncate">
                      {c.title}
                    </button>
                    <span className="text-xs text-slate-500">
                      {c.type === 'VIDEO' && (prog?.lastPositionSec > 0 && !prog?.completed
                        ? `tiếp tục từ ${fmtDuration(prog.lastPositionSec)}`
                        : fmtDuration(c.video?.durationSecond))}
                      {c.type === 'QUIZ' && `${c.quiz?._count?.questions ?? 0} câu`}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ================= Bài tập ================= */
function AssignmentsTab({ classId }) {
  const [items, setItems] = useState(null);
  const [submitModal, setSubmitModal] = useState(null);
  const [file, setFile] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(() => studentApi.getClassAssignments(classId).then((r) => setItems(r.data)), [classId]);
  useEffect(() => { load(); }, [load]);

  const handleSubmit = async () => {
    if (!file) return setErr('Chưa chọn file');
    setBusy(true); setErr('');
    try {
      const up = await uploadFile(file);
      await studentApi.submitAssignment(classId, submitModal.id, { fileUrl: up.data.url, note });
      setSubmitModal(null); setFile(null); setNote('');
      load();
    } catch (e) {
      setErr(e.response?.data?.message || 'Nộp bài thất bại');
    } finally { setBusy(false); }
  };

  if (!items) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;
  if (items.length === 0) return <p className="text-center py-10 text-slate-500">Chưa có bài tập nào</p>;

  const statusOf = (a) => {
    const s = a.submissions[0];
    if (!s) return a.deadline && new Date(a.deadline) < new Date()
      ? { label: 'Quá hạn', variant: 'red' } : { label: 'Chưa nộp', variant: 'yellow' };
    if (s.status === 'GRADED') return { label: `Đã chấm: ${s.score}/${a.maxScore}`, variant: 'green' };
    return { label: `Đã nộp (lần ${s.attempt})`, variant: 'blue' };
  };

  return (
    <div className="space-y-3">
      {items.map((a) => {
        const st = statusOf(a);
        const sub = a.submissions[0];
        const overdue = a.deadline && new Date(a.deadline) < new Date();
        return (
          <div key={a.id} className="glass p-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-white">{a.title}</p>
                {a.description && <p className="text-sm text-slate-400 mt-1 whitespace-pre-wrap">{a.description}</p>}
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
                  <span className={overdue ? 'text-red-300' : ''}>⏰ Hạn: {fmtDate(a.deadline)}</span>
                  <span>Điểm tối đa: {a.maxScore}</span>
                  {a.fileUrl && <a href={a.fileUrl} target="_blank" rel="noreferrer" className="text-indigo-300 hover:underline flex items-center gap-1"><ExternalLink size={11} /> Đề bài</a>}
                </div>
                {sub?.feedback && (
                  <div className="mt-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl px-3 py-2">
                    <p className="text-xs font-semibold text-indigo-300">Nhận xét của giảng viên</p>
                    <p className="text-sm text-slate-200 mt-0.5">{sub.feedback}</p>
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-2 flex-shrink-0">
                <Badge variant={st.variant}>{st.label}</Badge>
                {(!sub || (a.allowResubmit && !overdue)) && !overdue && (
                  <Button size="sm" variant={sub ? 'outline' : 'primary'} onClick={() => { setSubmitModal(a); setErr(''); setFile(null); setNote(''); }}>
                    <Upload size={13} /> {sub ? 'Nộp lại' : 'Nộp bài'}
                  </Button>
                )}
              </div>
            </div>
          </div>
        );
      })}

      {submitModal && (
        <Modal title={`Nộp bài — ${submitModal.title}`} onClose={() => setSubmitModal(null)} size="sm">
          <div className="space-y-4">
            {err && <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-3 py-2 text-sm">{err}</div>}
            <label className="flex flex-col items-center gap-2 border-2 border-dashed border-white/15 hover:border-indigo-400/50 rounded-2xl py-6 cursor-pointer transition-colors">
              <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
              <Upload size={22} className="text-slate-500" />
              <p className="text-sm text-slate-300">{file ? file.name : 'Chọn file bài làm (PDF, Word, ZIP...)'}</p>
            </label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú cho giảng viên (tuỳ chọn)" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSubmitModal(null)}>Huỷ</Button>
              <Button onClick={handleSubmit} disabled={busy || !file}>{busy ? 'Đang nộp...' : 'Nộp bài'}</Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ================= Quiz — lịch sử & xem lại ================= */
function QuizzesTab({ classId }) {
  const [items, setItems] = useState(null);
  const [liveResults, setLiveResults] = useState(null);
  const [resultModal, setResultModal] = useState(null);
  const [liveModal, setLiveModal] = useState(null);
  const [taking, setTaking] = useState(null);

  const loadQuizzes = useCallback(() => studentApi.getClassQuizzes(classId).then((r) => setItems(r.data)), [classId]);
  useEffect(() => {
    loadQuizzes();
    studentApi.getLiveQuizResults(classId).then((r) => setLiveResults(r.data));
  }, [classId, loadQuizzes]);

  const canTake = (q) => q.questionCount > 0 && !q.expired && (q.attemptsLeft === null || q.attemptsLeft > 0);

  const viewResult = async (attemptId) => {
    const r = await studentApi.getQuizAttempt(attemptId);
    setResultModal(r.data);
  };

  if (!items || !liveResults) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;
  if (items.length === 0 && liveResults.length === 0) {
    return (
      <p className="text-center py-10 text-slate-500">
        Chưa có quiz nào. Bài kiểm tra trong bài giảng sẽ hiện ở đây; quiz trong buổi live bạn làm ngay trong phòng học, kết quả cũng được lưu lại tại đây.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {/* Lịch sử quiz trong buổi live */}
      <div className="glass overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-2">
          <VideoIcon size={15} className="text-red-300" />
          <h3 className="font-semibold text-white text-sm">Quiz trong buổi live</h3>
        </div>
        {liveResults.length === 0 ? (
          <p className="text-center py-8 text-slate-500 text-sm">Chưa tham gia quiz live nào</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="border-b border-white/10">
                  {['Quiz', 'Thời gian', 'Kết quả', ''].map((h) => (
                    <th key={h} className="text-left px-5 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {liveResults.map((r) => (
                  <tr key={r.id} className="hover:bg-white/5">
                    <td className="px-5 py-3 font-medium text-white">{r.title}</td>
                    <td className="px-5 py-3 text-xs text-slate-400">{fmtDate(r.createdAt)}</td>
                    <td className="px-5 py-3">
                      <Badge variant={Number(r.scorePercent) >= 50 ? 'green' : 'red'}>
                        {r.correct}/{r.total} câu · {Number(r.scorePercent).toFixed(0)}%
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button size="sm" variant="outline" onClick={() => setLiveModal(r)}>Xem lại</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quiz trong bài giảng (nếu có) — chỉ lịch sử */}
      {items.length > 0 && (
        <div className="glass overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-2">
            <HelpCircle size={15} className="text-amber-300" />
            <h3 className="font-semibold text-white text-sm">Quiz trong bài giảng</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead>
                <tr className="border-b border-white/10">
                  {['Quiz', 'Số câu', 'Kết quả', ''].map((h) => (
                    <th key={h} className="text-left px-5 py-2.5 text-xs font-semibold text-slate-400 uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {items.map((q) => (
                  <tr key={q.quizId} className="hover:bg-white/5">
                    <td className="px-5 py-3">
                      <p className="font-medium text-white">{q.title}</p>
                      <p className="text-xs text-slate-500">{q.lecture} › {q.module}</p>
                      <p className="text-xs text-slate-500">
                        {q.timeLimitMin ? `${q.timeLimitMin} phút` : 'Không giới hạn giờ'}
                        {q.deadline && ` · Hạn ${fmtDate(q.deadline)}`}
                        {q.maxAttempts && ` · Còn ${q.attemptsLeft}/${q.maxAttempts} lượt`}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-slate-300">{q.questionCount}</td>
                    <td className="px-5 py-3">
                      {q.bestScore !== null ? (
                        <Badge variant={q.passed ? 'green' : 'red'}>{Number(q.bestScore).toFixed(0)}% {q.passed ? '· Đạt' : ''}</Badge>
                      ) : <span className="text-xs text-slate-500">Chưa làm</span>}
                    </td>
                    <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                      {q.bestAttemptId && (
                        <Button size="sm" variant="outline" onClick={() => viewResult(q.bestAttemptId)}>Xem lại</Button>
                      )}
                      {canTake(q) && (
                        <Button size="sm" onClick={() => setTaking(q)}>{q.attemptCount ? 'Làm lại' : 'Làm bài'}</Button>
                      )}
                      {q.expired && <span className="text-xs text-slate-500">Đã hết hạn</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Làm bài quiz / kỳ thi */}
      {taking && (
        <Modal title={`Làm bài — ${taking.title}`} onClose={() => { setTaking(null); loadQuizzes(); }} size="lg">
          <QuizRunner
            classId={classId}
            quizId={taking.quizId}
            intro={{ title: taking.title, timeLimitMin: taking.timeLimitMin }}
            onFinished={() => loadQuizzes()}
          />
        </Modal>
      )}

      {/* Modal xem lại quiz live */}
      {liveModal && (
        <Modal title={`Xem lại — ${liveModal.title}`} onClose={() => setLiveModal(null)} size="lg">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant={Number(liveModal.scorePercent) >= 50 ? 'green' : 'red'}>
                {liveModal.correct}/{liveModal.total} câu đúng · {Number(liveModal.scorePercent).toFixed(0)}%
              </Badge>
              <span className="text-xs text-slate-500">{fmtDate(liveModal.createdAt)}</span>
            </div>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {(liveModal.quizSnapshot?.questions || []).map((q, qi) => {
                const my = (liveModal.answers || []).find((a) => a.questionIndex === qi);
                return (
                  <div key={qi} className="bg-white/5 rounded-xl p-4">
                    <p className="text-sm font-medium text-white mb-2">Câu {qi + 1}: {q.content}</p>
                    <div className="space-y-1.5">
                      {q.answers.map((a, ai) => {
                        const mine = my?.selectedIndex === ai;
                        const cls = a.isCorrect
                          ? 'bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/30'
                          : mine ? 'bg-red-500/15 text-red-200 ring-1 ring-red-500/30' : 'bg-white/5 text-slate-300';
                        return (
                          <div key={ai} className={`text-sm rounded-lg px-3 py-2 ${cls}`}>
                            {a.content}
                            {mine && <span className="text-xs opacity-70"> ← bạn chọn</span>}
                            {a.isCorrect && <span className="text-xs opacity-70"> ✓ đáp án đúng</span>}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end"><Button variant="outline" onClick={() => setLiveModal(null)}>Đóng</Button></div>
          </div>
        </Modal>
      )}

      {resultModal && (
        <Modal title={`Kết quả — ${resultModal.quizTitle}`} onClose={() => setResultModal(null)} size="lg">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge variant={resultModal.passed ? 'green' : 'red'}>
                {Number(resultModal.score).toFixed(0)}% — {resultModal.passed ? 'Đạt' : 'Chưa đạt'} (yêu cầu {Number(resultModal.passScore).toFixed(0)}%)
              </Badge>
              <span className="text-xs text-slate-500">{fmtDate(resultModal.submittedAt)}</span>
            </div>
            {!resultModal.showAnswers && (
              <p className="text-xs text-slate-500">Giảng viên chưa cho phép xem đáp án đúng.</p>
            )}
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {resultModal.questions.map((q, i) => (
                <div key={q.id} className="bg-white/5 rounded-xl p-4">
                  <p className="text-sm font-medium text-white mb-2">Câu {i + 1}: {q.content}</p>
                  <div className="space-y-1.5">
                    {q.answers.map((a) => {
                      const mine = a.id === q.myAnswerId;
                      const cls = resultModal.showAnswers
                        ? a.isCorrect ? 'bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-500/30'
                          : mine ? 'bg-red-500/15 text-red-200 ring-1 ring-red-500/30' : 'bg-white/5 text-slate-300'
                        : mine ? 'bg-indigo-500/15 text-indigo-200 ring-1 ring-indigo-500/30' : 'bg-white/5 text-slate-300';
                      return (
                        <div key={a.id} className={`text-sm rounded-lg px-3 py-2 ${cls}`}>
                          {a.content} {mine && <span className="text-xs opacity-70">← bạn chọn</span>}
                          {resultModal.showAnswers && a.isCorrect && <span className="text-xs opacity-70"> ✓ đáp án đúng</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end"><Button variant="outline" onClick={() => setResultModal(null)}>Đóng</Button></div>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ================= Điểm ================= */
function GradesTab({ classId }) {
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

/* ================= Thành viên ================= */
function MembersTab({ classId }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  useEffect(() => { studentApi.getClassMembers(classId).then((r) => setData(r.data)); }, [classId]);

  const startChat = async (userId) => {
    const r = await createConversation(userId, classId);
    navigate('/student/messages', { state: { conversationId: r.data.id } });
  };

  if (!data) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;

  return (
    <div className="space-y-5">
      <div className="glass p-5 flex items-center gap-4">
        <Avatar u={data.teacher} size="w-14 h-14" />
        <div className="flex-1">
          <p className="font-semibold text-white">{data.teacher.fullName}</p>
          <p className="text-xs text-indigo-300">Giảng viên{data.teacher.specialization ? ` · ${data.teacher.specialization}` : ''}</p>
        </div>
        <Button size="sm" variant="outline" onClick={() => startChat(data.teacher.id)}><MessageCircle size={14} /> Nhắn tin</Button>
      </div>

      <div className="glass p-5">
        <h3 className="font-semibold text-white text-sm mb-4">Học viên ({data.students.length})</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {data.students.map((s) => (
            <div key={s.id} className="flex items-center gap-3 bg-white/5 rounded-xl px-3 py-2.5">
              <Avatar u={s} size="w-9 h-9" />
              <p className="text-sm text-slate-200 truncate flex-1">{s.fullName}</p>
              <button onClick={() => startChat(s.id)} className="p-1.5 text-slate-500 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-colors" title="Nhắn tin">
                <MessageCircle size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= Thông báo ================= */
function AnnouncementsTab({ classId }) {
  const [items, setItems] = useState(null);
  const load = useCallback(() => studentApi.getClassAnnouncements(classId).then((r) => setItems(r.data)), [classId]);
  useEffect(() => { load(); }, [load]);

  const open = async (a) => {
    if (!a.isRead) {
      await studentApi.markAnnouncementRead(classId, a.id);
      load();
    }
  };

  if (!items) return <p className="text-center py-10 text-slate-500">Đang tải...</p>;
  if (items.length === 0) return <p className="text-center py-10 text-slate-500">Chưa có thông báo nào</p>;

  return (
    <div className="space-y-3">
      {items.map((a) => (
        <details key={a.id} className="glass overflow-hidden" onToggle={(e) => e.target.open && open(a)}>
          <summary className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-white/5 list-none">
            {!a.isRead && <span className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0" />}
            <div className="flex-1 min-w-0">
              <p className={`text-sm ${a.isRead ? 'text-slate-300' : 'font-semibold text-white'}`}>{a.title}</p>
              <p className="text-xs text-slate-500 mt-0.5">{a.author?.fullName} · {fmtDate(a.createdAt)}</p>
            </div>
            <ChevronDown size={15} className="text-slate-500" />
          </summary>
          <div className="px-5 pb-4 pt-1 border-t border-white/5">
            <p className="text-sm text-slate-200 whitespace-pre-wrap">{a.body}</p>
          </div>
        </details>
      ))}
    </div>
  );
}

/* ================= Tài nguyên ================= */
function ResourcesTab({ classId }) {
  const [items, setItems] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const t = setTimeout(() => studentApi.getClassResources(classId, search).then((r) => setItems(r.data)), 300);
    return () => clearTimeout(t);
  }, [classId, search]);

  const icons = { VIDEO: PlayCircle, DOCUMENT: FileText, ASSIGNMENT_FILE: ClipboardList };

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Tìm tài nguyên..."
          className="border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm w-full focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white/5"
        />
      </div>
      {!items ? <p className="text-center py-10 text-slate-500">Đang tải...</p>
        : items.length === 0 ? <p className="text-center py-10 text-slate-500">Không có tài nguyên nào</p>
        : (
          <div className="glass divide-y divide-white/10">
            {items.map((r) => {
              const Icon = icons[r.kind] || FileText;
              return (
                <a key={`${r.kind}-${r.id}`} href={r.url || '#'} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-5 py-3.5 hover:bg-white/5 transition-colors">
                  <Icon size={17} className={r.kind === 'VIDEO' ? 'text-indigo-300' : r.kind === 'ASSIGNMENT_FILE' ? 'text-emerald-300' : 'text-blue-300'} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-200 truncate">{r.title}</p>
                    <p className="text-xs text-slate-500">{r.source}</p>
                  </div>
                  <span className="text-xs text-slate-500">
                    {r.kind === 'VIDEO' ? fmtDuration(r.meta?.durationSecond) : r.meta?.fileSize ? `${Math.round(r.meta.fileSize / 1024)} KB` : ''}
                  </span>
                </a>
              );
            })}
          </div>
        )}
    </div>
  );
}
