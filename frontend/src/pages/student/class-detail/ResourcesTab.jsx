import { useEffect, useState } from 'react';
import { PlayCircle, FileText, ClipboardList, Search } from 'lucide-react';
import * as studentApi from '../../../api/student.api';
import { fmtDuration } from './format';

/* ================= Tài nguyên ================= */
export default function ResourcesTab({ classId }) {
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
