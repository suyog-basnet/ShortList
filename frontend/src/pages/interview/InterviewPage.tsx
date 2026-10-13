import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { ResumeSelect } from '../../components/data-display/ResumeSelect';
import { JobSelect } from '../../components/data-display/JobSelect';
import { ErrorState } from '../../components/feedback/ErrorState';
import { interviewApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';
import type { InterviewCategory, InterviewDifficulty } from '../../types';

const difficultyTone = { easy: 'signal', medium: 'warn', hard: 'alert' } as const;

export function InterviewPage() {
  const [params] = useSearchParams();
  const [resumeId, setResumeId] = useState(params.get('resume') ?? '');
  const [jobId, setJobId] = useState('');
  const [category, setCategory] = useState<'' | InterviewCategory>('');
  const [difficulty, setDifficulty] = useState<'' | InterviewDifficulty>('');
  const queryClient = useQueryClient();

  const questions = useQuery({
    queryKey: ['interview', resumeId],
    queryFn: () => interviewApi.listForResume(resumeId),
    enabled: !!resumeId,
  });

  const generate = useMutation({
    mutationFn: () =>
      interviewApi.create({
        resumeId,
        jobDescriptionId: jobId || undefined,
        category: category || undefined,
        difficulty: difficulty || undefined,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['interview', resumeId] }),
  });

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Interview prep</h1>
      <p className="mt-1 text-sm text-muted">Practice questions based on your actual resume (and a target job, if you pick one).</p>

      <Card className="mt-6 max-w-2xl">
        <div className="flex flex-col gap-4">
          <ResumeSelect value={resumeId} onChange={setResumeId} />
          <JobSelect value={jobId} onChange={setJobId} />
          <div className="grid grid-cols-2 gap-4">
            <Select label="Category" id="category" value={category} onChange={(e) => setCategory(e.target.value as '' | InterviewCategory)}>
              <option value="">Mixed</option>
              <option value="behavioral">Behavioral</option>
              <option value="technical">Technical</option>
              <option value="hr">HR</option>
            </Select>
            <Select label="Difficulty" id="difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as '' | InterviewDifficulty)}>
              <option value="">Mixed</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </Select>
          </div>
          {generate.isError && <p role="alert" className="text-sm text-alert">{getErrorMessage(generate.error)}</p>}
          <Button loading={generate.isPending} disabled={!resumeId} onClick={() => generate.mutate()} className="w-fit">
            Generate questions
          </Button>
        </div>
      </Card>

      <div className="mt-6 flex max-w-2xl flex-col gap-3">
        {questions.isError && <ErrorState onRetry={() => questions.refetch()} />}
        {questions.data?.map((q) => (
          <Card key={q.id}>
            <div className="flex items-center gap-2">
              <Badge tone="accent">{q.category}</Badge>
              <Badge tone={difficultyTone[q.difficulty]}>{q.difficulty}</Badge>
            </div>
            <p className="mt-2 text-sm font-medium">{q.question}</p>
            {q.suggestedAnswerNotes && (
              <details className="mt-2">
                <summary className="cursor-pointer text-xs font-medium text-accent">How to answer</summary>
                <p className="mt-1 text-sm text-muted">{q.suggestedAnswerNotes}</p>
              </details>
            )}
          </Card>
        ))}
        {questions.data?.length === 0 && !questions.isLoading && resumeId && (
          <p className="text-sm text-muted">No questions yet. Generate your first set above.</p>
        )}
      </div>
    </PageShell>
  );
}
