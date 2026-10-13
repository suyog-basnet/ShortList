import { Link } from 'react-router-dom';
import { ScanLine, FileCheck2, Target, Sparkles } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';

const features = [
  {
    icon: FileCheck2,
    title: 'Resume Analysis',
    body: 'Grammar, readability, professionalism, and formatting feedback in one pass.',
  },
  {
    icon: ScanLine,
    title: 'ATS Compatibility',
    body: 'A transparent 0–100 score with the exact keywords and sections holding you back.',
  },
  {
    icon: Target,
    title: 'Job Match Scoring',
    body: 'Compare your resume against any job description and see the real gap.',
  },
  {
    icon: Sparkles,
    title: 'AI Rewrites & Prep',
    body: 'Quantified bullet rewrites, interview questions, and a tailored cover letter.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas">
      <Navbar />

      <section className="mx-auto max-w-5xl px-6 pb-16 pt-20 text-center">
        <div className="scanline mx-auto mb-6 h-px w-24 bg-border" />
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          See your resume the way an ATS sees it.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted sm:text-lg">
          Upload a resume and a job description. Shortlist reads both like a recruiter and a
          parser at once — scoring, gap analysis, rewrites, and interview prep in one dashboard.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/register" className="rounded-xl bg-ink px-6 py-3 text-sm font-medium text-white hover:bg-ink/90">
            Analyze my resume
          </Link>
          <Link to="/login" className="rounded-xl border border-border px-6 py-3 text-sm font-medium hover:bg-panel">
            Log in
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-6 pb-24 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-border bg-panel p-5 shadow-card">
            <Icon className="h-6 w-6 text-accent" />
            <h3 className="mt-3 font-display text-sm font-semibold">{title}</h3>
            <p className="mt-1.5 text-sm text-muted">{body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
