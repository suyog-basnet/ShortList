import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Select } from '../ui/Select';
import { EmptyState } from '../feedback/EmptyState';
import { ErrorState } from '../feedback/ErrorState';
import { resumeApi } from '../../api';

interface Props {
  value: string;
  onChange: (id: string) => void;
  label?: string;
}

/** Dropdown of the user's resumes. Auto-selects the newest one when nothing is chosen yet. */
export function ResumeSelect({ value, onChange, label = 'Resume' }: Props) {
  const { data, isLoading, isError, refetch } = useQuery({ queryKey: ['resumes'], queryFn: resumeApi.list });

  useEffect(() => {
    if (data?.length && !data.some((r) => r.id === value)) onChange(data[0].id);
  }, [data, value, onChange]);

  if (isLoading) return <p className="text-sm text-muted">Loading your resumes…</p>;
  if (isError) return <ErrorState message="Couldn't load your resumes." onRetry={() => refetch()} />;
  if (!data?.length) {
    return (
      <EmptyState
        message="You haven't uploaded a resume yet."
        action={
          <Link to="/resume/upload" className="text-sm font-medium text-accent">
            Upload a resume
          </Link>
        }
      />
    );
  }
  return (
    <Select label={label} id="resume-select" value={value} onChange={(e) => onChange(e.target.value)}>
      {data.map((r) => (
        <option key={r.id} value={r.id}>
          {r.originalFilename} — {new Date(r.createdAt).toLocaleDateString()}
        </option>
      ))}
    </Select>
  );
}
