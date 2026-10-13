import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Copy, Check } from 'lucide-react';
import { PageShell } from '../../components/layout/PageShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ResumeSelect } from '../../components/data-display/ResumeSelect';
import { JobSelect } from '../../components/data-display/JobSelect';
import { coverLetterApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';
import type { CoverLetterTone } from '../../types';

export function CoverLetterPage() {
  const [params] = useSearchParams();
  const [resumeId, setResumeId] = useState(params.get('resume') ?? '');
  const [jobId, setJobId] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [tone, setTone] = useState<CoverLetterTone>('formal');
  const [copied, setCopied] = useState(false);

  const generate = useMutation({
    mutationFn: () =>
      coverLetterApi.create({
        resumeId,
        jobDescriptionId: jobId || undefined,
        companyName: companyName.trim(),
        roleTitle: roleTitle.trim(),
        tone,
      }),
    onSuccess: () => setCopied(false),
  });

  const copy = async () => {
    if (!generate.data) return;
    await navigator.clipboard.writeText(generate.data.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Cover letter</h1>
      <p className="mt-1 text-sm text-muted">Drafted from your resume — review and edit before sending.</p>

      <Card className="mt-6 max-w-2xl">
        <div className="flex flex-col gap-4">
          <ResumeSelect value={resumeId} onChange={setResumeId} />
          <JobSelect value={jobId} onChange={setJobId} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Company" id="company" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Nimbus Systems" maxLength={200} />
            <Input label="Role" id="role" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="Backend Engineer Intern" maxLength={200} />
          </div>
          <Select label="Tone" id="tone" value={tone} onChange={(e) => setTone(e.target.value as CoverLetterTone)}>
            <option value="formal">Formal</option>
            <option value="enthusiastic">Enthusiastic</option>
            <option value="concise">Concise</option>
          </Select>
          {generate.isError && <p role="alert" className="text-sm text-alert">{getErrorMessage(generate.error)}</p>}
          <Button
            loading={generate.isPending}
            disabled={!resumeId || !companyName.trim() || !roleTitle.trim()}
            onClick={() => generate.mutate()}
            className="w-fit"
          >
            Generate cover letter
          </Button>
        </div>
      </Card>

      {generate.data && (
        <Card className="mt-6 max-w-2xl">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold">
              {generate.data.roleTitle} · {generate.data.companyName}
            </h2>
            <Button variant="secondary" size="sm" onClick={copy}>
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <div className="whitespace-pre-wrap text-sm leading-relaxed">{generate.data.content}</div>
        </Card>
      )}
    </PageShell>
  );
}
