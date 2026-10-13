import { AlertTriangle } from 'lucide-react';
import { Button } from '../ui/Button';

export function ErrorState({
  message = "Something didn't load. Try again.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-panel p-10 text-center">
      <AlertTriangle className="h-8 w-8 text-alert" />
      <p className="text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
