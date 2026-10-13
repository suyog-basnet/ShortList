type Tone = 'neutral' | 'signal' | 'warn' | 'alert' | 'accent';

const toneClasses: Record<Tone, string> = {
  neutral: 'bg-canvas text-muted',
  signal: 'bg-signal-soft text-signal',
  warn: 'bg-warn-soft text-warn',
  alert: 'bg-alert-soft text-alert',
  accent: 'bg-accent-soft text-accent',
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${toneClasses[tone]}`}>
      {children}
    </span>
  );
}
