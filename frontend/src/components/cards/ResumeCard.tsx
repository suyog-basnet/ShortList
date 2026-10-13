import { FileText, Trash2, ScanSearch } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import type { Resume } from '../../types';

export function ResumeCard({
  resume,
  onAnalyze,
  onDelete,
}: {
  resume: Resume;
  onAnalyze?: () => void;
  onDelete?: () => void;
}) {
  return (
    <Card className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-accent-soft p-2">
          <FileText className="h-5 w-5 text-accent" />
        </div>
        <div>
          <p className="text-sm font-medium">{resume.originalFilename}</p>
          <p className="text-xs text-muted">
            {new Date(resume.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {onAnalyze && (
          <Button size="sm" variant="secondary" onClick={onAnalyze}>
            <ScanSearch className="h-4 w-4" /> Analyze
          </Button>
        )}
        {onDelete && (
          <button onClick={onDelete} aria-label="Delete resume" className="p-2 text-muted hover:text-alert">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </Card>
  );
}
