import { Card } from '../ui/Card';

export function MatchScoreCard({ score, roleTitle }: { score: number; roleTitle: string }) {
  return (
    <Card>
      <p className="text-xs uppercase tracking-wide text-muted">Match score vs.</p>
      <p className="text-sm font-medium">{roleTitle}</p>
      <div className="mt-3 flex items-end gap-2">
        <span className="font-mono text-4xl font-semibold tabular-nums text-accent">{score}</span>
        <span className="mb-1 text-sm text-muted">/ 100</span>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border">
        <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${score}%` }} />
      </div>
    </Card>
  );
}
