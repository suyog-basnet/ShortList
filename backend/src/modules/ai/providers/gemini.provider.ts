import { BadGatewayException, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface GenerateOptions {
  /** Ask the model for strict JSON output (default true). */
  json?: boolean;
  temperature?: number;
}

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Thin client for the Gemini REST API (generateContent). Responsibilities: authentication,
 * request timeout, and retry with exponential backoff on 429/5xx/network errors.
 * It returns raw text; AiService parses and validates it.
 */
@Injectable()
export class GeminiProvider {
  private readonly logger = new Logger(GeminiProvider.name);

  constructor(private readonly configService: ConfigService) {}

  isConfigured(): boolean {
    return !!this.configService.get<string>('gemini.apiKey');
  }

  async generate(prompt: string, options: GenerateOptions = {}): Promise<string> {
    const apiKey = this.configService.get<string>('gemini.apiKey');
    if (!apiKey) {
      throw new ServiceUnavailableException('The AI provider is not configured (GEMINI_API_KEY is missing).');
    }
    const primaryModel = this.configService.getOrThrow<string>('gemini.model');
    const fallbackModel = this.configService.get<string>('gemini.fallbackModel') || '';
    const baseUrl = this.configService.getOrThrow<string>('gemini.baseUrl').replace(/\/+$/, '');
    const attemptTimeoutMs = this.configService.getOrThrow<number>('gemini.timeoutMs');
    const totalTimeoutMs = this.configService.get<number>('gemini.totalTimeoutMs') ?? attemptTimeoutMs * 2;
    const maxRetries = this.configService.getOrThrow<number>('gemini.maxRetries');
    let thinkingLevel = this.configService.get<string>('gemini.thinkingLevel') || '';

    const deadline = Date.now() + totalTimeoutMs;
    let lastError = 'unknown error';

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (attempt > 0) {
        const backoff = Math.min(4000, 500 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 250);
        // Not enough time left for another meaningful attempt: stop instead of blocking the caller.
        if (deadline - Date.now() - backoff < 5000) break;
        await sleep(backoff);
      }

      // After the first failure, prefer the fallback model (if configured): a 503/timeout usually
      // means the primary model is overloaded.
      const model = attempt > 0 && fallbackModel ? fallbackModel : primaryModel;
      const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent`;
      const body = JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: options.temperature ?? 0.3,
          maxOutputTokens: 8192,
          responseMimeType: options.json === false ? 'text/plain' : 'application/json',
          ...(thinkingLevel ? { thinkingConfig: { thinkingLevel } } : {}),
        },
      });

      const controller = new AbortController();
      const timeoutMs = Math.max(1000, Math.min(attemptTimeoutMs, deadline - Date.now()));
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      let res: Response;
      try {
        res = await fetch(url, {
          method: 'POST',
          // Key goes in a header, not the URL, so it never lands in access logs.
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body,
          signal: controller.signal,
        });
      } catch (err) {
        lastError = (err as Error).name === 'AbortError' ? `timed out after ${timeoutMs}ms` : (err as Error).message;
        this.logger.warn(`Gemini request to ${model} failed (attempt ${attempt + 1}): ${lastError}`);
        continue; // network error / timeout -> retry
      } finally {
        clearTimeout(timer);
      }

      if (res.status === 429 || res.status >= 500) {
        lastError = `HTTP ${res.status}`;
        this.logger.warn(`Gemini ${model} returned ${res.status} (attempt ${attempt + 1}); will retry`);
        continue;
      }
      if (!res.ok) {
        const detail = (await res.text().catch(() => '')).slice(0, 500);
        // Older/other models reject thinkingConfig. Drop it once and try again.
        if (res.status === 400 && thinkingLevel && /thinking/i.test(detail)) {
          this.logger.warn(`Model ${model} rejected thinkingConfig; retrying without it. Set GEMINI_THINKING_LEVEL= to silence.`);
          thinkingLevel = '';
          attempt--; // this wasn't a real attempt
          continue;
        }
        // Other 4xx: our request or key is wrong; retrying won't help.
        this.logger.error(`Gemini rejected the request (HTTP ${res.status}): ${detail}`);
        throw new BadGatewayException('The AI provider rejected the request.');
      }

      const data = (await res.json()) as GeminiResponse;
      if (data.promptFeedback?.blockReason) {
        this.logger.warn(`Gemini blocked the prompt: ${data.promptFeedback.blockReason}`);
        throw new BadGatewayException('The AI provider declined to process this content.');
      }
      const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
      if (!text.trim()) {
        lastError = `empty response (finishReason=${data.candidates?.[0]?.finishReason ?? 'n/a'})`;
        this.logger.warn(`Gemini returned no text (attempt ${attempt + 1}): ${lastError}`);
        continue;
      }
      return text;
    }

    this.logger.error(`Gemini gave up (${lastError}) after ${Math.round((Date.now() - (deadline - totalTimeoutMs)) / 1000)}s`);
    throw new BadGatewayException('The AI provider is not responding right now. Please try again shortly.');
  }
}
