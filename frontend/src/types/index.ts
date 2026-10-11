export type JobStatus = 'processing' | 'completed' | 'failed';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
}

export interface AuthSession {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface Resume {
  id: string;
  originalFilename: string;
  isScanned?: boolean;
  createdAt: string;
}

export interface JobDescription {
  id: string;
  companyName: string | null;
  roleTitle: string | null;
  sourceType?: 'pdf' | 'text';
  createdAt: string;
}

export interface WeakBulletPoint {
  original: string;
  issue: string;
}

export interface RepeatedWord {
  word: string;
  count: number;
}

/**
 * Result rows are created in the "processing" state with all score fields empty; the score
 * fields below are only guaranteed once `status === 'completed'`. Pages check status first.
 */
export interface Analysis {
  id: string;
  resumeId: string;
  status: JobStatus;
  grammarScore: number;
  readabilityScore: number;
  professionalismScore: number;
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  weakBulletPoints: WeakBulletPoint[];
  repeatedWords: RepeatedWord[];
  formattingSuggestions: string[];
  createdAt: string;
}

export interface ATSResult {
  id: string;
  resumeId: string;
  status: JobStatus;
  atsScore: number;
  reasoning: string;
  strongKeywords: string[];
  missingKeywords: string[];
  sectionsDetected: string[];
  sectionsMissing: string[];
  keywordDensity: Record<string, number>;
  suggestions: string[];
  createdAt: string;
}

export interface CategoryDetail {
  resume: string;
  jd: string;
}

export interface Comparison {
  id: string;
  resumeId: string;
  jobDescriptionId: string;
  status: JobStatus;
  overallMatchScore: number;
  matchingSkills: string[];
  missingSkills: string[];
  missingKeywords: string[];
  suggestedKeywords: string[];
  recommendedCertifications: string[];
  recommendedProjects: string[];
  relevantTechnologies: string[];
  educationMatch: number;
  experienceMatch: number;
  softSkillsMatch: number;
  technicalSkillsMatch: number;
  categoryDetails: Record<string, CategoryDetail> | null;
  createdAt: string;
}

export interface HistoryEntry {
  id: string;
  resumeId: string;
  resumeName: string;
  snapshotType: 'analysis' | 'ats' | 'comparison';
  referenceId: string;
  scoreAtTime: number;
  delta: number | null;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface DashboardSummary {
  totalResumes: number;
  totalAnalyses: number;
  averageAtsScore: number;
  averageMatchScore: number;
  atsScoreDelta: number;
  matchScoreDelta: number;
  latest: {
    grammarScore: number | null;
    readabilityScore: number | null;
    professionalismScore: number | null;
    atsScore: number | null;
  } | null;
}

/** `null` = no measurement on that day. `date` is an ISO day (YYYY-MM-DD). */
export interface TrendPoint {
  date: string;
  atsScore: number | null;
  matchScore: number | null;
}

export interface Rewrite {
  original: string;
  rewritten: string;
}

export type InterviewCategory = 'behavioral' | 'technical' | 'hr';
export type InterviewDifficulty = 'easy' | 'medium' | 'hard';

export interface InterviewQuestion {
  id: string;
  resumeId: string;
  jobDescriptionId: string | null;
  category: InterviewCategory;
  difficulty: InterviewDifficulty;
  question: string;
  suggestedAnswerNotes: string | null;
  createdAt: string;
}

export type CoverLetterTone = 'formal' | 'enthusiastic' | 'concise';

export interface CoverLetter {
  id: string;
  resumeId: string;
  companyName: string;
  roleTitle: string;
  tone: CoverLetterTone;
  content: string;
  createdAt: string;
}

export interface CareerAdvice {
  id: string;
  resumeId: string | null;
  missingSkills: string[];
  recommendedCourses: string[];
  recommendedCertifications: string[];
  technologiesToLearn: string[];
  suggestedCareerPath: string;
  createdAt: string;
}
