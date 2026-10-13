import { Link } from 'react-router-dom';
import { ScanLine } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas px-4 text-center">
      <ScanLine className="h-10 w-10 text-accent" />
      <h1 className="font-display text-3xl font-semibold">Page not found</h1>
      <p className="text-sm text-muted">Nothing here matched — the resume you&apos;re looking for isn&apos;t in this drawer.</p>
      <Link to="/dashboard" className="rounded-xl bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-ink/90">
        Back to dashboard
      </Link>
    </div>
  );
}
