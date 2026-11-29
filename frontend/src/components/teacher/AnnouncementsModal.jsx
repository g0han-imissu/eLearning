import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Eye } from 'lucide-react';
import { getAnnouncements, createAnnouncement, deleteAnnouncement } from '../../api/teacher.api';
import Modal from '../ui/Modal';
import Confirm from '../ui/Confirm';
import FormField, { Input, Textarea, Button } from '../ui/FormField';

const fmtDate = (d) => new Date(d).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

export default function AnnouncementsModal({ classItem, onClose }) {
  const classId = classItem.id;
  const [items, setItems] = useState(null);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => getAnnouncements(classId).then((r) => setItems(r.data)), [classId]);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    setBusy(true);
    try {
      await createAnnouncement(classId, { title, body });
      setTitle(''); setBody(''); setCreating(false);
      load();
    } finally { setBusy(false); }
  };

  return (
    <Modal title={`Thông báo — ${classItem.title}`} onClose={onClose} size="lg">
      <div className="space-y-3">
        {!creating ? (
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setCreating(true)}><Plus size={14} /> Đăng thông báo</Button>
          </div>
        ) : (
          <div className="bg-white/5 rounded-xl p-4 space-y-3">
            <FormField label="Tiêu đề">
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Thông báo lịch học tuần này" />
            </FormField>
            <FormField label="Nội dung">
              <Textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Nội dung chi tiết..." />
            </FormField>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setCreating(false)}>Huỷ</Button>
              <Button size="sm" onClick={create} disabled={busy || !title || !body}>{busy ? 'Đang đăng...' : 'Đăng'}</Button>
            </div>
          </div>
        )}

        {!items ? <p className="text-center py-8 text-slate-500 text-sm">Đang tải...</p>
          : items.length === 0 ? <p className="text-center py-8 text-slate-500 text-sm">Chưa có thông báo nào</p>
          : items.map((a) => (
            <div key={a.id} className="bg-white/5 rounded-xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-white text-sm">{a.title}</p>
                  <p className="text-sm text-slate-300 mt-1 whitespace-pre-wrap">{a.body}</p>
                  <p className="text-xs text-slate-500 mt-2 flex items-center gap-3">
                    <span>{a.author?.fullName} · {fmtDate(a.createdAt)}</span>
                    <span className="flex items-center gap-1"><Eye size={11} /> {a._count?.reads ?? 0} đã đọc</span>
                  </p>
                </div>
                <button onClick={() => setConfirm(a)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors flex-shrink-0">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
      </div>

      {confirm && (
        <Confirm
          message={`Xóa thông báo "${confirm.title}"?`}
          onConfirm={async () => { await deleteAnnouncement(classId, confirm.id); setConfirm(null); load(); }}
          onCancel={() => setConfirm(null)}
        />
      )}
    </Modal>
  );
}
