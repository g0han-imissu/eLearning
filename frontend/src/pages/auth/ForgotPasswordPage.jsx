import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { KeyRound, Mail, ArrowLeft } from 'lucide-react';
import { forgotPassword, resetPassword } from '../../api/auth.api';
import AuthShell from '../../components/layout/AuthShell';
import FormField, { Input, Button } from '../../components/ui/FormField';

// Quên mật khẩu: bước 1 nhập email nhận OTP → bước 2 nhập OTP + mật khẩu mới
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const emailForm = useForm();
  const resetForm = useForm();
  const password = useWatch({ control: resetForm.control, name: 'newPassword' });

  const requestOtp = async ({ email: value }) => {
    setLoading(true);
    setError('');
    try {
      const res = await forgotPassword({ email: value.trim() });
      setEmail(value.trim());
      setInfo(res.data.message);
      setStep('reset');
    } catch (err) {
      setError(err.response?.data?.message || 'Không gửi được yêu cầu');
    } finally {
      setLoading(false);
    }
  };

  const submitReset = async ({ otp, newPassword }) => {
    setLoading(true);
    setError('');
    try {
      await resetPassword({ email, otp: otp.trim(), newPassword });
      navigate('/login', { replace: true, state: { message: 'Đặt lại mật khẩu thành công. Hãy đăng nhập.' } });
    } catch (err) {
      setError(err.response?.data?.message || 'Đặt lại mật khẩu thất bại');
      setLoading(false);
    }
  };

  return (
    <AuthShell
      headline={'Khôi phục\nmật khẩu'}
      tagline="Nhập email đã đăng ký, chúng tôi sẽ gửi mã xác nhận để bạn đặt mật khẩu mới."
    >
      <h1 className="text-2xl font-bold text-white tracking-tight">Quên mật khẩu</h1>
      <p className="text-slate-400 text-sm mt-2 mb-8">
        {step === 'email' ? 'Nhập email tài khoản của bạn' : `Nhập mã 6 số đã gửi tới ${email}`}
      </p>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl px-4 py-3 mb-5 text-sm">{error}</div>
      )}
      {info && step === 'reset' && !error && (
        <div className="bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 rounded-xl px-4 py-3 mb-5 text-sm">{info}</div>
      )}

      {step === 'email' ? (
        <form onSubmit={emailForm.handleSubmit(requestOtp)} className="space-y-6">
          <FormField label="Email" error={emailForm.formState.errors.email?.message}>
            <Input
              type="email"
              autoComplete="email"
              placeholder="email@example.com"
              {...emailForm.register('email', { required: 'Vui lòng nhập email' })}
            />
          </FormField>
          <Button type="submit" disabled={loading} className="w-full !py-3">
            <Mail size={16} />
            {loading ? 'Đang gửi...' : 'Gửi mã xác nhận'}
          </Button>
        </form>
      ) : (
        <form onSubmit={resetForm.handleSubmit(submitReset)} className="space-y-5">
          <FormField label="Mã OTP" error={resetForm.formState.errors.otp?.message}>
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={6}
              {...resetForm.register('otp', {
                required: 'Vui lòng nhập mã OTP',
                pattern: { value: /^\d{6}$/, message: 'Mã gồm 6 chữ số' },
              })}
            />
          </FormField>
          <FormField label="Mật khẩu mới" error={resetForm.formState.errors.newPassword?.message}>
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              {...resetForm.register('newPassword', {
                required: 'Vui lòng nhập mật khẩu mới',
                minLength: { value: 6, message: 'Tối thiểu 6 ký tự' },
              })}
            />
          </FormField>
          <FormField label="Nhập lại mật khẩu" error={resetForm.formState.errors.confirm?.message}>
            <Input
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              {...resetForm.register('confirm', {
                required: 'Vui lòng nhập lại mật khẩu',
                validate: (v) => v === password || 'Mật khẩu không khớp',
              })}
            />
          </FormField>
          <Button type="submit" disabled={loading} className="w-full !py-3 !mt-7">
            <KeyRound size={16} />
            {loading ? 'Đang xử lý...' : 'Đặt mật khẩu mới'}
          </Button>
          <button
            type="button"
            onClick={() => { setStep('email'); setError(''); resetForm.reset(); }}
            className="w-full text-sm text-slate-400 hover:text-slate-200"
          >
            Gửi lại mã / đổi email
          </button>
        </form>
      )}

      <p className="text-center text-sm text-slate-400 mt-8">
        <Link to="/login" className="inline-flex items-center gap-1 text-indigo-300 hover:text-indigo-200 hover:underline font-semibold">
          <ArrowLeft size={14} /> Quay lại đăng nhập
        </Link>
      </p>
    </AuthShell>
  );
}
