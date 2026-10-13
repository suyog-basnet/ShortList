const bool = (value: string | undefined, fallback = false): boolean =>
  value === undefined || value === '' ? fallback : ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());

const int = (value: string | undefined, fallback: number): number => {
  const parsed = parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export default () => {
  const nodeEnv = process.env.NODE_ENV ?? 'development';
  return {
    nodeEnv,
    port: int(process.env.PORT, 3000),
    // Comma-separated list, e.g. "http://localhost:5173,http://localhost:8080"
    corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:8080')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean),
    // Set TRUST_PROXY=true when running behind nginx / a load balancer so that
    // rate limiting sees the real client IP.
    trustProxy: bool(process.env.TRUST_PROXY),
    swaggerEnabled: bool(process.env.ENABLE_SWAGGER, nodeEnv !== 'production'),
    throttle: {
      ttlMs: int(process.env.THROTTLE_TTL_MS, 60_000),
      limit: int(process.env.THROTTLE_LIMIT, 120),
    },
    database: {
      host: process.env.DATABASE_HOST ?? 'localhost',
      port: int(process.env.DATABASE_PORT, 5432),
      user: process.env.DATABASE_USER ?? 'postgres',
      password: process.env.DATABASE_PASSWORD ?? 'postgres',
      name: process.env.DATABASE_NAME ?? 'ai_resume_analyzer',
      ssl: bool(process.env.DATABASE_SSL),
      // Schema is managed by migrations. Only enable this for throwaway local databases.
      synchronize: bool(process.env.DATABASE_SYNCHRONIZE),
    },
    jwt: {
      accessSecret: process.env.JWT_ACCESS_SECRET as string,
      accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m',
      refreshSecret: process.env.JWT_REFRESH_SECRET as string,
      refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL ?? 'gemini-3.8-flash',
      baseUrl: process.env.GEMINI_API_BASE_URL ?? 'https://generativelanguage.googleapis.com/v1beta',
      // Per-attempt timeout, and a hard cap on the whole call including retries/backoff.
      timeoutMs: int(process.env.GEMINI_TIMEOUT_MS, 40_000),
      totalTimeoutMs: int(process.env.GEMINI_TOTAL_TIMEOUT_MS, 80_000),
      maxRetries: int(process.env.GEMINI_MAX_RETRIES, 3),
      // Gemini 3.x models "think" before answering, which is slow for structured extraction.
      // low | medium | high; leave empty to send no thinking config (needed for older models).
      thinkingLevel: process.env.GEMINI_THINKING_LEVEL ?? 'low',
      // Optional model to switch to when the primary fails/overloads (e.g. gemini-3.7-flash).
      fallbackModel: process.env.GEMINI_FALLBACK_MODEL ?? '',
    },
    storage: {
      driver: process.env.STORAGE_DRIVER ?? 'local',
      localPath: process.env.STORAGE_LOCAL_PATH ?? './uploads',
      maxUploadSizeMb: int(process.env.MAX_UPLOAD_SIZE_MB, 5),
    },
    ocr: {
      languages: process.env.OCR_LANGUAGES ?? 'eng',
      maxPages: int(process.env.OCR_MAX_PAGES, 4),
    },
  };
};
