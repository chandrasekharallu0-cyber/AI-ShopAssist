import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Headphones } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorBanner from '../components/common/ErrorBanner';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login, isLoading, error } = useAuthStore();
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldError, setFieldError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFieldError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setFieldError('Email and password are required.');
      return;
    }
    const result = await login(form.email, form.password);
    if (result.success) {
      const currentUser = useAuthStore.getState().user;
      navigate(['support', 'admin'].includes(currentUser?.role) ? '/dashboard' : '/chat');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-700 text-white">
            <Headphones className="h-4 w-4" strokeWidth={2} />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 leading-none">
              ShopAssist
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">Sign in to your support workspace</p>
          </div>
        </div>

        <div className="panel p-6">
          {(error || fieldError) && (
            <div className="mb-4">
              <ErrorBanner message={fieldError || error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email address
              </label>
              <input
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                className="input-field"
                placeholder="you@example.com"
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                className="input-field"
                placeholder="Enter your password"
                disabled={isLoading}
              />
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading && <LoadingSpinner size="sm" className="text-white" />}
              {isLoading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 mt-5">
            New customer?{' '}
            <Link to="/register" className="text-brand-700 hover:underline font-medium">
              Create an account
            </Link>
          </p>
        </div>

        <div className="mt-4 rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] text-slate-500 space-y-0.5">
          <p className="font-medium text-slate-700">Demo accounts (password: Demo1234!)</p>
          <p>Customer: <span className="font-mono">customer1@demo.com</span></p>
          <p>Support: <span className="font-mono">agent@demo.com</span> · Admin: <span className="font-mono">admin@demo.com</span></p>
        </div>
      </div>
    </div>
  );
}
