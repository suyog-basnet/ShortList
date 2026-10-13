import { useQuery } from '@tanstack/react-query';
import { Select } from '../ui/Select';
import { jobApi } from '../../api';

/** Optional job-description dropdown ("" = none). */
export function JobSelect({ value, onChange, label = 'Target job (optional)' }: { value: string; onChange: (id: string) => void; label?: string }) {
  const { data } = useQuery({ queryKey: ['jobs'], queryFn: jobApi.list });
  return (
    <Select label={label} id="job-select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">No specific job</option>
      {data?.map((j) => (
        <option key={j.id} value={j.id}>
          {[j.roleTitle, j.companyName].filter(Boolean).join(' · ') || 'Untitled job'} — {new Date(j.createdAt).toLocaleDateString()}
        </option>
      ))}
    </Select>
  );
}
