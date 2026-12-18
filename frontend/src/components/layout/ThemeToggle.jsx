import { Sun, Moon } from 'lucide-react';
import useThemeStore from '../../stores/themeStore';

export default function ThemeToggle({ showLabel = false, className = '' }) {
  const { theme, toggleTheme } = useThemeStore();
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isLight ? 'Chuyển sang giao diện Tối' : 'Chuyển sang giao diện Sáng'}
      aria-label={isLight ? 'Chuyển sang giao diện Tối' : 'Chuyển sang giao diện Sáng'}
      className={`inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] hover:bg-white/[0.1] hover:border-white/20 text-slate-300 hover:text-white transition-all duration-150 cursor-pointer ${
        showLabel ? 'px-3 py-2 text-xs font-semibold' : 'p-2.5'
      } ${className}`}
    >
      {isLight ? (
        <Moon size={16} className="text-indigo-500" />
      ) : (
        <Sun size={16} className="text-amber-300" />
      )}
      {showLabel && <span>{isLight ? 'Chế độ tối' : 'Chế độ sáng'}</span>}
    </button>
  );
}
