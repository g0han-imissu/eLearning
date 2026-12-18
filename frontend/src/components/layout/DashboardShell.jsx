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

      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky glass top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 bg-slate-950/65 backdrop-blur-2xl border-b border-white/[0.08] px-4 sm:px-8 lg:px-10 h-16">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setOpen(true)}
              className="lg:hidden p-2 text-slate-300 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              aria-label="Mở menu"
            >
              <Menu size={20} />
            </button>

            <div className="flex lg:hidden items-center gap-2.5">
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
                <GraduationCap size={16} />
              </div>
              <span className="font-bold text-sm text-white truncate">{title}</span>
            </div>

            <div className="hidden lg:flex items-center gap-2.5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.08] text-slate-300 font-medium capitalize">
                <Calendar size={13} className="text-indigo-400" />
                {formatToday()}
              </span>
              {subtitle && (
                <span className="text-slate-500">• {subtitle}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle showLabel />
            <NotificationBell />
          </div>
        </header>

        <main className="flex-1 overflow-auto px-5 py-6 sm:px-8 sm:py-8 lg:px-10 lg:py-9">
          <div className="mx-auto w-full max-w-[1400px] animate-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
