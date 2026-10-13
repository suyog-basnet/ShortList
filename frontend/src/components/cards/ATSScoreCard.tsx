import { Card } from '../ui/Card';

function scoreTone(score: number) {
  if (score >= 80) return { ring: '#1FA37A', label: 'Strong' };
  if (score >= 60) return { ring: '#E7A33E', label: 'Needs work' };
  return { ring: '#E15252', label: 'At risk' };
}

export function ATSScoreCard({ score, summary }: { score: number; summary: string }) {
  const { ring, label } = scoreTone(score);
  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (score / 100) * circumference;

  return (
    <Card className="flex items-center gap-6">
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle cx="50" cy="50" r="42" fill="none" stroke="#E4E4E0" strokeWidth="10" />
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="none"
            stroke={ring}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-2xl font-semibold tabular-nums">{score}</span>
          <span className="text-[10px] uppercase tracking-wide text-muted">/ 100</span>
        </div>
      </div>
      <div>
        <p className="text-sm font-medium" style={{ color: ring }}>
          {label} ATS compatibility
        </p>
        <p className="mt-1 text-sm text-muted">{summary}</p>
      </div>
    </Card>
  );
}
