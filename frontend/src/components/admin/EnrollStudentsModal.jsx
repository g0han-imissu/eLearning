import { useState } from 'react';
import { Search } from 'lucide-react';
import { enrollClass } from '../../api/learning.api';
import Modal from '../ui/Modal';
import { Button } from '../ui/FormField';

// Ghi danh nhiều học viên vào 1 lớp
export default function EnrollStudentsModal({ classItem, students, onClose, onEnrolled }) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const q = search.toLowerCase();
  const filtered = students.filter(s =>
    s.fullName?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q)
  );

  const toggle = (id) =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleEnroll = async () => {
    if (selectedIds.length === 0) { setError('Vui lòng chọn ít nhất một học viên.'); return; }
    setLoading(true); setError('');
    try {
      await Promise.all(selectedIds.map(studentId => enrollClass({ classId: classItem.id, studentId })));
      onEnrolled?.();
      onClose();
    } catch (e) {
      setError(e.response?.data?.message || 'Ghi danh thất bại');
    } finally { setLoading(false); }
  };

  return (
    <Modal title={`Thêm học viên — ${classItem.title}`} onClose={onClose}>
      <div className="space-y-3">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Tìm theo tên, email..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <div className="border border-white/10 rounded-xl overflow-hidden max-h-72 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6">Không tìm thấy học viên</p>
          ) : filtered.map(s => (
            <label key={s.id} className="flex items-center gap-3 px-4 py-3 hover:bg-white/5 cursor-pointer border-b border-white/10 last:border-0 transition-colors">
              <input
                type="checkbox"
                checked={selectedIds.includes(s.id)}
                onChange={() => toggle(s.id)}
                className="w-4 h-4 rounded border-white/15 text-indigo-300 focus:ring-indigo-500"
              />
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold text-slate-300 flex-shrink-0">
                {s.fullName?.[0]}
              </div>
              <div>
                <p className="text-sm font-medium text-white">{s.fullName}</p>
                <p className="text-xs text-slate-500">{s.email}</p>
              </div>
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-500">
            Đã chọn <span className="font-semibold text-indigo-300">{selectedIds.length}</span> học viên
          </span>
          <div className="flex gap-2">
            {selectedIds.length > 0 && (
              <Button variant="ghost" onClick={() => setSelectedIds([])}>Bỏ chọn</Button>
            )}
            <Button variant="outline" onClick={onClose}>Huỷ</Button>
            <Button onClick={handleEnroll} disabled={loading}>
              {loading ? 'Đang ghi danh...' : 'Ghi danh'}
            </Button>
          </div>
        </div>
        {error && <p className="text-red-400 text-xs">{error}</p>}
      </div>
    </Modal>
  );
}
