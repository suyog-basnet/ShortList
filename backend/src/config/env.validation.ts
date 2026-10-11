/**
 * Fail fast on startup if required secrets are missing or still set to the
 * placeholder values shipped in .env.example.
 */
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];
  const isProd = config.NODE_ENV === 'production';

  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'] as const) {
    const value = config[key];
    if (typeof value !== 'string' || value.length < 16) {
      errors.push(`${key} must be set to a random string of at least 16 characters (e.g. \`openssl rand -hex 32\`)`);
    } else if (isProd && /^changeme/i.test(value)) {
      errors.push(`${key} still has the placeholder value — set a real secret in production`);
    }
  }

  if (
    typeof config.JWT_ACCESS_SECRET === 'string' &&
    config.JWT_ACCESS_SECRET === config.JWT_REFRESH_SECRET
  ) {
    errors.push('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different');
  }

  if (errors.length > 0) {
    throw new Error(`Invalid environment configuration:\n  - ${errors.join('\n  - ')}`);
  }
  return config;
}
