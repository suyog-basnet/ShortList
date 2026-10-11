import type { AxiosResponse } from 'axios';
import { http } from '../lib/axios';
import { queryClient } from '../lib/queryClient';
import { useAuthStore } from '../store/authStore';
import type {
  Analysis,
  ATSResult,
  AuthSession,
  AuthUser,
  CareerAdvice,
  Comparison,
  CoverLetter,
  CoverLetterTone,
  DashboardSummary,
  HistoryEntry,
  InterviewCategory,
  InterviewDifficulty,
  InterviewQuestion,
  JobDescription,
  Paginated,
  Resume,
  Rewrite,
  TrendPoint,
} from '../types';

/** Unwraps the API's `{ success: true, data }` envelope. */
const unwrap = <T>(p: Promise<AxiosResponse<{ data: T }>>): Promise<T> => p.then((r) => r.data.data);

// ---- auth ---------------------------------------------------------------------------------
export const authApi = {
  register: (body: { fullName: string; email: string; password: string }) =>
    unwrap<AuthSession>(http.post('/auth/register', body)),
  login: (body: { email: string; password: string }) => unwrap<AuthSession>(http.post('/auth/login', body)),
};

/** Revokes the refresh token server-side (best effort), then clears local state and cached data. */
export async function performLogout(): Promise<void> {
  const { refreshToken, clear } = useAuthStore.getState();
  try {
    if (refreshToken) await http.post('/auth/logout', { refreshToken });
  } catch {
    /* offline or already invalid: still log out locally */
  }
  clear();
  queryClient.clear();
}

// ---- users --------------------------------------------------------------------------------
export const usersApi = {
  update: (body: { fullName?: string; email?: string }) => unwrap<AuthUser>(http.patch('/users/me', body)),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    unwrap<{ updated: boolean }>(http.patch('/users/me/password', body)),
  remove: () => unwrap<{ deleted: boolean }>(http.delete('/users/me')),
};

// ---- resumes & jobs -----------------------------------------------------------------------
export const resumeApi = {
  list: () => unwrap<Resume[]>(http.get('/resume')),
  upload: (file: File, onProgress?: (percent: number) => void) => {
    const form = new FormData();
    form.append('file', file);
    return unwrap<Resume>(
      http.post('/resume/upload', form, {
        onUploadProgress: (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100)),
      }),
    );
  },
  remove: (id: string) => unwrap<{ deleted: boolean }>(http.delete(`/resume/${id}`)),
};

export const jobApi = {
  list: () => unwrap<JobDescription[]>(http.get('/job')),
  get: (id: string) => unwrap<JobDescription>(http.get(`/job/${id}`)),
  upload: (input: { text?: string; file?: File | null; companyName?: string; roleTitle?: string }) => {
    if (input.file) {
      const form = new FormData();
      form.append('file', input.file);
      if (input.companyName) form.append('companyName', input.companyName);
      if (input.roleTitle) form.append('roleTitle', input.roleTitle);
      return unwrap<JobDescription>(http.post('/job/upload', form));
    }
    return unwrap<JobDescription>(
      http.post('/job/upload', {
        text: input.text,
        companyName: input.companyName || undefined,
        roleTitle: input.roleTitle || undefined,
      }),
    );
  },
};

// ---- analyses -----------------------------------------------------------------------------
export const analysisApi = {
  create: (resumeId: string) => unwrap<Analysis>(http.post('/analysis', { resumeId })),
  get: (id: string) => unwrap<Analysis>(http.get(`/analysis/${id}`)),
  rewrite: (id: string, sections: string[]) =>
    unwrap<{ rewrites: Rewrite[] }>(http.post(`/analysis/${id}/rewrite`, { sections })),
};

export const atsApi = {
  create: (resumeId: string) => unwrap<ATSResult>(http.post('/ats', { resumeId })),
  get: (id: string) => unwrap<ATSResult>(http.get(`/ats/${id}`)),
  latestForResume: (resumeId: string) => unwrap<ATSResult>(http.get(`/ats/resume/${resumeId}`)),
};

export const comparisonApi = {
  create: (body: { resumeId: string; jobDescriptionId: string }) =>
    unwrap<Comparison>(http.post('/comparison', body)),
  get: (id: string) => unwrap<Comparison>(http.get(`/comparison/${id}`)),
};

// ---- generative extras --------------------------------------------------------------------
export const interviewApi = {
  create: (body: {
    resumeId: string;
    jobDescriptionId?: string;
    category?: InterviewCategory;
    difficulty?: InterviewDifficulty;
  }) => unwrap<InterviewQuestion[]>(http.post('/interview', body)),
  listForResume: (resumeId: string) => unwrap<InterviewQuestion[]>(http.get(`/interview/resume/${resumeId}`)),
};

export const coverLetterApi = {
  create: (body: {
    resumeId: string;
    jobDescriptionId?: string;
    companyName: string;
    roleTitle: string;
    tone: CoverLetterTone;
  }) => unwrap<CoverLetter>(http.post('/cover-letter', body)),
};

export const careerApi = {
  create: (resumeId: string) => unwrap<CareerAdvice>(http.post('/career-advice', { resumeId })),
};

// ---- history & dashboard ------------------------------------------------------------------
export const historyApi = {
  list: (page = 1, limit = 20) => unwrap<Paginated<HistoryEntry>>(http.get('/history', { params: { page, limit } })),
  remove: (id: string) => unwrap<{ deleted: boolean }>(http.delete(`/history/${id}`)),
};

export const dashboardApi = {
  summary: () => unwrap<DashboardSummary>(http.get('/dashboard/summary')),
  trends: (range = '30d') => unwrap<TrendPoint[]>(http.get('/dashboard/trends', { params: { range } })),
};

/** react-query `refetchInterval` helper: poll every 2s while a background job is running. */
export const pollWhileProcessing = (query: { state: { data?: { status?: string } } }) =>
  query.state.data?.status === 'processing' ? 2000 : false;
