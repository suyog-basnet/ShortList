import { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorState } from './ErrorState';
import type { JobStatus } from '../../types';

/**
 * Renders the report only for completed background jobs; shows a progress message while the
 * AI is still working and an error panel if the job failed.
 *
 * `children` is a render function ON PURPOSE: while a job is processing/failed, its result
 * columns are null. Plain JSX children would be evaluated (and crash on `null.map`) before this
 * component got the chance to hide them.
 */
export function JobStatusGate({
  status,
  what,
  onRetry,
  retryLabel,
  children,
}: {
  status: JobStatus;
  what: string;
  onRetry?: () => void;
  retryLabel?: string;
  children: () => ReactNode;
}) {
  if (status === 'processing') {
    return (
      <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-border bg-panel p-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
        <p className="text-sm font-medium">Working on your {what}…</p>
        <p className="text-xs text-muted">This usually takes 10–30 seconds. This page updates automatically.</p>
      </div>
    );
  }
  if (status === 'failed') {
    return (
      <div className="mt-6">
        <ErrorState
          message={`We couldn't finish your ${what}. This is usually temporary.`}
          onRetry={onRetry}
        />
        {onRetry && retryLabel && <p className="mt-2 text-center text-xs text-muted">{retryLabel}</p>}
      </div>
    );
  }
  return <>{children()}</>;
}
