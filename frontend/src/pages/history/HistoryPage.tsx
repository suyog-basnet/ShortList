import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { HistoryCard } from '../../components/cards/HistoryCard';
import { Button } from '../../components/ui/Button';
import { SkeletonLoader } from '../../components/feedback/SkeletonLoader';
import { ErrorState } from '../../components/feedback/ErrorState';
import { EmptyState } from '../../components/feedback/EmptyState';
import { historyApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';

const PAGE_SIZE = 10;

export function HistoryPage() {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['history', page],
    queryFn: () => historyApi.list(page, PAGE_SIZE),
    placeholderData: (prev) => prev,
  });

  const remove = useMutation({
    mutationFn: historyApi.remove,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['history'] }),
  });

  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Resume history</h1>
      <p className="mt-1 text-sm text-muted">Every analysis, ATS score, and comparison you&apos;ve run.</p>

      <div className="mt-6 flex flex-col gap-3">
        {isLoading && <SkeletonLoader shape="row" count={4} />}
        {isError && <ErrorState onRetry={() => refetch()} />}
        {remove.isError && <p role="alert" className="text-sm text-alert">{getErrorMessage(remove.error)}</p>}
        {data?.items.length === 0 && <EmptyState message="No history yet — run your first analysis to see it here." />}
        {data?.items.map((entry) => (
          <HistoryCard key={entry.id} entry={entry} onDelete={() => remove.mutate(entry.id)} />
        ))}
      </div>

      {data && data.total > PAGE_SIZE && (
        <div className="mt-6 flex items-center justify-between">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-xs text-muted">
            Page {page} of {totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}
    </PageShell>
  );
}
