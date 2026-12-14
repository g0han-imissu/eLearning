import { useEffect, useState, useCallback } from 'react';
import { ChevronDown } from 'lucide-react';
import * as studentApi from '../../../api/student.api';
import { fmtDate } from './format';

/* ================= Thông báo ================= */
export default function AnnouncementsTab({ classId }) {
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
