import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Bell, ClipboardList, Megaphone, Award, Video, X, CheckCheck } from 'lucide-react';
import useAuthStore from '../../stores/authStore';

const TYPE_STYLE = {
  ASSIGNMENT: { Icon: ClipboardList, bg: 'bg-indigo-500/20 text-indigo-300' },
  ANNOUNCEMENT: { Icon: Megaphone, bg: 'bg-amber-500/20 text-amber-300' },
  GRADED: { Icon: Award, bg: 'bg-emerald-500/20 text-emerald-300' },
  LIVE: { Icon: Video, bg: 'bg-rose-500/20 text-rose-300' },
};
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
    <div ref={boxRef} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`relative p-2.5 rounded-xl border transition-all duration-150 ${
          open
            ? 'bg-indigo-500/20 border-indigo-400/40 text-white shadow-lg shadow-indigo-600/20'
            : 'bg-white/[0.05] border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.1] hover:border-white/20'
        }`}
        aria-label={`Thông báo${unread ? ` (${unread} chưa đọc)` : ''}`}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-r from-rose-500 to-pink-500 text-white text-[10px] font-bold flex items-center justify-center shadow-md shadow-rose-500/40 ring-2 ring-slate-950">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-80 sm:w-96 max-h-[70vh] overflow-hidden rounded-2xl bg-slate-900/95 backdrop-blur-2xl border border-white/12 shadow-2xl shadow-black/60 animate-modal z-50 flex flex-col">
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-white/[0.03]">
            <div className="flex items-center gap-2">
              <p className="text-sm font-bold text-white">Thông báo</p>
              {unread > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300">
                  {unread} mới
                </span>
              )}
            </div>
            {items.length > 0 && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => persist(items.map((x) => ({ ...x, read: true })))}
                  className="inline-flex items-center gap-1 text-xs text-indigo-300 hover:text-indigo-200 font-medium"
                >
                  <CheckCheck size={13} /> Đọc hết
                </button>
                <button
                  onClick={() => persist([])}
                  className="text-xs text-slate-400 hover:text-rose-300 transition-colors"
                >
                  Xoá
                </button>
              </div>
            )}
          </div>

          <div className="overflow-y-auto divide-y divide-white/[0.06]">
            {items.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell size={28} className="mx-auto text-slate-600 mb-2" />
                <p className="text-sm text-slate-400 font-medium">Chưa có thông báo nào</p>
                <p className="text-xs text-slate-500 mt-0.5">Các cập nhật mới sẽ xuất hiện tại đây</p>
              </div>
            ) : items.map((n) => {
              const { Icon, bg } = TYPE_STYLE[n.type] || { Icon: Bell, bg: 'bg-indigo-500/20 text-indigo-300' };
              return (
                <button
                  key={n.id}
                  onClick={() => openItem(n)}
                  className={`w-full text-left flex items-start gap-3 px-4 py-3.5 hover:bg-white/[0.06] transition-colors ${
                    n.read ? '' : 'bg-indigo-500/[0.08]'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${bg}`}>
                    <Icon size={15} />
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="block text-sm font-medium text-white truncate">{n.title}</span>
                      {!n.read && <span className="w-2 h-2 rounded-full bg-indigo-400 flex-shrink-0" />}
                    </span>
                    {n.body && <span className="block text-xs text-slate-400 truncate mt-0.5">{n.body}</span>}
                    <span className="block text-[11px] text-slate-500 mt-1">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {toast && !open && (
        <div
          className="fixed bottom-5 right-5 z-50 w-80 sm:w-96 rounded-2xl bg-slate-900/95 backdrop-blur-2xl border border-indigo-400/35 shadow-2xl shadow-indigo-950/60 p-4 flex items-start gap-3 animate-modal"
          role="status"
        >
          {(() => {
            const { Icon, bg } = TYPE_STYLE[toast.type] || { Icon: Bell, bg: 'bg-indigo-500/20 text-indigo-300' };
            return (
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${bg}`}>
                <Icon size={17} />
              </div>
            );
          })()}
          <button className="min-w-0 text-left flex-1" onClick={() => openItem(toast)}>
            <span className="block text-sm font-semibold text-white">{toast.title}</span>
            {toast.body && <span className="block text-xs text-slate-300 truncate mt-0.5">{toast.body}</span>}
          </button>
          <button
            onClick={() => setToast(null)}
            className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Đóng"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
