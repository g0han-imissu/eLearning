import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { LogIn, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { login } from '../../api/auth.api';
import useAuthStore from '../../stores/authStore';
import AuthShell from '../../components/layout/AuthShell';
import FormField, { Input, Button } from '../../components/ui/FormField';

export default function LoginPage() {
  const navigate = useNavigate();
  const notice = useLocation().state?.message;
  const setAuth = useAuthStore((s) => s.setAuth);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    try {
      const res = await login(data);
      setAuth(res.data);
      if (res.data.user?.mustChangePassword) return navigate('/first-password');
      const roles = res.data.user?.roles || [];
      if (roles.includes('SUPER_ADMIN')) navigate('/super');
      else if (roles.includes('ORG_ADMIN') || roles.includes('ADMIN')) navigate('/admin');
      else if (roles.includes('TEACHER')) navigate('/teacher');
      else navigate('/student');
    } catch (err) {
      setError(err.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      headline={'Hệ thống quản lý\nđào tạo trực tuyến'}
      tagline="Quản lý lớp học, bài giảng, lớp học trực tuyến và theo dõi tiến độ học tập — tất cả trong một nền tảng."
    >
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-300 bg-indigo-500/15 ring-1 ring-indigo-400/25 px-2.5 py-1 rounded-full mb-3">
          Cổng đăng nhập
        </span>
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-white tracking-tight">
          Chào mừng trở lại
        </h1>
        <p className="text-slate-400 text-sm mt-1.5">
          Đăng nhập để tiếp tục hành trình học tập của bạn
        </p>
      </div>

      {notice && !error && (
        <div className="bg-emerald-500/12 border border-emerald-400/30 text-emerald-200 rounded-xl px-4 py-3 mb-5 text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="bg-red-500/12 border border-red-400/30 text-red-200 rounded-xl px-4 py-3 mb-5 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormField label="Email hoặc tên đăng nhập" error={errors.email?.message}>
          <Input
            type="text"
            autoComplete="username"
            placeholder="email@example.com hoặc bkhn.gv001"
            {...register('email', { required: 'Vui lòng nhập email hoặc tên đăng nhập' })}
          />
        </FormField>

        <FormField label="Mật khẩu" error={errors.password?.message}>
          <div className="relative">
            <Input
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              className="pr-11"
              {...register('password', { required: 'Vui lòng nhập mật khẩu' })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white transition-colors"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </FormField>

        <div className="flex items-center justify-end -mt-2">
          <Link to="/forgot-password" className="text-xs font-medium text-indigo-300 hover:text-indigo-200 hover:underline">
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" disabled={loading} className="w-full !py-3 !mt-6">
          <LogIn size={16} />
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>

      <div className="mt-8 pt-6 border-t border-white/10 space-y-2.5 text-center text-sm text-slate-400">
        <p>
          Chưa có tài khoản?{' '}
          <Link to="/register" className="text-indigo-300 hover:text-indigo-200 hover:underline font-semibold">
            Đăng ký ngay
          </Link>
        </p>
        <p>
          Đại diện trường / doanh nghiệp?{' '}
          <Link to="/org-register" className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 hover:underline font-semibold">
            Đăng ký tổ chức <ArrowRight size={13} />
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
