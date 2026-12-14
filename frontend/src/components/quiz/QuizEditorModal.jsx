import { useEffect, useState } from 'react';
import { Plus, Trash2, ArrowUp, ArrowDown, Save } from 'lucide-react';
import { getQuiz, updateQuiz, replaceQuizQuestions } from '../../api/quiz.api';
import Modal from '../ui/Modal';
import FormField, { Input, Textarea, Button } from '../ui/FormField';

const emptyQuestion = () => ({
  content: '',
  score: 1,
  answers: [{ content: '', isCorrect: true }, { content: '', isCorrect: false }],
});

const toLocalInput = (d) => {
  if (!d) return '';
  const dt = new Date(d);
  const off = dt.getTimezoneOffset() * 60000;
  return new Date(dt.getTime() - off).toISOString().slice(0, 16);
};

// Soạn quiz / kỳ thi: cài đặt (thời gian, điểm đạt, hạn, số lượt, xáo câu) + bộ câu hỏi
export default function QuizEditorModal({ quizId, onClose }) {
  const [settings, setSettings] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getQuiz(quizId)
      .then(({ data }) => {
        setSettings({
          title: data.title,
          timeLimitMin: data.timeLimitMin ?? '',
          passScore: Number(data.passScore),
          deadline: toLocalInput(data.deadline),
          maxAttempts: data.maxAttempts ?? '',
          shuffleQuestions: data.shuffleQuestions,
          showAnswers: data.showAnswers,
        });
        setQuestions(data.questions.map((q) => ({
          id: q.id,
          content: q.content,
          score: Number(q.score),
          answers: q.answers.map((a) => ({ id: a.id, content: a.content, isCorrect: a.isCorrect })),
        })));
      })
      .catch((e) => setError(e.response?.data?.message || 'Không tải được quiz'));
  }, [quizId]);

  const updateQ = (qi, patch) => setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...patch } : q)));
  const updateA = (qi, ai, patch) =>
    setQuestions((qs) => qs.map((q, i) => (i !== qi ? q : {
      ...q,
      answers: q.answers.map((a, j) => {
        if (patch.isCorrect) return { ...a, isCorrect: j === ai }; // 1 đáp án đúng / câu
        return j === ai ? { ...a, ...patch } : a;
      }),
    })));
  const move = (qi, dir) => setQuestions((qs) => {
    const arr = [...qs];
    const j = qi + dir;
    if (j < 0 || j >= arr.length) return arr;
    [arr[qi], arr[j]] = [arr[j], arr[qi]];
    return arr;
  });

  const validate = () => {
    if (!settings.title.trim()) return 'Nhập tiêu đề';
    for (const [i, q] of questions.entries()) {
      if (!q.content.trim()) return `Câu ${i + 1}: nhập nội dung`;
      if (q.answers.length < 2) return `Câu ${i + 1}: cần ít nhất 2 đáp án`;
      if (q.answers.some((a) => !a.content.trim())) return `Câu ${i + 1}: còn đáp án trống`;
      if (!q.answers.some((a) => a.isCorrect)) return `Câu ${i + 1}: chọn đáp án đúng`;
    }
    return '';
  };

  const save = async () => {
    const msg = validate();
    if (msg) { setError(msg); return; }
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      await updateQuiz(quizId, {
        title: settings.title.trim(),
        timeLimitMin: settings.timeLimitMin === '' ? null : Number(settings.timeLimitMin),
        passScore: Number(settings.passScore),
        deadline: settings.deadline ? new Date(settings.deadline).toISOString() : null,
        maxAttempts: settings.maxAttempts === '' ? null : Number(settings.maxAttempts),
        shuffleQuestions: settings.shuffleQuestions,
        showAnswers: settings.showAnswers,
      });
      const { data } = await replaceQuizQuestions(quizId, questions.map((q) => ({
        ...(q.id && { id: q.id }),
        content: q.content.trim(),
        score: Number(q.score) || 1,
        answers: q.answers.map((a) => ({ ...(a.id && { id: a.id }), content: a.content.trim(), isCorrect: a.isCorrect })),
      })));
      // Cập nhật id mới cho câu/đáp án vừa tạo
      setQuestions(data.questions.map((q) => ({
        id: q.id, content: q.content, score: Number(q.score),
        answers: q.answers.map((a) => ({ id: a.id, content: a.content, isCorrect: a.isCorrect })),
      })));
      setSaved(true);
    } catch (e) {
      setError(e.response?.data?.message || 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Soạn bài kiểm tra" subtitle="Câu hỏi trắc nghiệm, thời gian làm bài và quy định kỳ thi" onClose={onClose} size="xl">
      {!settings && !error && <p className="py-10 text-center text-slate-500 text-sm">Đang tải...</p>}
      {error && <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-4 py-3 mb-4 text-sm">{error}</div>}
      {saved && <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-xl px-4 py-3 mb-4 text-sm">Đã lưu bài kiểm tra.</div>}

      {settings && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-3">
              <FormField label="Tiêu đề">
                <Input value={settings.title} onChange={(e) => setSettings({ ...settings, title: e.target.value })} />
              </FormField>
            </div>
            <FormField label="Thời gian (phút, trống = không giới hạn)">
              <Input type="number" min={1} value={settings.timeLimitMin} onChange={(e) => setSettings({ ...settings, timeLimitMin: e.target.value })} />
            </FormField>
            <FormField label="Điểm đạt (%)">
              <Input type="number" min={0} max={100} value={settings.passScore} onChange={(e) => setSettings({ ...settings, passScore: e.target.value })} />
            </FormField>
            <FormField label="Số lượt làm (trống = không giới hạn)">
              <Input type="number" min={1} value={settings.maxAttempts} onChange={(e) => setSettings({ ...settings, maxAttempts: e.target.value })} />
            </FormField>
            <FormField label="Hạn chót">
              <Input type="datetime-local" value={settings.deadline} onChange={(e) => setSettings({ ...settings, deadline: e.target.value })} />
            </FormField>
            <label className="flex items-center gap-2 text-sm text-slate-300 sm:mt-7">
              <input type="checkbox" checked={settings.shuffleQuestions} onChange={(e) => setSettings({ ...settings, shuffleQuestions: e.target.checked })} />
              Xáo trộn câu hỏi &amp; đáp án
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-300 sm:mt-7">
              <input type="checkbox" checked={settings.showAnswers} onChange={(e) => setSettings({ ...settings, showAnswers: e.target.checked })} />
              Cho xem đáp án sau khi nộp
            </label>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-white">Câu hỏi ({questions.length})</h3>
              <Button size="sm" variant="outline" onClick={() => setQuestions((qs) => [...qs, emptyQuestion()])}>
                <Plus size={14} /> Thêm câu hỏi
              </Button>
            </div>
            {questions.length === 0 && <p className="text-sm text-slate-500">Chưa có câu hỏi nào.</p>}
            {questions.map((q, qi) => (
              <div key={q.id || `new-${qi}`} className="bg-white/5 ring-1 ring-white/10 rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-2">
                  <span className="text-indigo-300 font-bold text-sm mt-2">Câu {qi + 1}</span>
                  <Textarea rows={2} className="flex-1" value={q.content} placeholder="Nội dung câu hỏi"
                    onChange={(e) => updateQ(qi, { content: e.target.value })} />
                  <div className="w-20">
                    <Input type="number" min={0.25} step={0.25} value={q.score} title="Điểm"
                      onChange={(e) => updateQ(qi, { score: e.target.value })} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <button title="Lên" onClick={() => move(qi, -1)} className="p-1 text-slate-400 hover:text-white"><ArrowUp size={14} /></button>
                    <button title="Xuống" onClick={() => move(qi, 1)} className="p-1 text-slate-400 hover:text-white"><ArrowDown size={14} /></button>
                    <button title="Xoá câu" onClick={() => setQuestions((qs) => qs.filter((_, i) => i !== qi))} className="p-1 text-red-300 hover:text-red-200"><Trash2 size={14} /></button>
                  </div>
                </div>
                <div className="space-y-2 pl-14">
                  {q.answers.map((a, ai) => (
                    <div key={a.id || `a-${ai}`} className="flex items-center gap-2">
                      <input type="radio" name={`correct-${qi}`} checked={a.isCorrect} title="Đáp án đúng"
                        onChange={() => updateA(qi, ai, { isCorrect: true })} />
                      <span className="text-xs text-slate-500 w-4">{String.fromCharCode(65 + ai)}.</span>
                      <Input className="flex-1" value={a.content} placeholder="Nội dung đáp án"
                        onChange={(e) => updateA(qi, ai, { content: e.target.value })} />
                      {q.answers.length > 2 && (
                        <button onClick={() => updateQ(qi, { answers: q.answers.filter((_, j) => j !== ai) })} className="p-1 text-slate-400 hover:text-red-300">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  ))}
                  {q.answers.length < 10 && (
                    <button onClick={() => updateQ(qi, { answers: [...q.answers, { content: '', isCorrect: false }] })}
                      className="text-xs text-indigo-300 hover:underline">+ Thêm đáp án</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 sticky bottom-0">
            <Button variant="outline" onClick={onClose}>Đóng</Button>
            <Button onClick={save} disabled={saving}><Save size={14} /> {saving ? 'Đang lưu...' : 'Lưu bài kiểm tra'}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
