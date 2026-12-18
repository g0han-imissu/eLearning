import { GraduationCap, BookOpen, Users, Video, Sparkles, ShieldCheck } from 'lucide-react';
import { createElement } from 'react';
import ThemeToggle from './ThemeToggle';

const FEATURES = [
  { icon: BookOpen, label: 'Bài giảng đa phương tiện', desc: 'Video, tài liệu & quiz' },
  { icon: Video, label: 'Lớp học trực tuyến', desc: 'Tương tác live realtime' },
  { icon: Users, label: 'Đa tổ chức SaaS', desc: 'Phân quyền chặt chẽ' },
  { icon: GraduationCap, label: 'Báo cáo KPI & AI', desc: 'Cảnh báo sớm tiến độ' },
];

/**
 * AuthShell — khung chung cho các trang đăng nhập/đăng ký:
 * thẻ kính lớn căn giữa màn hình, chia 2 nửa brand + form.
 */
export default function AuthShell({ headline, tagline, children }) {
  return (
    <div className="relative min-h-screen flex items-center justify-center p-4 sm:p-8 overflow-hidden">
      {/* Ambient glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-600/20 blur-3xl animate-float" />
        <div className="absolute -bottom-32 -right-20 w-[28rem] h-[28rem] rounded-full bg-fuchsia-600/15 blur-3xl animate-float" style={{ animationDelay: '-4s' }} />
      </div>

      {/* Floating Theme Toggle */}
      <div className="fixed top-4 right-4 z-30">
        <ThemeToggle showLabel />
      </div>

      <div className="relative w-full max-w-5xl lg:min-h-[620px] glass !rounded-3xl overflow-hidden grid lg:grid-cols-12 shadow-2xl shadow-black/60 animate-page">
        {/* Specular top highlight */}
        <div className="pointer-events-none absolute -top-px inset-x-10 h-px bg-gradient-to-r from-transparent via-indigo-400/70 to-transparent z-10" />

        {/* Brand panel */}
        <div className="on-dark-surface relative hidden lg:flex lg:col-span-6 flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-800 text-white p-11">
          <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-sky-400/25 blur-3xl animate-float" />
          <div className="absolute -left-12 bottom-6 w-64 h-64 rounded-full bg-fuchsia-400/25 blur-3xl animate-float" style={{ animationDelay: '-3s' }} />
          <div
            className="absolute inset-0 opacity-[0.09]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '24px 24px',
            }}
          />

          {/* Top brand header */}
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-white/15 backdrop-blur-md rounded-2xl flex items-center justify-center ring-1 ring-white/25 shadow-lg shadow-black/20">
                <GraduationCap size={22} className="text-white" />
              </div>
              <div>
                <span className="block text-base font-extrabold tracking-tight leading-none">LMS Platform</span>
                <span className="block text-[11px] text-indigo-100/75 font-medium mt-1">Education Cloud</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-full ring-1 ring-white/20">
              <Sparkles size={12} /> Thế hệ mới
            </span>
          </div>

          {/* Center headline + features */}
          <div className="relative my-auto py-10">
            <h2 className="text-[30px] font-extrabold leading-[1.2] tracking-tight whitespace-pre-line">
              {headline}
            </h2>
            <p className="text-indigo-100/85 mt-4 max-w-md text-sm leading-relaxed">
              {tagline}
            </p>
            <div className="grid grid-cols-2 gap-3 mt-9">
              {FEATURES.map(({ icon, label, desc }) => (
                <div
                  key={label}
                  className="group bg-white/[0.11] hover:bg-white/[0.17] backdrop-blur-md rounded-2xl p-3.5 ring-1 ring-white/15 transition-all duration-200 hover:-translate-y-0.5"
                >
                  <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center mb-2.5 group-hover:scale-105 transition-transform">
                    {createElement(icon, { size: 15, className: 'text-white' })}
                  </div>
                  <p className="text-xs font-bold text-white leading-snug">{label}</p>
                  <p className="text-[11px] text-indigo-100/75 mt-0.5">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom footer */}
          <div className="relative flex items-center justify-between text-[11px] text-indigo-100/70 pt-4 border-t border-white/15">
            <span>© {new Date().getFullYear()} LMS Platform</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck size={13} className="text-emerald-300" /> Bảo mật & Realtime
            </span>
          </div>
        </div>

        {/* Form panel */}
        <div className="lg:col-span-6 flex items-center justify-center px-6 py-10 sm:px-12 sm:py-14 bg-slate-950/35">
          <div className="w-full max-w-sm">
            {/* Logo cho mobile (brand panel bị ẩn) */}
            <div className="lg:hidden flex items-center gap-3 mb-9 justify-center">
              <div className="w-11 h-11 bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/40 ring-1 ring-white/20">
                <GraduationCap size={22} />
              </div>
              <div>
                <span className="block text-lg font-extrabold text-white leading-none">LMS Platform</span>
                <span className="block text-[11px] text-indigo-300/80 font-medium mt-0.5">Education Cloud</span>
              </div>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
