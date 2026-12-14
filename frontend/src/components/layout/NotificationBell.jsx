import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Bell, ClipboardList, Megaphone, Award, Video, X } from 'lucide-react';
import useAuthStore from '../../stores/authStore';

const ICON = { ASSIGNMENT: ClipboardList, ANNOUNCEMENT: Megaphone, GRADED: Award, LIVE: Video };
const MAX_ITEMS = 30;
const storageKey = (userId) => `notifications:${userId}`;

const timeAgo = (iso) => {
  const s = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'vừa xong';
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
};

const loadStored = (userId) => {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId)) || '[]');
  } catch {
    return [];
  }
};

// Chuông thông báo realtime: nhận sự kiện "notification" từ socket server (phòng cá nhân của user)
export default function NotificationBell() {
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  const userId = useAuthStore((s) => s.user?.id);
  const [items, setItems] = useState(() => (userId ? loadStored(userId) : []));
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!accessToken || !userId) return;
    const socket = io(import.meta.env.VITE_SOCKET_URL || '/', { auth: { token: accessToken } });
    socket.on('notification', (n) => {
      setItems((prev) => {
        const next = [{ ...n, read: false }, ...prev.filter((x) => x.id !== n.id)].slice(0, MAX_ITEMS);
        localStorage.setItem(storageKey(userId), JSON.stringify(next));
        return next;
      });
      setToast(n);
    });
    return () => socket.disconnect();
  }, [accessToken, userId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Đóng dropdown khi bấm ra ngoài
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const persist = (next) => {
    setItems(next);
    if (userId) localStorage.setItem(storageKey(userId), JSON.stringify(next));
  };
  const unread = items.filter((n) => !n.read).length;

  const openItem = (n) => {
    persist(items.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    setOpen(false);
    if (n.link) navigate(n.link);
  };

  return (
    <div ref={boxRef} className="fixed top-3 right-4 z-40">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative p-2.5 rounded-xl bg-slate-900/70 backdrop-blur ring-1 ring-white/10 text-slate-300 hover:text-white hover:bg-slate-800/80"
        aria-label={`Thông báo${unread ? ` (${unread} chưa đọc)` : ''}`}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-[70vh] overflow-y-auto rounded-2xl bg-slate-900/95 backdrop-blur-xl ring-1 ring-white/10 shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <p className="text-sm font-semibold text-white">Thông báo</p>
            {items.length > 0 && (
              <div className="flex gap-3">
                <button onClick={() => persist(items.map((x) => ({ ...x, read: true })))} className="text-xs text-indigo-300 hover:underline">Đánh dấu đã đọc</button>
                <button onClick={() => persist([])} className="text-xs text-slate-400 hover:underline">Xoá</button>
              </div>
            )}
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">Chưa có thông báo</p>
          ) : items.map((n) => {
            const Icon = ICON[n.type] || Bell;
            return (
              <button key={n.id} onClick={() => openItem(n)} className={`w-full text-left flex gap-3 px-4 py-3 hover:bg-white/5 ${n.read ? '' : 'bg-indigo-500/[0.07]'}`}>
                <Icon size={16} className="text-indigo-300 mt-0.5 flex-shrink-0" />
                <span className="min-w-0">
                  <span className="block text-sm text-white">{n.title}</span>
                  {n.body && <span className="block text-xs text-slate-400 truncate">{n.body}</span>}
                  <span className="block text-[11px] text-slate-500 mt-0.5">{timeAgo(n.createdAt)}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}

      {toast && !open && (
        <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-slate-900/95 backdrop-blur-xl ring-1 ring-indigo-500/30 shadow-2xl p-4 flex gap-3 animate-modal" role="status">
          {(() => { const Icon = ICON[toast.type] || Bell; return <Icon size={18} className="text-indigo-300 flex-shrink-0 mt-0.5" />; })()}
          <button className="min-w-0 text-left flex-1" onClick={() => openItem(toast)}>
            <span className="block text-sm font-medium text-white">{toast.title}</span>
            {toast.body && <span className="block text-xs text-slate-400 truncate">{toast.body}</span>}
          </button>
          <button onClick={() => setToast(null)} className="text-slate-500 hover:text-white" aria-label="Đóng"><X size={14} /></button>
        </div>
      )}
    </div>
  );
}
