import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { ScanLine } from 'lucide-react';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api';
import { queryClient } from '../../lib/queryClient';
import { getErrorMessage } from '../../lib/errors';

interface LoginForm {
  email: string;
  password: string;
}

export function LoginPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>();
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { redirectTo?: string } | null)?.redirectTo ?? '/dashboard';

  const login = useMutation({
    mutationFn: authApi.login,
    onSuccess: (session) => {
      queryClient.clear(); // never show a previous user's cached data
      setSession(session);
      navigate(redirectTo, { replace: true });
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-panel p-8 shadow-card">
        <div className="mb-6 flex items-center gap-2 font-display text-lg font-semibold">
          <ScanLine className="h-5 w-5 text-accent" /> Shortlist
        </div>
        <h1 className="font-display text-xl font-semibold">Welcome back</h1>
        <p className="mt-1 text-sm text-muted">Log in to continue to your dashboard.</p>

        <form onSubmit={handleSubmit((data) => login.mutate(data))} className="mt-6 flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            id="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email', { required: 'Email is required' })}
          />
          <Input
            label="Password"
            type="password"
            id="password"
            placeholder="••••••••"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required' })}
          />
          {login.isError && (
            <p role="alert" className="text-sm text-alert">
              {getErrorMessage(login.error)}
            </p>
          )}
          <Button type="submit" loading={login.isPending} className="mt-2 w-full">
            Log in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-accent">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
