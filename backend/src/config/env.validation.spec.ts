import { validateEnv } from './env.validation';

const good = { NODE_ENV: 'development', JWT_ACCESS_SECRET: 'a'.repeat(32), JWT_REFRESH_SECRET: 'b'.repeat(32) };

describe('validateEnv', () => {
  it('accepts good config', () => expect(validateEnv(good)).toBe(good));
  it('rejects missing secrets', () => expect(() => validateEnv({ NODE_ENV: 'development' })).toThrow(/JWT_ACCESS_SECRET/));
  it('rejects identical secrets', () =>
    expect(() => validateEnv({ ...good, JWT_REFRESH_SECRET: good.JWT_ACCESS_SECRET })).toThrow(/different/));
  it('rejects placeholder secrets only in production', () => {
    const placeholder = { ...good, JWT_ACCESS_SECRET: 'changeme_access_secret_dev_only' };
    expect(() => validateEnv(placeholder)).not.toThrow();
    expect(() => validateEnv({ ...placeholder, NODE_ENV: 'production' })).toThrow(/placeholder/);
  });
});
