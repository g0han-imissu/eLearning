import { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, AlertTriangle, CheckCircle2, XCircle, Send, Loader2 } from 'lucide-react';
import { startQuizAttempt, saveQuizDraft, submitQuizAttempt } from '../../api/student.api';

const fmtTime = (sec) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/**
 * Làm bài quiz / kỳ thi. Server giữ đáp án, tính giờ và chấm điểm;
 * component chỉ hiển thị câu hỏi, đếm ngược, lưu nháp và đếm số lần rời tab.
 */
export default function QuizRunner({ classId, quizId, onFinished, intro }) {
  const [started, setStarted] = useState(!intro);
  if (!started) {
    return (
      <div className="glass p-8 text-center space-y-3">
        <h3 className="font-bold text-white text-lg">{intro.title}</h3>
        <p className="text-sm text-slate-400">
          {intro.timeLimitMin ? `Thời gian làm bài: ${intro.timeLimitMin} phút. ` : 'Không giới hạn thời gian. '}
          Đồng hồ bắt đầu chạy khi bạn bấm "Bắt đầu".
        </p>
        <p className="text-xs text-slate-500">Hệ thống ghi lại số lần bạn rời khỏi trang trong lúc làm bài.</p>
        <button
          onClick={() => setStarted(true)}
          className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-violet-600 hover:brightness-110 text-white font-semibold rounded-xl px-6 py-2.5 text-sm"
        >
          Bắt đầu làm bài
        </button>
      </div>
    );
  }
  return <QuizSession classId={classId} quizId={quizId} onFinished={onFinished} />;
}

function QuizSession({ classId, quizId, onFinished }) {
  const [phase, setPhase] = useState('loading'); // loading | doing | submitting | done | error
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState({}); // questionId -> answerId
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(null);
  const [focusLost, setFocusLost] = useState(0);
  const [warn, setWarn] = useState(false);

  const stateRef = useRef({ selected, focusLost });
  useEffect(() => { stateRef.current = { selected, focusLost }; });

  const toAnswers = (sel) => Object.entries(sel).map(([questionId, answerId]) => ({ questionId, answerId }));

  // Bắt đầu / tiếp tục lần làm
  useEffect(() => {
    let cancelled = false;
    startQuizAttempt(classId, quizId)
      .then((r) => {
        if (cancelled) return;
        setData(r.data);
        setPhase('doing');
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e.response?.data?.message || 'Không bắt đầu được bài làm');
        setPhase('error');
      });
    return () => { cancelled = true; };
  }, [classId, quizId]);

  const submit = useCallback(async () => {
    if (!data) return;
    setPhase('submitting');
    try {
      const r = await submitQuizAttempt(data.attemptId, {
        answers: toAnswers(stateRef.current.selected),
        focusLostCount: stateRef.current.focusLost,
      });
      setResult(r.data);
      setPhase('done');
      onFinished?.(r.data);
    } catch (e) {
      setError(e.response?.data?.message || 'Nộp bài thất bại');
      setPhase('error');
      onFinished?.(null);
    }
  }, [data, onFinished]);

  // Đếm ngược theo expiresAt của server; hết giờ tự nộp
  useEffect(() => {
    if (phase !== 'doing' || !data?.expiresAt) return;
    const end = new Date(data.expiresAt).getTime();
    const tick = () => {
      const left = Math.max(0, Math.round((end - Date.now()) / 1000));
      setTimeLeft(left);
      if (left === 0) submit();
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [phase, data, submit]);

  // Đếm số lần rời tab / cửa sổ (tín hiệu gian lận cho giảng viên)
  useEffect(() => {
    if (phase !== 'doing') return;
    const onHidden = () => {
      if (document.visibilityState === 'hidden') {
        setFocusLost((n) => n + 1);
        setWarn(true);
      }
    };
    document.addEventListener('visibilitychange', onHidden);
    return () => document.removeEventListener('visibilitychange', onHidden);
  }, [phase]);

  // Lưu nháp định kỳ để không mất bài khi rớt mạng / tải lại trang
  useEffect(() => {
    if (phase !== 'doing' || !data) return;
    const t = setInterval(() => {
      saveQuizDraft(data.attemptId, {
        answers: toAnswers(stateRef.current.selected),
        focusLostCount: stateRef.current.focusLost,
      }).catch(() => {});
    }, 20000);
    return () => clearInterval(t);
  }, [phase, data]);

  if (phase === 'loading') return <p className="py-10 text-center text-slate-400 text-sm">Đang chuẩn bị bài làm...</p>;

  if (phase === 'error') {
    return (
      <div className="glass p-8 text-center">
        <XCircle size={36} className="mx-auto text-red-300 mb-3" />
        <p className="text-slate-200 text-sm">{error}</p>
      </div>
    );
  }

  if (phase === 'done' && result) {
    return (
      <div className="glass p-8 text-center">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${result.passed ? 'bg-emerald-500/15' : 'bg-red-500/15'}`}>
          {result.passed ? <CheckCircle2 size={34} className="text-emerald-300" /> : <XCircle size={34} className="text-red-300" />}
        </div>
        <p className="text-3xl font-bold text-white">{result.scorePercent}%</p>
        <p className={`font-semibold mt-1 ${result.passed ? 'text-emerald-300' : 'text-red-300'}`}>
          {result.passed ? 'Đạt' : 'Chưa đạt'} (yêu cầu {result.passScore}%)
        </p>
        <p className="text-sm text-slate-400 mt-1">{result.earnedScore}/{result.totalScore} điểm</p>
      </div>
    );
  }

  const answeredCount = Object.keys(selected).length;
  const total = data.questions.length;
  const lowTime = timeLeft !== null && timeLeft <= 60;

  return (
    <div className="glass p-6 space-y-6">
      <div className="flex items-start justify-between gap-3 sticky top-0">
        <div className="min-w-0">
          <h3 className="font-bold text-white truncate">{data.quiz.title}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {answeredCount}/{total} câu đã chọn · Điểm đạt {data.quiz.passScore}%
            {data.resumed && ' · Đang tiếp tục bài làm dở'}
          </p>
        </div>
        {timeLeft !== null && (
          <span className={`inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1.5 rounded-full ring-1 flex-shrink-0 ${lowTime ? 'text-red-300 bg-red-500/15 ring-red-500/30' : 'text-indigo-200 bg-indigo-500/15 ring-indigo-500/30'}`}>
            <Clock size={14} /> {fmtTime(timeLeft)}
          </span>
        )}
      </div>

      {warn && (
        <div className="flex items-start gap-2 bg-amber-500/10 border border-amber-500/30 text-amber-200 rounded-xl px-4 py-3 text-sm">
          <AlertTriangle size={16} className="flex-shrink-0 mt-0.5" />
          <span>Bạn đã rời khỏi trang làm bài {focusLost} lần. Số lần này được ghi lại và giảng viên có thể xem.</span>
          <button onClick={() => setWarn(false)} className="ml-auto text-xs text-amber-300 hover:underline">Đã hiểu</button>
        </div>
      )}

      {data.questions.map((q, qi) => (
        <div key={q.id}>
          <p className="text-sm font-medium text-slate-100 mb-2.5">
            <span className="text-indigo-300 font-bold mr-1.5">Câu {qi + 1}.</span>{q.content}
            <span className="text-xs text-slate-500 ml-2">({q.score} điểm)</span>
          </p>
          <div className="space-y-2">
            {q.answers.map((a, ai) => {
              const active = selected[q.id] === a.id;
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setSelected((s) => ({ ...s, [q.id]: a.id }))}
                  className={`w-full text-left px-4 py-2.5 rounded-xl text-sm ring-1 transition-all ${active
                    ? 'ring-indigo-500 bg-indigo-500/15 text-indigo-100 font-medium'
                    : 'ring-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-slate-200'}`}
                >
                  <span className={`font-semibold mr-2 ${active ? 'text-indigo-300' : 'text-slate-500'}`}>{String.fromCharCode(65 + ai)}.</span>
                  {a.content}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <button
        onClick={() => {
          if (answeredCount < total && !window.confirm(`Bạn mới chọn ${answeredCount}/${total} câu. Vẫn nộp bài?`)) return;
          submit();
        }}
        disabled={phase === 'submitting'}
        className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-violet-600 hover:brightness-110 disabled:opacity-60 text-white font-semibold rounded-xl py-3 text-sm"
      >
        {phase === 'submitting' ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        {phase === 'submitting' ? 'Đang nộp...' : 'Nộp bài'}
      </button>
    </div>
  );
}
