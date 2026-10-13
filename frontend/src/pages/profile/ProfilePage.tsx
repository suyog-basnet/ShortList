import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useAuthStore } from '../../store/authStore';
import { usersApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';

interface ProfileForm {
  fullName: string;
  email: string;
}

export function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileForm>({ defaultValues: { fullName: user?.fullName ?? '', email: user?.email ?? '' } });

  const save = useMutation({
    mutationFn: usersApi.update,
    onSuccess: (updated) => setUser({ id: updated.id, email: updated.email, fullName: updated.fullName }),
  });

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Profile</h1>

      <Card className="mt-6 max-w-lg">
        <form onSubmit={handleSubmit((d) => save.mutate(d))} className="flex flex-col gap-4">
          <Input label="Full name" id="fullName" error={errors.fullName?.message} {...register('fullName', { required: 'Name is required' })} />
          <Input label="Email" id="email" type="email" error={errors.email?.message} {...register('email', { required: 'Email is required' })} />
          {save.isError && <p role="alert" className="text-sm text-alert">{getErrorMessage(save.error)}</p>}
          {save.isSuccess && <p className="text-sm text-signal">Saved.</p>}
          <Button type="submit" loading={save.isPending} className="mt-2 w-fit">
            Save changes
          </Button>
        </form>
      </Card>
    </PageShell>
  );
}
