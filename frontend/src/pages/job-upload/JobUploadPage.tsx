import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { UploadCard } from '../../components/upload/UploadCard';
import { DragAndDropUpload } from '../../components/upload/DragAndDropUpload';
import { ResumeSelect } from '../../components/data-display/ResumeSelect';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Button } from '../../components/ui/Button';
import { comparisonApi, jobApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';

type Mode = 'pdf' | 'text';

/** Save the job description, then compare it against the chosen resume. */
export function JobUploadPage() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>('text');
  const [resumeId, setResumeId] = useState(params.get('resume') ?? '');
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const submit = useMutation({
    mutationFn: async () => {
      const job = await jobApi.upload({
        file: mode === 'pdf' ? file : null,
        text: mode === 'text' ? text : undefined,
        companyName: companyName.trim(),
        roleTitle: roleTitle.trim(),
      });
      return comparisonApi.create({ resumeId, jobDescriptionId: job.id });
    },
    onSuccess: (comparison) => {
      void queryClient.invalidateQueries({ queryKey: ['jobs'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/comparison/${comparison.id}`);
    },
  });

  const ready = !!resumeId && (mode === 'text' ? text.trim().length >= 50 : !!file);

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Add a job description</h1>
      <p className="mt-1 text-sm text-muted">Paste the JD text, or upload it as a PDF.</p>

      <div className="mt-6">
        <UploadCard title="Job Description" description="Used to score how well your resume matches this specific role.">
          <div className="mb-4">
            <ResumeSelect value={resumeId} onChange={setResumeId} label="Compare against resume" />
          </div>

          <div className="mb-4 flex gap-2">
            <button
              onClick={() => setMode('text')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${mode === 'text' ? 'bg-ink text-white' : 'bg-canvas text-muted'}`}
            >
              Paste text
            </button>
            <button
              onClick={() => setMode('pdf')}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${mode === 'pdf' ? 'bg-ink text-white' : 'bg-canvas text-muted'}`}
            >
              Upload PDF
            </button>
          </div>

          <div className="flex flex-col gap-4">
            <Input label="Company name" id="company" placeholder="Nimbus Systems" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            <Input label="Role title" id="role" placeholder="Backend Engineer Intern" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} />

            {mode === 'text' ? (
              <Textarea
                label="Job description text"
                id="jd-text"
                rows={8}
                maxLength={30000}
                placeholder="Paste the full job description here (at least a few sentences)…"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            ) : (
              <DragAndDropUpload selectedFile={file} onFileSelected={setFile} onClear={() => setFile(null)} />
            )}
          </div>

          {submit.isError && (
            <p role="alert" className="mt-4 text-sm text-alert">
              {getErrorMessage(submit.error)}
            </p>
          )}

          <Button className="mt-5 w-full" loading={submit.isPending} disabled={!ready} onClick={() => submit.mutate()}>
            Compare against my resume
          </Button>
        </UploadCard>
      </div>
    </PageShell>
  );
}
