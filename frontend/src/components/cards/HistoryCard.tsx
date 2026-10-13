import { Link } from 'react-router-dom';
import { ArrowUp, ArrowDown, Trash2 } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import type { HistoryEntry } from '../../types';

const typeLabel: Record<HistoryEntry['snapshotType'], string> = {
  analysis: 'Resume Analysis',
  ats: 'ATS Score',
  comparison: 'JD Match',
};

const reportPath: Record<HistoryEntry['snapshotType'], string> = {
  analysis: '/analysis',
  ats: '/ats',
  comparison: '/comparison',
};

export function HistoryCard({ entry, onDelete }: { entry: HistoryEntry; onDelete?: () => void }) {
  const delta = entry.delta;
  return (
    <Card className="flex items-center justify-between gap-3">
      <Link to={`${reportPath[entry.snapshotType]}/${entry.referenceId}`} className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{entry.resumeName}</p>
        <div className="mt-1 flex items-center gap-2">
          <Badge tone="accent">{typeLabel[entry.snapshotType]}</Badge>
          <span className="text-xs text-muted">
            {new Date(entry.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </div>
      </Link>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-lg font-semibold tabular-nums">{entry.scoreAtTime}</span>
          {typeof delta === 'number' && delta !== 0 && (
            <span className={`flex items-center text-xs ${delta > 0 ? 'text-signal' : 'text-alert'}`}>
              {delta > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
              {Math.abs(delta)}
            </span>
          )}
        </div>
        {onDelete && (
          <button onClick={onDelete} aria-label="Delete history entry" className="p-1 text-muted hover:text-alert">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </Card>
  );
}
