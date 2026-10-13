import { z } from 'zod';

/** 0-100 integer. Accepts numbers or numeric strings, clamps and rounds. Missing/garbage = error. */
const score = z
  .union([z.number(), z.string().regex(/^\s*\d+(\.\d+)?\s*$/).transform(Number)])
  .refine((n) => Number.isFinite(n), 'must be a finite number')
  .transform((n) => Math.max(0, Math.min(100, Math.round(n))));

const text = (max = 600) => z.string().transform((s) => s.trim().slice(0, max));

/** Lenient list of non-empty strings: tolerant of blanks and over-long output. */
const stringList = (maxItems = 20, maxLen = 400) =>
  z
    .array(z.unknown())
    .default([])
    .transform((arr) =>
      arr
        .filter((v): v is string | number => typeof v === 'string' || typeof v === 'number')
        .map((v) => String(v).trim().slice(0, maxLen))
        .filter(Boolean)
        .slice(0, maxItems),
    );

const count = z
  .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
  .transform((n) => Math.max(0, Math.round(n)));

export const analysisSchema = z
  .object({
    grammarScore: score,
    readabilityScore: score,
    professionalismScore: score,
    overallScore: score.optional(),
    strengths: stringList(8),
    weaknesses: stringList(8),
    weakBulletPoints: z
      .array(z.object({ original: text(500), issue: text(400) }))
      .default([])
      .transform((a) => a.filter((b) => b.original && b.issue).slice(0, 8)),
    repeatedWords: z
      .array(z.object({ word: text(60), count }))
      .default([])
      .transform((a) => a.filter((w) => w.word).slice(0, 10)),
    formattingSuggestions: stringList(8),
  })
  .transform((v) => ({
    ...v,
    overallScore:
      v.overallScore ?? Math.round((v.grammarScore + v.readabilityScore + v.professionalismScore) / 3),
  }));
export type AnalysisResult = z.infer<typeof analysisSchema>;

export const atsSchema = z.object({
  atsScore: score,
  reasoning: text(1500),
  strongKeywords: stringList(20, 80),
  missingKeywords: stringList(20, 80),
  sectionsDetected: stringList(15, 60),
  sectionsMissing: stringList(15, 60),
  keywordDensity: z
    .record(z.union([z.number(), z.string().regex(/^\d+$/).transform(Number)]))
    .default({})
    .transform((rec) =>
      Object.fromEntries(
        Object.entries(rec)
          .map(([k, v]) => [k.trim().slice(0, 60), Math.max(0, Math.round(Number(v)))] as const)
          .filter(([k, v]) => k && Number.isFinite(v))
          .slice(0, 10),
      ),
    ),
  suggestions: stringList(8),
});
export type AtsResultData = z.infer<typeof atsSchema>;

const detail = z
  .object({ resume: text(500).default(''), jd: text(500).default('') })
  .default({ resume: '', jd: '' });

export const comparisonSchema = z.object({
  overallMatchScore: score,
  matchingSkills: stringList(25, 80),
  missingSkills: stringList(25, 80),
  missingKeywords: stringList(20, 80),
  suggestedKeywords: stringList(20, 80),
  recommendedCertifications: stringList(6, 150),
  recommendedProjects: stringList(6, 250),
  relevantTechnologies: stringList(15, 80),
  educationMatch: score,
  experienceMatch: score,
  softSkillsMatch: score,
  technicalSkillsMatch: score,
  categoryDetails: z
    .object({ education: detail, experience: detail, softSkills: detail })
    .default({ education: { resume: '', jd: '' }, experience: { resume: '', jd: '' }, softSkills: { resume: '', jd: '' } }),
});
export type ComparisonResultData = z.infer<typeof comparisonSchema>;

export const rewriteSchema = z.object({
  rewrites: z
    .array(z.object({ original: text(2000), rewritten: text(2000) }))
    .min(1)
    .transform((a) => a.filter((r) => r.rewritten)),
});
export type RewriteResult = z.infer<typeof rewriteSchema>;

export const interviewSchema = z.object({
  questions: z
    .array(
      z.object({
        category: z.string().transform((s) => s.trim().toLowerCase()).pipe(z.enum(['behavioral', 'technical', 'hr'])),
        difficulty: z.string().transform((s) => s.trim().toLowerCase()).pipe(z.enum(['easy', 'medium', 'hard'])),
        question: text(600).pipe(z.string().min(5)),
        suggestedAnswerNotes: text(900).optional().default(''),
      }),
    )
    .min(1)
    .transform((a) => a.slice(0, 15)),
});
export type InterviewResult = z.infer<typeof interviewSchema>;

export const coverLetterSchema = z.object({
  coverLetter: z.string().transform((s) => s.trim()).pipe(z.string().min(100).max(8000)),
});
export type CoverLetterResult = z.infer<typeof coverLetterSchema>;

export const careerSchema = z.object({
  missingSkills: stringList(12, 100),
  recommendedCourses: stringList(8, 200),
  recommendedCertifications: stringList(8, 150),
  technologiesToLearn: stringList(10, 100),
  suggestedCareerPath: text(2000),
});
export type CareerResult = z.infer<typeof careerSchema>;
