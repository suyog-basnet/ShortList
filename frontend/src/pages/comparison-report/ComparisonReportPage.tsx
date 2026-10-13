import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { MatchScoreCard } from '../../components/cards/MatchScoreCard';
import { KeywordChips } from '../../components/data-display/KeywordChips';
import { ComparisonTable } from '../../components/data-display/ComparisonTable';
import { RadarChartComp } from '../../components/charts/RadarChartComp';
import { PieChartComp } from '../../components/charts/PieChartComp';
import { SkeletonLoader } from '../../components/feedback/SkeletonLoader';
import { ErrorState } from '../../components/feedback/ErrorState';
import { JobStatusGate } from '../../components/feedback/JobStatusGate';
import { comparisonApi, jobApi, pollWhileProcessing } from '../../api';

export function ComparisonReportPage() {
  const { id = '' } = useParams();
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['comparison', id],
    queryFn: () => comparisonApi.get(id),
    refetchInterval: pollWhileProcessing,
  });
  const jobQuery = useQuery({
    queryKey: ['job', data?.jobDescriptionId],
    queryFn: () => jobApi.get(data!.jobDescriptionId),
    enabled: !!data?.jobDescriptionId,
  });
  const job = jobQuery.data;
  const jobTitle = [job?.roleTitle, job?.companyName].filter(Boolean).join(' · ') || 'Target role';
  const detail = (key: string, side: 'resume' | 'jd') => data?.categoryDetails?.[key]?.[side] || '—';

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Resume vs. job description</h1>

      {isLoading && (
        <div className="mt-6">
          <SkeletonLoader count={2} />
        </div>
      )}
      {isError && (
        <div className="mt-6">
          <ErrorState message="We couldn't find that comparison." onRetry={() => refetch()} />
        </div>
      )}

      {data && (
        <JobStatusGate status={data.status} what="job match">
          {() => (
        <div className="mt-6 flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <MatchScoreCard score={data.overallMatchScore} roleTitle={jobTitle} />
            <Card>
              <h2 className="font-display text-sm font-semibold">Skill coverage</h2>
              <PieChartComp matching={data.matchingSkills.length} missing={data.missingSkills.length} />
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold">Category breakdown</h2>
              <RadarChartComp
                data={[
                  { category: 'Education', value: data.educationMatch },
                  { category: 'Experience', value: data.experienceMatch },
                  { category: 'Soft Skills', value: data.softSkillsMatch },
                  { category: 'Technical', value: data.technicalSkillsMatch },
                ]}
              />
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="font-display text-sm font-semibold">Matching skills</h2>
              <div className="mt-3">
                <KeywordChips keywords={data.matchingSkills} tone="signal" />
              </div>
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold">Missing skills</h2>
              <div className="mt-3">
                <KeywordChips keywords={data.missingSkills} tone="alert" />
              </div>
            </Card>
          </div>

          <Card>
            <h2 className="font-display text-sm font-semibold">Detailed comparison</h2>
            <div className="mt-4">
              <ComparisonTable
                rows={[
                  { label: 'Education', resumeValue: detail('education', 'resume'), jdValue: detail('education', 'jd'), match: data.educationMatch >= 70 },
                  { label: 'Experience', resumeValue: detail('experience', 'resume'), jdValue: detail('experience', 'jd'), match: data.experienceMatch >= 60 },
                  { label: 'Technical skills', resumeValue: data.matchingSkills.join(', ') || '—', jdValue: [...data.matchingSkills, ...data.missingSkills].join(', ') || '—', match: data.technicalSkillsMatch >= 60 },
                  { label: 'Soft skills', resumeValue: detail('softSkills', 'resume'), jdValue: detail('softSkills', 'jd'), match: data.softSkillsMatch >= 60 },
                ]}
              />
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card>
              <h2 className="font-display text-sm font-semibold">Recommended certifications</h2>
              <KeywordChips keywords={data.recommendedCertifications} tone="signal" />
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold">Recommended projects</h2>
              <KeywordChips keywords={data.recommendedProjects} tone="signal" />
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold">Relevant technologies</h2>
              <KeywordChips keywords={data.relevantTechnologies} tone="signal" />
            </Card>
          </div>
        </div>
          )}
        </JobStatusGate>
      )}
    </PageShell>
  );
}
