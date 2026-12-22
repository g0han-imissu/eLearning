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
 * một thẻ lớn căn giữa, nửa trái là thương hiệu, nửa phải là biểu mẫu.
 */
export default function AuthShell({ headline, tagline, children }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-4 sm:p-8">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="absolute -bottom-40 -right-24 h-[26rem] w-[26rem] rounded-full bg-fuchsia-600/10 blur-3xl" />
      </div>

      <div className="fixed right-4 top-4 z-30">
        <ThemeToggle showLabel />
      </div>

      <div className="animate-page relative grid w-full max-w-5xl overflow-hidden rounded-[var(--radius-xl)] lg:min-h-[600px] lg:grid-cols-12">
        <div className="glass absolute inset-0 rounded-[var(--radius-xl)]" />

        {/* Nửa thương hiệu */}
        <div className="on-dark-surface relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-10 text-white lg:col-span-6 lg:flex">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '24px 24px' }}
          />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white/15 ring-1 ring-inset ring-white/25">
                <GraduationCap size={20} className="text-white" />
              </div>
              <div>
                <span className="block text-sm font-extrabold leading-none tracking-tight">LMS Platform</span>
                <span className="mt-1 block text-xs font-medium text-indigo-100/75">Education Cloud</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-xs font-semibold ring-1 ring-inset ring-white/20">
              <Sparkles size={12} /> Thế hệ mới
            </span>
          </div>

          <div className="relative my-auto py-10">
            <h2 className="whitespace-pre-line text-[26px] font-extrabold leading-[1.25] tracking-tight">
              {headline}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-indigo-100/85">
              {tagline}
            </p>
            <div className="mt-8 grid grid-cols-2 gap-2.5">
              {FEATURES.map(({ icon, label, desc }) => (
                <div key={label} className="rounded-[var(--radius)] bg-white/10 p-3 ring-1 ring-inset ring-white/15">
                  <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-lg bg-white/15">
                    {createElement(icon, { size: 14, className: 'text-white' })}
                  </div>
                  <p className="text-xs font-bold leading-snug text-white">{label}</p>
                  <p className="mt-0.5 text-[11px] text-indigo-100/75">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex items-center justify-between border-t border-white/15 pt-4 text-[11px] text-indigo-100/70">
            <span>© {new Date().getFullYear()} LMS Platform</span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck size={13} className="text-emerald-300" /> Bảo mật & Realtime
            </span>
          </div>
        </div>

        {/* Nửa biểu mẫu */}
        <div className="relative flex items-center justify-center px-6 py-10 sm:px-10 sm:py-12 lg:col-span-6">
          <div className="w-full max-w-sm">
            <div className="mb-8 flex items-center justify-center gap-2.5 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-gradient-to-br from-indigo-500 to-violet-600 text-white ring-1 ring-inset ring-white/20">
                <GraduationCap size={20} />
              </div>
              <div>
                <span className="block text-base font-extrabold leading-none text-white">LMS Platform</span>
                <span className="mt-0.5 block text-xs font-medium text-indigo-300/80">Education Cloud</span>
              </div>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
