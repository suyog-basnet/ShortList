import { useParams, useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { KeywordChips } from '../../components/data-display/KeywordChips';
import { SkeletonLoader } from '../../components/feedback/SkeletonLoader';
import { ErrorState } from '../../components/feedback/ErrorState';
import { JobStatusGate } from '../../components/feedback/JobStatusGate';
import { analysisApi, atsApi, pollWhileProcessing } from '../../api';
import { getErrorMessage } from '../../lib/errors';
import type { Rewrite, WeakBulletPoint } from '../../types';

/** Pair each weak bullet with its rewrite (by position when counts line up, else by text). */
function pairRewrites(bullets: WeakBulletPoint[], rewrites: Rewrite[]): Map<string, string> {
  const out = new Map<string, string>();
  bullets.forEach((b, i) => {
    const r = rewrites.length === bullets.length ? rewrites[i] : rewrites.find((x) => x.original.trim() === b.original.trim());
    if (r) out.set(b.original, r.rewritten);
  });
  return out;
}

export function ResumeAnalysisPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['analysis', id],
    queryFn: () => analysisApi.get(id),
    refetchInterval: pollWhileProcessing,
  });

  // The ATS review is started alongside the analysis; link to it once it exists.
  const atsQuery = useQuery({
    queryKey: ['ats', 'latest', data?.resumeId],
    queryFn: () => atsApi.latestForResume(data!.resumeId),
    enabled: !!data?.resumeId,
    retry: false,
    refetchInterval: (q) => (q.state.data?.status === 'processing' ? 2000 : false),
  });

  const reanalyze = useMutation({
    mutationFn: () => analysisApi.create(data!.resumeId),
    onSuccess: (a) => {
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/analysis/${a.id}`);
    },
  });

  const rewrite = useMutation({
    mutationFn: () => analysisApi.rewrite(id, data!.weakBulletPoints.map((b) => b.original)),
  });
  const rewrites = data && rewrite.data ? pairRewrites(data.weakBulletPoints, rewrite.data.rewrites) : new Map<string, string>();

  return (
    <PageShell>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">Resume analysis</h1>
        {data && (
          <div className="flex flex-wrap items-center gap-2">
            {atsQuery.data && (
              <Link to={`/ats/${atsQuery.data.id}`} className="text-sm font-medium text-accent">
                View ATS report →
              </Link>
            )}
            <Link to={`/job/upload?resume=${data.resumeId}`} className="text-sm font-medium text-accent">
              Match to a job →
            </Link>
            <Button variant="secondary" size="sm" loading={reanalyze.isPending} onClick={() => reanalyze.mutate()}>
              Re-analyze
            </Button>
          </div>
        )}
      </div>
      {reanalyze.isError && <p role="alert" className="mt-2 text-sm text-alert">{getErrorMessage(reanalyze.error)}</p>}

      {isLoading && (
        <div className="mt-6">
          <SkeletonLoader count={3} />
        </div>
      )}
      {isError && (
        <div className="mt-6">
          <ErrorState message="We couldn't find that analysis." onRetry={() => refetch()} />
        </div>
      )}

      {data && (
        <JobStatusGate status={data.status} what="resume analysis" onRetry={() => reanalyze.mutate()} retryLabel="Or press Re-analyze above.">
          {() => (
          <div className="mt-6 flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Grammar', value: data.grammarScore },
                { label: 'Readability', value: data.readabilityScore },
                { label: 'Professionalism', value: data.professionalismScore },
                { label: 'Overall', value: data.overallScore },
              ].map((s) => (
                <Card key={s.label}>
                  <p className="text-xs uppercase tracking-wide text-muted">{s.label}</p>
                  <p className="mt-2 font-mono text-3xl font-semibold tabular-nums">{s.value}</p>
                </Card>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <h2 className="flex items-center gap-2 font-display text-sm font-semibold">
                  <CheckCircle2 className="h-4 w-4 text-signal" /> Strengths
                </h2>
                <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
                  {data.strengths.map((s) => <li key={s}>• {s}</li>)}
                </ul>
              </Card>
              <Card>
                <h2 className="flex items-center gap-2 font-display text-sm font-semibold">
                  <AlertCircle className="h-4 w-4 text-warn" /> Weaknesses
                </h2>
                <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
                  {data.weaknesses.map((s) => <li key={s}>• {s}</li>)}
                </ul>
              </Card>
            </div>

            <Card>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold">Weak bullet points</h2>
                {data.weakBulletPoints.length > 0 && !rewrite.data && (
                  <Button size="sm" variant="secondary" loading={rewrite.isPending} onClick={() => rewrite.mutate()}>
                    <Sparkles className="h-4 w-4" /> Suggest rewrites
                  </Button>
                )}
              </div>
              {rewrite.isError && <p role="alert" className="mt-2 text-sm text-alert">{getErrorMessage(rewrite.error)}</p>}
              {data.weakBulletPoints.length === 0 && <p className="mt-3 text-sm text-muted">No weak bullets found. Nice.</p>}
              <div className="mt-3 flex flex-col gap-3">
                {data.weakBulletPoints.map((b) => (
                  <div key={b.original} className="rounded-lg bg-canvas p-3">
                    <p className="text-sm">&quot;{b.original}&quot;</p>
                    <p className="mt-1 text-xs text-alert">{b.issue}</p>
                    {rewrites.get(b.original) && (
                      <p className="mt-2 rounded-md bg-signal-soft p-2 text-sm text-signal">
                        Try: {rewrites.get(b.original)}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card>
                <h2 className="font-display text-sm font-semibold">Repeated words</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {data.repeatedWords.length === 0 && <p className="text-xs text-muted">None found.</p>}
                  {data.repeatedWords.map((w) => (
                    <Badge key={w.word} tone="warn">{w.word} × {w.count}</Badge>
                  ))}
                </div>
              </Card>
              <Card>
                <h2 className="font-display text-sm font-semibold">Formatting suggestions</h2>
                <div className="mt-3">
                  <KeywordChips keywords={data.formattingSuggestions} tone="alert" />
                </div>
              </Card>
            </div>
          </div>
          )}
        </JobStatusGate>
      )}
    </PageShell>
  );
}
