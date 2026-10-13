import { Routes, Route } from 'react-router-dom';
import { LandingPage } from '../pages/landing/LandingPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { ResumeUploadPage } from '../pages/resume-upload/ResumeUploadPage';
import { JobUploadPage } from '../pages/job-upload/JobUploadPage';
import { ResumeAnalysisPage } from '../pages/resume-analysis/ResumeAnalysisPage';
import { ATSReportPage } from '../pages/ats-report/ATSReportPage';
import { ComparisonReportPage } from '../pages/comparison-report/ComparisonReportPage';
import { HistoryPage } from '../pages/history/HistoryPage';
import { ProfilePage } from '../pages/profile/ProfilePage';
import { SettingsPage } from '../pages/settings/SettingsPage';
import { NotFoundPage } from '../pages/not-found/NotFoundPage';
import { InterviewPage } from '../pages/interview/InterviewPage';
import { CoverLetterPage } from '../pages/cover-letter/CoverLetterPage';
import { CareerAdvicePage } from '../pages/career/CareerAdvicePage';
import { RequireAuth } from './RequireAuth';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route path="/dashboard" element={<RequireAuth><DashboardPage /></RequireAuth>} />
      <Route path="/resume/upload" element={<RequireAuth><ResumeUploadPage /></RequireAuth>} />
      <Route path="/job/upload" element={<RequireAuth><JobUploadPage /></RequireAuth>} />
      <Route path="/analysis/:id" element={<RequireAuth><ResumeAnalysisPage /></RequireAuth>} />
      <Route path="/ats/:id" element={<RequireAuth><ATSReportPage /></RequireAuth>} />
      <Route path="/comparison/:id" element={<RequireAuth><ComparisonReportPage /></RequireAuth>} />
      <Route path="/interview" element={<RequireAuth><InterviewPage /></RequireAuth>} />
      <Route path="/cover-letter" element={<RequireAuth><CoverLetterPage /></RequireAuth>} />
      <Route path="/career" element={<RequireAuth><CareerAdvicePage /></RequireAuth>} />
      <Route path="/history" element={<RequireAuth><HistoryPage /></RequireAuth>} />
      <Route path="/profile" element={<RequireAuth><ProfilePage /></RequireAuth>} />
      <Route path="/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
