import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Headphones } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorBanner from '../components/common/ErrorBanner';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading, error } = useAuthStore();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldError, setFieldError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFieldError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) {
      setFieldError('All fields are required.');
      return;
    }
    if (form.password.length < 8) {
      setFieldError('Password must be at least 8 characters with uppercase, lowercase, and a number.');
      return;
    }
    const result = await register(form.name, form.email, form.password);
    if (result.success) {
      navigate('/chat');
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
            <p className="text-xs text-slate-500 mt-0.5">Create a customer support account</p>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Full name</label>
              <input
                name="name"
                type="text"
                autoComplete="name"
                value={form.name}
                onChange={handleChange}
                className="input-field"
                placeholder="Aarav Sharma"
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email address</label>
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
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                className="input-field"
                placeholder="Min. 8 chars (upper, lower, number)"
                disabled={isLoading}
              />
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading && <LoadingSpinner size="sm" className="text-white" />}
              {isLoading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-brand-700 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
