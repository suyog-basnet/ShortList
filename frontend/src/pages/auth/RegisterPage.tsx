import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { ScanLine } from 'lucide-react';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api';
import { queryClient } from '../../lib/queryClient';
import { getErrorMessage } from '../../lib/errors';

interface RegisterForm {
  fullName: string;
  email: string;
  password: string;
}

export function RegisterPage() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>();
  const setSession = useAuthStore((s) => s.setSession);
  const navigate = useNavigate();

  const signUp = useMutation({
    mutationFn: authApi.register,
    onSuccess: (session) => {
      queryClient.clear();
      setSession(session);
      navigate('/dashboard', { replace: true });
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-panel p-8 shadow-card">
        <div className="mb-6 flex items-center gap-2 font-display text-lg font-semibold">
          <ScanLine className="h-5 w-5 text-accent" /> Shortlist
        </div>
        <h1 className="font-display text-xl font-semibold">Create your account</h1>
        <p className="mt-1 text-sm text-muted">Start scoring your resume in under a minute.</p>

        <form onSubmit={handleSubmit((data) => signUp.mutate(data))} className="mt-6 flex flex-col gap-4">
          <Input
            label="Full name"
            id="fullName"
            placeholder="Suyog Basnet"
            error={errors.fullName?.message}
            {...register('fullName', { required: 'Full name is required' })}
          />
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
            placeholder="At least 8 characters"
            error={errors.password?.message}
            {...register('password', { required: 'Password is required', minLength: { value: 8, message: 'Min 8 characters' }, maxLength: { value: 72, message: 'Max 72 characters' } })}
          />
          {signUp.isError && (
            <p role="alert" className="text-sm text-alert">
              {getErrorMessage(signUp.error)}
            </p>
          )}
          <Button type="submit" loading={signUp.isPending} className="mt-2 w-full">
            Create account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-accent">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
