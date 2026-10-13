import { Briefcase } from 'lucide-react';
import { Card } from '../ui/Card';
import type { JobDescription } from '../../types';

export function JobCard({ job }: { job: JobDescription }) {
  return (
    <Card className="flex items-center gap-3">
      <div className="rounded-lg bg-signal-soft p-2">
        <Briefcase className="h-5 w-5 text-signal" />
      </div>
      <div>
        <p className="text-sm font-medium">{job.roleTitle ?? 'Untitled role'}</p>
        <p className="text-xs text-muted">{job.companyName ?? 'Unknown company'}</p>
      </div>
    </Card>
  );
}
