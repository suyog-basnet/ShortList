import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { KeywordChips } from '../../components/data-display/KeywordChips';
import { ResumeSelect } from '../../components/data-display/ResumeSelect';
import { careerApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';

export function CareerAdvicePage() {
  const [params] = useSearchParams();
  const [resumeId, setResumeId] = useState(params.get('resume') ?? '');
  const generate = useMutation({ mutationFn: () => careerApi.create(resumeId) });
  const advice = generate.data;

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Career advice</h1>
      <p className="mt-1 text-sm text-muted">Skills, courses and next steps based on your resume.</p>

      <Card className="mt-6 max-w-2xl">
        <div className="flex flex-col gap-4">
          <ResumeSelect value={resumeId} onChange={setResumeId} />
          {generate.isError && <p role="alert" className="text-sm text-alert">{getErrorMessage(generate.error)}</p>}
          <Button loading={generate.isPending} disabled={!resumeId} onClick={() => generate.mutate()} className="w-fit">
            Get advice
          </Button>
        </div>
      </Card>

      {advice && (
        <div className="mt-6 flex max-w-2xl flex-col gap-4">
          <Card>
            <h2 className="font-display text-sm font-semibold">Suggested career path</h2>
            <p className="mt-2 text-sm text-muted">{advice.suggestedCareerPath}</p>
          </Card>
          <Card>
            <h2 className="font-display text-sm font-semibold">Skills to add</h2>
            <div className="mt-3"><KeywordChips keywords={advice.missingSkills} tone="alert" /></div>
          </Card>
          <Card>
            <h2 className="font-display text-sm font-semibold">Technologies to learn</h2>
            <div className="mt-3"><KeywordChips keywords={advice.technologiesToLearn} tone="signal" /></div>
          </Card>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card>
              <h2 className="font-display text-sm font-semibold">Courses</h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
                {advice.recommendedCourses.map((c) => <li key={c}>• {c}</li>)}
              </ul>
            </Card>
            <Card>
              <h2 className="font-display text-sm font-semibold">Certifications</h2>
              <ul className="mt-3 flex flex-col gap-2 text-sm text-muted">
                {advice.recommendedCertifications.map((c) => <li key={c}>• {c}</li>)}
              </ul>
            </Card>
          </div>
        </div>
      )}
    </PageShell>
  );
}
