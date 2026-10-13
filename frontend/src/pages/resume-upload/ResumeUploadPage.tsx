import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PageShell } from '../../components/layout/PageShell';
import { UploadCard } from '../../components/upload/UploadCard';
import { DragAndDropUpload } from '../../components/upload/DragAndDropUpload';
import { Button } from '../../components/ui/Button';
import { analysisApi, atsApi, resumeApi } from '../../api';
import { getErrorMessage } from '../../lib/errors';
import type { Resume } from '../../types';

/** Upload -> start the quality analysis + ATS review in parallel -> open the analysis report. */
export function ResumeUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [uploaded, setUploaded] = useState<Resume | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const upload = useMutation({
    mutationFn: (f: File) => resumeApi.upload(f, setProgress),
    onSuccess: (resume) => {
      setUploaded(resume);
      void queryClient.invalidateQueries({ queryKey: ['resumes'] });
      analyze.mutate(resume.id);
    },
  });

  const analyze = useMutation({
    mutationFn: async (resumeId: string) => {
      const [analysis] = await Promise.all([analysisApi.create(resumeId), atsApi.create(resumeId)]);
      return analysis;
    },
    onSuccess: (analysis) => {
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate(`/analysis/${analysis.id}`);
    },
  });

  const busy = upload.isPending || analyze.isPending;
  const error = upload.isError ? getErrorMessage(upload.error) : analyze.isError ? getErrorMessage(analyze.error) : undefined;

  const reset = () => {
    setFile(null);
    setProgress(null);
    setUploaded(null);
    upload.reset();
    analyze.reset();
  };

  return (
    <PageShell>
      <h1 className="font-display text-2xl font-semibold">Upload your resume</h1>
      <p className="mt-1 text-sm text-muted">We&apos;ll extract the text and analyze it right away.</p>

      <div className="mt-6">
        <UploadCard title="Resume PDF" description="Selectable-text PDFs work best. Scanned resumes are OCR'd automatically.">
          <DragAndDropUpload
            selectedFile={file}
            uploadProgress={progress}
            onFileSelected={setFile}
            onClear={reset}
          />

          {error && (
            <p role="alert" className="mt-3 text-sm text-alert">
              {uploaded ? `Your resume was saved, but the analysis could not start: ${error}` : error}
            </p>
          )}

          {uploaded && analyze.isError ? (
            <Button className="mt-5 w-full" onClick={() => analyze.mutate(uploaded.id)}>
              Retry analysis
            </Button>
          ) : (
            <Button className="mt-5 w-full" disabled={!file} loading={busy} onClick={() => file && upload.mutate(file)}>
              {upload.isPending ? 'Uploading…' : analyze.isPending ? 'Starting analysis…' : 'Upload & analyze'}
            </Button>
          )}
        </UploadCard>
      </div>
    </PageShell>
  );
}
