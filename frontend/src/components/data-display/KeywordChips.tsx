export function KeywordChips({
  keywords,
  tone = 'signal',
}: {
  keywords: string[];
  tone?: 'signal' | 'alert';
}) {
  const classes = tone === 'signal' ? 'bg-signal-soft text-signal' : 'bg-alert-soft text-alert';
  if (keywords.length === 0) {
    return <p className="text-xs text-muted">None found.</p>;
  }
  return (
    <div className="flex flex-wrap gap-2">
      {keywords.map((kw) => (
        <span key={kw} className={`rounded-full px-3 py-1 text-xs font-medium ${classes}`}>
          {kw}
        </span>
      ))}
    </div>
  );
}
