interface Row {
  label: string;
  resumeValue: string;
  jdValue: string;
  match: boolean;
}

export function ComparisonTable({ rows }: { rows: Row[] }) {
  return (
    <div className="rounded-xl border border-border">
      {/* Desktop/tablet: full table. Mobile: stacked cards. See docs/15-responsive-design.md */}
      <table className="hidden w-full text-left text-sm sm:table">
        <thead className="bg-canvas text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Category</th>
            <th className="px-4 py-3 font-medium">Your Resume</th>
            <th className="px-4 py-3 font-medium">Job Description</th>
            <th className="px-4 py-3 font-medium">Match</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-t border-border">
              <td className="px-4 py-3 font-medium">{row.label}</td>
              <td className="px-4 py-3 text-muted">{row.resumeValue}</td>
              <td className="px-4 py-3 text-muted">{row.jdValue}</td>
              <td className="px-4 py-3">
                <span className={row.match ? 'text-signal' : 'text-alert'}>{row.match ? '✓ Match' : '✗ Gap'}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="divide-y divide-border sm:hidden">
        {rows.map((row) => (
          <div key={row.label} className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{row.label}</p>
              <span className={`text-xs ${row.match ? 'text-signal' : 'text-alert'}`}>
                {row.match ? '✓ Match' : '✗ Gap'}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">You: {row.resumeValue}</p>
            <p className="text-xs text-muted">JD: {row.jdValue}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
