import { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  icon,
  message,
  action,
}: {
  icon?: ReactNode;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-panel p-10 text-center">
      {icon ?? <Inbox className="h-8 w-8 text-muted" />}
      <p className="text-sm text-muted">{message}</p>
      {action}
    </div>
  );
}
