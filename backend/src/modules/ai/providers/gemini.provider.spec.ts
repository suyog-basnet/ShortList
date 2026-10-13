import { BadGatewayException } from '@nestjs/common';
import { GeminiProvider } from './gemini.provider';

const cfg = (over: Record<string, unknown> = {}) => {
  const values: Record<string, unknown> = {
    'gemini.apiKey': 'k', 'gemini.model': 'primary', 'gemini.fallbackModel': '',
    'gemini.baseUrl': 'http://x/v1beta', 'gemini.timeoutMs': 1000, 'gemini.totalTimeoutMs': 8000,
    'gemini.maxRetries': 3, 'gemini.thinkingLevel': 'low', ...over,
  };
  return { get: (k: string) => values[k], getOrThrow: (k: string) => values[k] } as never;
};
const ok = (text = '{"a":1}') => ({ status: 200, ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) });
const status = (code: number, body = '') => ({ status: code, ok: false, text: async () => body });

describe('GeminiProvider', () => {
  const realFetch = global.fetch;
  afterEach(() => { global.fetch = realFetch; });

  it('sends the thinking level and uses the fallback model after a 503', async () => {
    const fetchMock = jest.fn().mockResolvedValueOnce(status(503)).mockResolvedValueOnce(ok());
    global.fetch = fetchMock as never;
    const out = await new GeminiProvider(cfg({ 'gemini.fallbackModel': 'backup' })).generate('hi');
    expect(out).toBe('{"a":1}');
    expect(fetchMock.mock.calls[0][0]).toContain('/models/primary:generateContent');
    expect(fetchMock.mock.calls[1][0]).toContain('/models/backup:generateContent');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).generationConfig.thinkingConfig).toEqual({ thinkingLevel: 'low' });
  }, 15000);

  it('drops thinkingConfig once if the model rejects it, without burning a retry', async () => {
    const fetchMock = jest.fn()
      .mockResolvedValueOnce(status(400, 'Unknown field thinkingConfig'))
      .mockResolvedValueOnce(ok());
    global.fetch = fetchMock as never;
    await new GeminiProvider(cfg({ 'gemini.maxRetries': 0 })).generate('hi');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).generationConfig.thinkingConfig).toBeUndefined();
  });

  it('does not retry other 4xx errors', async () => {
    const fetchMock = jest.fn().mockResolvedValue(status(404, 'model gone'));
    global.fetch = fetchMock as never;
    await expect(new GeminiProvider(cfg()).generate('hi')).rejects.toBeInstanceOf(BadGatewayException);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('stops within the total time budget instead of retrying forever', async () => {
    global.fetch = jest.fn((_u: string, init: { signal: AbortSignal }) =>
      new Promise((_r, reject) => init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))))) as never;
    const started = Date.now();
    await expect(
      new GeminiProvider(cfg({ 'gemini.timeoutMs': 1500, 'gemini.totalTimeoutMs': 6500 })).generate('hi'),
    ).rejects.toBeInstanceOf(BadGatewayException);
    expect(Date.now() - started).toBeLessThan(8000);
  }, 15000);
});
