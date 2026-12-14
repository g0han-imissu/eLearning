import { useEffect, useState, useCallback } from 'react';
import { Upload, ExternalLink } from 'lucide-react';
import * as studentApi from '../../../api/student.api';
import { uploadFile } from '../../../api/upload.api';
import Badge from '../../../components/ui/Badge';
import Modal from '../../../components/ui/Modal';
import { Button, Textarea } from '../../../components/ui/FormField';
import { fmtDate } from './format';

/* ================= Bài tập ================= */
export default function AssignmentsTab({ classId }) {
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
