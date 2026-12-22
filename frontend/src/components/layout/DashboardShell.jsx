import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Menu, GraduationCap, Calendar } from 'lucide-react';
import Sidebar from './Sidebar';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';

const formatToday = () =>
  new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

export default function DashboardShell({ title, subtitle, links }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen text-slate-200">
      <Sidebar title={title} subtitle={subtitle} links={links} open={open} onClose={() => setOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Thanh trên cùng */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-slate-950/70 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              onClick={() => setOpen(true)}
              className="rounded-lg p-2 text-slate-300 transition-colors hover:bg-white/10 hover:text-white lg:hidden"
              aria-label="Mở menu"
            >
              <Menu size={20} />
            </button>

            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-gradient-to-br from-indigo-500 to-violet-600 text-white">
                <GraduationCap size={16} />
              </div>
              <span className="truncate text-sm font-bold text-white">{title}</span>
            </div>

            <div className="hidden items-center gap-2.5 text-xs text-slate-400 lg:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 font-medium capitalize text-slate-300">
                <Calendar size={13} className="text-indigo-400" />
                {formatToday()}
              </span>
              {subtitle && <span className="text-slate-500">{subtitle}</span>}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle showLabel />
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-auto px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
          <div className="animate-page mx-auto w-full max-w-[1360px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
