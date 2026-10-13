import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useAuthStore } from '../../store/authStore';
import { queryClient } from '../../lib/queryClient';
import { usersApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
}

export function SettingsPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordForm>();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const clear = useAuthStore((s) => s.clear);
  const navigate = useNavigate();

  const changePassword = useMutation({
    mutationFn: usersApi.changePassword,
    onSuccess: () => reset(),
  });

  const deleteAccount = useMutation({
    mutationFn: usersApi.remove,
    onSuccess: () => {
      setDeleteOpen(false);
      clear();
      queryClient.clear();
      navigate('/');
    },
  });

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Settings</h1>

      <Card className="mt-6 max-w-lg">
        <h2 className="font-display text-sm font-semibold">Change password</h2>
        <form onSubmit={handleSubmit((d) => changePassword.mutate(d))} className="mt-4 flex flex-col gap-4">
          <Input
            label="Current password"
            type="password"
            id="currentPassword"
            error={errors.currentPassword?.message}
            {...register('currentPassword', { required: 'Enter your current password' })}
          />
          <Input
            label="New password"
            type="password"
            id="newPassword"
            error={errors.newPassword?.message}
            helperText="8–72 characters. Other devices will be signed out."
            {...register('newPassword', {
              required: 'Enter a new password',
              minLength: { value: 8, message: 'Min 8 characters' },
              maxLength: { value: 72, message: 'Max 72 characters' },
            })}
          />
          {changePassword.isError && <p role="alert" className="text-sm text-alert">{getErrorMessage(changePassword.error)}</p>}
          {changePassword.isSuccess && <p className="text-sm text-signal">Password updated.</p>}
          <Button type="submit" loading={changePassword.isPending} className="w-fit">
            Update password
          </Button>
        </form>
      </Card>

      <Card className="mt-6 max-w-lg border-alert/30">
        <h2 className="font-display text-sm font-semibold text-alert">Danger zone</h2>
        <p className="mt-1 text-sm text-muted">Deleting your account removes all resumes, analyses, and history.</p>
        <Button variant="destructive" className="mt-4" onClick={() => setDeleteOpen(true)}>
          Delete account
        </Button>
      </Card>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" loading={deleteAccount.isPending} onClick={() => deleteAccount.mutate()}>
              Delete permanently
            </Button>
          </>
        }
      >
        This action cannot be undone. All your resumes, job descriptions, and analysis history will be permanently deleted.
        {deleteAccount.isError && <span className="mt-2 block text-alert">{getErrorMessage(deleteAccount.error)}</span>}
      </Modal>
    </PageShell>
  );
}
