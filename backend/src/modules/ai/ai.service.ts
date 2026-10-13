import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { z } from 'zod';
import { GeminiProvider } from './providers/gemini.provider';
import {
  buildAtsReviewPrompt,
  buildCareerSuggestionsPrompt,
  buildCoverLetterPrompt,
  buildInterviewQuestionsPrompt,
  buildJobComparisonPrompt,
  buildResumeReviewPrompt,
  buildResumeRewritePrompt,
} from './prompts/prompt-templates';
import {
  analysisSchema,
  atsSchema,
  careerSchema,
  comparisonSchema,
  coverLetterSchema,
  interviewSchema,
  rewriteSchema,
  AnalysisResult,
  AtsResultData,
  CareerResult,
  ComparisonResultData,
  InterviewResult,
  RewriteResult,
} from './schemas/ai-schemas';

const STRICT_REMINDER =
  '\n\nIMPORTANT: Your previous reply was not valid JSON in the required shape. Reply again with ONLY the JSON object — no markdown fences, no text before or after it — using exactly the key names specified.';

/** Extracts a JSON value from model output, tolerating code fences and stray prose. */
export function parseJsonLoose(raw: string): unknown {
  let text = raw.trim();
  const fenced = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) text = fenced[1];
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end > start) return JSON.parse(text.slice(start, end + 1));
    throw new Error('No JSON object found in model output');
  }
}

/**
 * Single entry point for all LLM calls. Feature modules depend on THIS service only and
 * never touch the provider/SDK directly. Every method: builds the prompt, calls the model,
 * parses JSON (retrying once with a stricter reminder on failure), validates against a zod
 * schema, and returns a typed object.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly provider: GeminiProvider) {}

  isConfigured(): boolean {
    return this.provider.isConfigured();
  }

  /** Call before starting background work so users get an immediate, clear error. */
  assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new ServiceUnavailableException('AI features are not configured on this server (GEMINI_API_KEY is missing).');
    }
  }

  private async runJson<S extends z.ZodTypeAny>(label: string, prompt: string, schema: S): Promise<z.infer<S>> {
    let lastProblem = '';
    for (let attempt = 0; attempt < 2; attempt++) {
      const raw = await this.provider.generate(attempt === 0 ? prompt : prompt + STRICT_REMINDER);
      try {
        const parsed = schema.safeParse(parseJsonLoose(raw));
        if (parsed.success) return parsed.data;
        lastProblem = parsed.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join('.')}: ${i.message}`)
          .join('; ');
      } catch (err) {
        lastProblem = (err as Error).message;
      }
      this.logger.warn(`${label}: invalid model output on attempt ${attempt + 1} (${lastProblem})`);
    }
    throw new BadGatewayException('The AI returned an unexpected response. Please try again.');
  }

  analyzeResume(resumeText: string): Promise<AnalysisResult> {
    return this.runJson('analyzeResume', buildResumeReviewPrompt(resumeText), analysisSchema);
  }

  scoreATS(resumeText: string): Promise<AtsResultData> {
    return this.runJson('scoreATS', buildAtsReviewPrompt(resumeText), atsSchema);
  }

  compareResumeToJob(resumeText: string, jobDescriptionText: string): Promise<ComparisonResultData> {
    return this.runJson('compareResumeToJob', buildJobComparisonPrompt(resumeText, jobDescriptionText), comparisonSchema);
  }

  async rewriteResumeSections(sections: string[]): Promise<RewriteResult['rewrites']> {
    const result = await this.runJson('rewriteResumeSections', buildResumeRewritePrompt(sections), rewriteSchema);
    return result.rewrites;
  }

  async generateInterviewQuestions(
    resumeText: string,
    jobDescriptionText?: string,
    options: { difficulty?: string; category?: string } = {},
  ): Promise<InterviewResult['questions']> {
    const result = await this.runJson(
      'generateInterviewQuestions',
      buildInterviewQuestionsPrompt(resumeText, jobDescriptionText, options),
      interviewSchema,
    );
    return result.questions;
  }

  async generateCoverLetter(
    resumeText: string,
    jobDescriptionText: string | undefined,
    companyName: string,
    roleTitle: string,
    tone: string,
  ): Promise<string> {
    const result = await this.runJson(
      'generateCoverLetter',
      buildCoverLetterPrompt(resumeText, jobDescriptionText, companyName, roleTitle, tone),
      coverLetterSchema,
    );
    return result.coverLetter;
  }

  generateCareerAdvice(resumeText: string): Promise<CareerResult> {
    return this.runJson('generateCareerAdvice', buildCareerSuggestionsPrompt(resumeText), careerSchema);
  }
}
