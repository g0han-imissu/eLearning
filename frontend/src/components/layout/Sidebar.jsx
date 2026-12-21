import { useEffect, useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, X, GraduationCap } from 'lucide-react';
import { createElement } from 'react';
import useAuthStore from '../../stores/authStore';
import { logout as logoutApi } from '../../api/auth.api';
import { getUnreadCount } from '../../api/chat.api';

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
      {/* Mobile backdrop */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-slate-950/70 backdrop-blur-sm lg:hidden transition-opacity ${
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[268px] bg-slate-950/75 backdrop-blur-2xl border-r border-white/[0.08] text-white flex flex-col transform transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Subtle top gradient glow */}
        <div className="pointer-events-none absolute -top-20 -left-10 w-56 h-56 rounded-full bg-indigo-600/15 blur-3xl" />

        {/* Brand */}
        <div className="relative px-5 h-16 flex items-center justify-between border-b border-white/[0.06]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/40 ring-1 ring-white/20 flex-shrink-0">
              <GraduationCap size={20} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm text-white tracking-tight truncate">{title}</p>
              {subtitle && <p className="text-[11px] text-indigo-300/85 font-medium truncate">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            aria-label="Đóng menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* User info */}
        <div className="relative mx-3.5 mt-4 mb-2 p-3 rounded-2xl bg-gradient-to-br from-white/[0.07] to-white/[0.02] border border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="relative flex-shrink-0">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 text-white flex items-center justify-center text-xs font-bold overflow-hidden ring-2 ring-white/15 shadow-md">
                {user?.avatarUrl
                  ? <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
                  : <span>{user?.fullName?.[0]?.toUpperCase() || 'U'}</span>}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-slate-950" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user?.fullName || 'Người dùng'}</p>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">{user?.email}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="relative flex-1 px-3.5 py-3 space-y-1 overflow-y-auto">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Điều hướng</p>
          {links.map(({ to, icon, label, end: endProp, showUnread }) => (
            <NavLink
              key={to}
              to={to}
              end={endProp !== false}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500/95 via-violet-500/95 to-purple-600/95 text-white shadow-lg shadow-indigo-600/30 ring-1 ring-inset ring-white/20'
                    : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {createElement(icon, {
                    size: 18,
                    className: isActive
                      ? 'text-white drop-shadow-sm'
                      : 'text-slate-500 group-hover:text-indigo-300 transition-colors',
                  })}
                  <span className="truncate">{label}</span>
                  {showUnread && unread > 0 && (
                    <span className="ml-auto bg-rose-500 text-white text-[10px] font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5 shadow-sm shadow-rose-500/40">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Logout */}
        <div className="relative px-3.5 py-4 border-t border-white/[0.06]">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-rose-500/12 hover:text-rose-300 w-full transition-all duration-150"
          >
            <LogOut size={17} />
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
