import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { ATSScoreCard } from '../../components/cards/ATSScoreCard';
import { KeywordChips } from '../../components/data-display/KeywordChips';
import { ProgressBar } from '../../components/charts/ProgressBar';
import { SkeletonLoader } from '../../components/feedback/SkeletonLoader';
import { ErrorState } from '../../components/feedback/ErrorState';
import { JobStatusGate } from '../../components/feedback/JobStatusGate';
import { atsApi, pollWhileProcessing } from '../../api';

export function ATSReportPage() {
  const { id = '' } = useParams();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['ats', id],
    queryFn: () => atsApi.get(id),
    refetchInterval: pollWhileProcessing,
  });

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">ATS compatibility report</h1>

      {isLoading && (
        <div className="mt-6">
          <SkeletonLoader count={2} />
        </div>
      )}
      {isError && (
        <div className="mt-6">
          <ErrorState message="We couldn't find that ATS report." onRetry={() => refetch()} />
        </div>
      )}

      {data && (
        <JobStatusGate status={data.status} what="ATS report">
          {() => (
        <div className="mt-6 flex flex-col gap-6">
          <ATSScoreCard score={data.atsScore} summary={data.reasoning} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-sm font-semibold">Strong keywords</h2>
              <div className="mt-3">
                <KeywordChips keywords={data.strongKeywords} tone="signal" />
              </div>
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold">Missing keywords</h2>
              <div className="mt-3">
                <KeywordChips keywords={data.missingKeywords} tone="alert" />
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-sm font-semibold">Sections detected</h2>
              <div className="mt-3">
                <KeywordChips keywords={data.sectionsDetected} tone="signal" />
              </div>
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold">Sections missing</h2>
              <div className="mt-3">
                <KeywordChips keywords={data.sectionsMissing} tone="alert" />
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="font-display text-sm font-semibold">Keyword density</h2>
            <div className="mt-4 flex flex-col gap-3">
              {Object.entries(data.keywordDensity).map(([kw, count]) => (
                <ProgressBar key={kw} label={kw} value={count} max={Math.max(10, ...Object.values(data.keywordDensity))} />
              ))}
            </div>
          </Card>

          <Card>
            <h2 className="font-display text-sm font-semibold">Suggestions to improve ATS compatibility</h2>
            <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
              {data.suggestions.map((s) => (
                <li key={s}>• {s}</li>
              ))}
            </ul>
          </Card>
        </div>
          )}
        </JobStatusGate>
      )}
    </PageShell>
  );
}
