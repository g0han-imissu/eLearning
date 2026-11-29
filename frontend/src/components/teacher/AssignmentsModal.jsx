import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Pencil, Users, Upload, ExternalLink, ArrowLeft } from 'lucide-react';
import {
  getAssignments, createAssignment, updateAssignment, deleteAssignment,
  getSubmissions, gradeSubmission,
} from '../../api/teacher.api';
import { uploadFile } from '../../api/upload.api';
import Modal from '../ui/Modal';
import Confirm from '../ui/Confirm';
import Badge from '../ui/Badge';
import FormField, { Input, Textarea, Button, Select } from '../ui/FormField';

const fmtDate = (d) => (d ? new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const EMPTY = { title: '', description: '', deadline: '', maxScore: 10, allowResubmit: 'true' };

export default function AssignmentsModal({ classItem, onClose }) {
  const classId = classItem.id;
  const [items, setItems] = useState(null);
  const [view, setView] = useState('list');   // list | form | submissions
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [file, setFile] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [subsData, setSubsData] = useState(null);
  const [grading, setGrading] = useState({}); // submissionId -> {score, feedback}
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(() => getAssignments(classId).then((r) => setItems(r.data)), [classId]);
  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setForm(EMPTY); setEditing(null); setFile(null); setErr(''); setView('form'); };
  const openEdit = (a) => {
    setForm({
      title: a.title, description: a.description || '',
      deadline: a.deadline ? new Date(a.deadline).toISOString().slice(0, 16) : '',
      maxScore: Number(a.maxScore), allowResubmit: String(a.allowResubmit),
    });
    setEditing(a); setFile(null); setErr(''); setView('form');
  };

  const save = async () => {
    setBusy(true); setErr('');
    try {
      let fileUrl = editing?.fileUrl;
      if (file) fileUrl = (await uploadFile(file)).data.url;
      const payload = {
        title: form.title, description: form.description,
        deadline: form.deadline || null,
        maxScore: Number(form.maxScore),
        allowResubmit: form.allowResubmit === 'true',
        ...(fileUrl !== undefined && { fileUrl }),
      };
      if (editing) await updateAssignment(classId, editing.id, payload);
      else await createAssignment(classId, payload);
      setView('list'); load();
    } catch (e) {
      setErr(e.response?.data?.message || 'Lưu thất bại');
    } finally { setBusy(false); }
  };

  const openSubmissions = async (a) => {
    setView('submissions'); setSubsData(null); setGrading({});
    const r = await getSubmissions(classId, a.id);
    setSubsData(r.data);
  };

  const grade = async (subId) => {
    const g = grading[subId];
    if (!g?.score) return;
    setBusy(true);
    try {
      await gradeSubmission(classId, subId, { score: Number(g.score), feedback: g.feedback });
      const r = await getSubmissions(classId, subsData.assignment.id);
      setSubsData(r.data);
      load();
    } catch (e) {
      setErr(e.response?.data?.message || 'Chấm điểm thất bại');
    } finally { setBusy(false); }
  };

  return (
    <Modal
      title={`Bài tập — ${classItem.title}`}
      subtitle={view === 'submissions' && subsData ? subsData.assignment.title : undefined}
      onClose={onClose} size="lg"
    >
      {err && <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-3 py-2 mb-4 text-sm">{err}</div>}

      {view === 'list' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button size="sm" onClick={openCreate}><Plus size={14} /> Tạo bài tập</Button>
          </div>
          {!items ? <p className="text-center py-8 text-slate-500 text-sm">Đang tải...</p>
            : items.length === 0 ? <p className="text-center py-8 text-slate-500 text-sm">Chưa có bài tập nào</p>
            : items.map((a) => (
              <div key={a.id} className="bg-white/5 rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-sm">{a.title}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Hạn: {fmtDate(a.deadline)} · Tối đa {Number(a.maxScore)} điểm · {a.allowResubmit ? 'Cho nộp lại' : 'Không nộp lại'}
                    </p>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => openSubmissions(a)} title="Bài nộp" className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10 transition-colors relative">
                      <Users size={15} />
                      {a._count.submissions > 0 && (
                        <span className="absolute -top-1 -right-1 bg-indigo-500 text-white text-[9px] font-bold rounded-full min-w-[15px] h-[15px] flex items-center justify-center">{a._count.submissions}</span>
                      )}
                    </button>
                    <button onClick={() => openEdit(a)} title="Sửa" className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 transition-colors"><Pencil size={15} /></button>
                    <button onClick={() => setConfirm(a)} title="Xóa" className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"><Trash2 size={15} /></button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      {view === 'form' && (
        <div className="space-y-4">
          <button onClick={() => setView('list')} className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"><ArrowLeft size={13} /> Danh sách</button>
          <FormField label="Tiêu đề">
            <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Bài tập tuần 1" />
          </FormField>
          <FormField label="Mô tả / yêu cầu">
            <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Yêu cầu chi tiết..." />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <FormField label="Deadline">
              <Input type="datetime-local" value={form.deadline} onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))} />
            </FormField>
            <FormField label="Điểm tối đa">
              <Input type="number" min="1" value={form.maxScore} onChange={(e) => setForm((f) => ({ ...f, maxScore: e.target.value }))} />
            </FormField>
            <FormField label="Nộp lại">
              <Select value={form.allowResubmit} onChange={(e) => setForm((f) => ({ ...f, allowResubmit: e.target.value }))}>
                <option value="true">Cho phép</option>
                <option value="false">Không</option>
              </Select>
            </FormField>
          </div>
          <label className="flex items-center gap-2 border-2 border-dashed border-white/15 hover:border-indigo-400/50 rounded-xl px-4 py-3 cursor-pointer transition-colors text-sm text-slate-300">
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            <Upload size={15} className="text-slate-500" />
            {file ? file.name : editing?.fileUrl ? 'Thay file đề bài (đang có file)' : 'Đính kèm đề bài (tuỳ chọn)'}
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setView('list')}>Huỷ</Button>
            <Button onClick={save} disabled={busy || !form.title}>{busy ? 'Đang lưu...' : editing ? 'Cập nhật' : 'Tạo bài tập'}</Button>
          </div>
        </div>
      )}

      {view === 'submissions' && (
        <div className="space-y-3">
          <button onClick={() => setView('list')} className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"><ArrowLeft size={13} /> Danh sách bài tập</button>
          {!subsData ? <p className="text-center py-8 text-slate-500 text-sm">Đang tải...</p>
            : subsData.submissions.length === 0 ? <p className="text-center py-8 text-slate-500 text-sm">Chưa có bài nộp nào</p>
            : subsData.submissions.map((s) => (
              <div key={s.id} className="bg-white/5 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-white">{s.student.fullName} {s.student.userCode && <span className="text-xs text-slate-500 font-normal">({s.student.userCode})</span>}</p>
                    <p className="text-xs text-slate-500">Nộp lần {s.attempt} · {fmtDate(s.submittedAt)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a href={s.fileUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-300 hover:underline flex items-center gap-1"><ExternalLink size={12} /> Bài làm</a>
                    <Badge variant={s.status === 'GRADED' ? 'green' : 'yellow'}>{s.status === 'GRADED' ? `${s.score}/${Number(subsData.assignment.maxScore)}` : 'Chờ chấm'}</Badge>
                  </div>
                </div>
                {s.note && <p className="text-xs text-slate-400">💬 SV: {s.note}</p>}
                <div className="flex gap-2 items-start">
                  <Input
                    type="number" min="0" max={Number(subsData.assignment.maxScore)}
                    placeholder={`Điểm /${Number(subsData.assignment.maxScore)}`}
                    className="!w-28 !py-2"
                    value={grading[s.id]?.score ?? (s.score ?? '')}
                    onChange={(e) => setGrading((g) => ({ ...g, [s.id]: { ...g[s.id], score: e.target.value } }))}
                  />
                  <Input
                    placeholder="Nhận xét (tuỳ chọn)"
                    className="!py-2"
                    value={grading[s.id]?.feedback ?? (s.feedback ?? '')}
                    onChange={(e) => setGrading((g) => ({ ...g, [s.id]: { ...g[s.id], feedback: e.target.value } }))}
                  />
                  <Button size="sm" onClick={() => grade(s.id)} disabled={busy}>Chấm</Button>
                </div>
              </div>
            ))}
        </div>
      )}

      {confirm && (
        <Confirm
          message={`Xóa bài tập "${confirm.title}"? Toàn bộ bài nộp cũng bị xóa.`}
          onConfirm={async () => { await deleteAssignment(classId, confirm.id); setConfirm(null); load(); }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </Modal>
  );
}
