import { useEffect, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, X, GraduationCap } from 'lucide-react';
import { createElement } from 'react';
import useAuthStore from '../../stores/authStore';
import { logout as logoutApi } from '../../api/auth.api';
import { getUnreadCount } from '../../api/chat.api';

const cx = (...parts) => parts.filter(Boolean).join(' ');

export default function Sidebar({ title, subtitle, links, open = false, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshToken, logout, user } = useAuthStore();
  const [unread, setUnread] = useState(0);

  // Badge tin nhắn chưa đọc — chỉ poll khi menu có mục Tin nhắn
  const hasMessages = links.some((l) => l.showUnread);
  useEffect(() => {
    if (!hasMessages) return;
    const fetchUnread = () => getUnreadCount().then((r) => setUnread(r.data.total)).catch(() => {});
    fetchUnread();
    const t = setInterval(fetchUnread, 30000);
    return () => clearInterval(t);
  }, [hasMessages, location.pathname]);

  const handleLogout = async () => {
    try { await logoutApi({ refreshToken }); } catch { /* Continue local logout if the request fails. */ }
    logout();
    navigate('/login');
  };

  return (
    <>
      {/* Lớp phủ trên mobile */}
      <div
        onClick={onClose}
        className={cx(
          'fixed inset-0 z-30 bg-slate-950/70 backdrop-blur-sm transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      <aside
        className={cx(
          'fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-white/[0.08] bg-slate-950/80 text-white backdrop-blur-2xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Thương hiệu */}
        <div className="flex h-16 items-center justify-between border-b border-white/[0.07] px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-950/40 ring-1 ring-inset ring-white/20">
              <GraduationCap size={18} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-tight text-white">{title}</p>
              {subtitle && <p className="truncate text-xs text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Đóng menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Người dùng */}
        <div className="mx-3 mt-3 rounded-[var(--radius)] border border-white/[0.07] bg-white/[0.04] p-3">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-shrink-0">
              <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold text-white ring-1 ring-inset ring-white/20">
                {user?.avatarUrl
                  ? <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" />
                  : <span>{user?.fullName?.[0]?.toUpperCase() || 'U'}</span>}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-950" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.fullName || 'Người dùng'}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Điều hướng */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Điều hướng</p>
          {links.map(({ to, icon, label, end: endProp, showUnread }) => (
            <NavLink
              key={to}
              to={to}
              end={endProp !== false}
              onClick={onClose}
              className={({ isActive }) =>
                cx(
                  'group relative flex items-center gap-3 rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-[color:var(--accent-soft)] text-white ring-1 ring-inset ring-indigo-400/30'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-indigo-400" />
                  )}
                  {createElement(icon, {
                    size: 18,
                    className: isActive ? 'text-indigo-300' : 'text-slate-500 transition-colors group-hover:text-indigo-300',
                  })}
                  <span className="truncate">{label}</span>
                  {showUnread && unread > 0 && (
                    <span className="ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Đăng xuất */}
        <div className="border-t border-white/[0.07] px-3 py-3">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-[var(--radius)] px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut size={17} />
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
