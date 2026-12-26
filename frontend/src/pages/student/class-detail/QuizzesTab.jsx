import { useEffect, useState, useCallback } from 'react';
import { HelpCircle, Video as VideoIcon } from 'lucide-react';
import * as studentApi from '../../../api/student.api';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import QuizRunner from '../../../components/quiz/QuizRunner';
import { Button } from '../../../components/ui/FormField';
import { fmtDate } from './format';

/* ================= Quiz — lịch sử & xem lại ================= */
export default function QuizzesTab({ classId, onProgressChange }) {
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
            onFinished={() => { loadQuizzes(); onProgressChange?.(); }}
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
