import { useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, ScanLine, Target, TrendingUp } from 'lucide-react';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Timeline } from '../../components/charts/Timeline';
import { RadarChartComp } from '../../components/charts/RadarChartComp';
import { HistoryCard } from '../../components/cards/HistoryCard';
import { ResumeCard } from '../../components/cards/ResumeCard';
import { SkeletonLoader } from '../../components/feedback/SkeletonLoader';
import { ErrorState } from '../../components/feedback/ErrorState';
import { EmptyState } from '../../components/feedback/EmptyState';
import { useAuthStore } from '../../store/authStore';
import { analysisApi, atsApi, dashboardApi, historyApi, resumeApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';

const signed = (n: number) => `${n >= 0 ? '+' : ''}${n}`;
const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const summaryQuery = useQuery({ queryKey: ['dashboard', 'summary'], queryFn: dashboardApi.summary });
  const trendsQuery = useQuery({ queryKey: ['dashboard', 'trends'], queryFn: () => dashboardApi.trends('90d') });
  const historyQuery = useQuery({ queryKey: ['history', 'recent'], queryFn: () => historyApi.list(1, 3) });
  const resumesQuery = useQuery({ queryKey: ['resumes'], queryFn: resumeApi.list });

  const analyze = useMutation({
    mutationFn: async (resumeId: string) => {
      const [analysis] = await Promise.all([analysisApi.create(resumeId), atsApi.create(resumeId)]);
      return analysis;
    },
    onSuccess: (analysis) => navigate(`/analysis/${analysis.id}`),
  });

  const removeResume = useMutation({
    mutationFn: resumeApi.remove,
    onSuccess: () => void queryClient.invalidateQueries(),
  });

  const latest = summaryQuery.data?.latest;
  const radarData = latest
    ? [
        { category: 'Grammar', value: latest.grammarScore ?? 0 },
        { category: 'Readability', value: latest.readabilityScore ?? 0 },
        { category: 'Professionalism', value: latest.professionalismScore ?? 0 },
        { category: 'ATS', value: latest.atsScore ?? 0 },
      ]
    : null;

  const trendData = useMemo(
    () => trendsQuery.data?.map((p) => ({ ...p, date: dayLabel(p.date) })),
    [trendsQuery.data],
  );

  const s = summaryQuery.data;

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Welcome back, {user?.fullName ?? 'there'}</h1>
      <p className="mt-1 text-sm text-muted">Here&apos;s how your resumes are performing.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryQuery.isLoading && <SkeletonLoader count={4} />}
        {summaryQuery.isError && (
          <div className="col-span-full">
            <ErrorState onRetry={() => summaryQuery.refetch()} />
          </div>
        )}
        {s && (
          <>
            <Card>
              <FileText className="h-5 w-5 text-accent" />
              <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">{s.totalResumes}</p>
              <p className="text-xs text-muted">Resumes uploaded</p>
            </Card>
            <Card>
              <ScanLine className="h-5 w-5 text-signal" />
              <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">{s.averageAtsScore || '—'}</p>
              <p className="text-xs text-muted">Avg. ATS score{s.atsScoreDelta !== 0 && ` (${signed(s.atsScoreDelta)})`}</p>
            </Card>
            <Card>
              <Target className="h-5 w-5 text-warn" />
              <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">{s.averageMatchScore || '—'}</p>
              <p className="text-xs text-muted">Avg. match score{s.matchScoreDelta !== 0 && ` (${signed(s.matchScoreDelta)})`}</p>
            </Card>
            <Card>
              <TrendingUp className="h-5 w-5 text-accent" />
              <p className="mt-3 font-mono text-2xl font-semibold tabular-nums">{s.totalAnalyses}</p>
              <p className="text-xs text-muted">Analyses run</p>
            </Card>
          </>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="font-display text-sm font-semibold">Score trend (last 90 days)</h2>
          {trendsQuery.isLoading && <SkeletonLoader shape="chart" />}
          {trendsQuery.isError && <ErrorState onRetry={() => trendsQuery.refetch()} />}
          {trendData && trendData.length > 0 && <Timeline data={trendData} />}
          {trendData?.length === 0 && <p className="mt-6 text-sm text-muted">Scores will appear here after your first ATS or job-match run.</p>}
        </Card>
        <Card>
          <h2 className="font-display text-sm font-semibold">Latest snapshot</h2>
          {radarData ? <RadarChartComp data={radarData} /> : <p className="mt-6 text-sm text-muted">Analyze a resume to see your scores.</p>}
        </Card>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold">Your resumes</h2>
          <Link to="/resume/upload" className="text-sm font-medium text-accent">
            Upload new
          </Link>
        </div>
        {resumesQuery.isLoading && <SkeletonLoader shape="row" count={2} />}
        {resumesQuery.isError && <ErrorState onRetry={() => resumesQuery.refetch()} />}
        {resumesQuery.data?.length === 0 && (
          <EmptyState
            message="No resumes yet — upload one to get your first analysis."
            action={<Button size="sm" onClick={() => navigate('/resume/upload')}>Upload resume</Button>}
          />
        )}
        {(analyze.isError || removeResume.isError) && (
          <p role="alert" className="mb-2 text-sm text-alert">{getErrorMessage(analyze.error ?? removeResume.error)}</p>
        )}
        <div className="flex flex-col gap-3">
          {resumesQuery.data?.map((r) => (
            <ResumeCard
              key={r.id}
              resume={r}
              onAnalyze={() => analyze.mutate(r.id)}
              onDelete={() => {
                if (window.confirm(`Delete "${r.originalFilename}" and all its analyses?`)) removeResume.mutate(r.id);
              }}
            />
          ))}
        </div>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 font-display text-sm font-semibold">Recent analyses</h2>
        {historyQuery.isLoading && <SkeletonLoader shape="row" count={3} />}
        {historyQuery.isError && <ErrorState onRetry={() => historyQuery.refetch()} />}
        {historyQuery.data?.items.length === 0 && <p className="text-sm text-muted">Nothing here yet.</p>}
        <div className="flex flex-col gap-3">
          {historyQuery.data?.items.map((entry) => <HistoryCard key={entry.id} entry={entry} />)}
        </div>
      </div>
    </PageShell>
  );
}
