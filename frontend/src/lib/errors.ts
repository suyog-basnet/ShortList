import axios from 'axios';

/** Turns any thrown value into a user-presentable message (uses the API's error envelope). */
export function getErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(err)) {
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return 'This is taking longer than expected. The AI service may be busy — please try again in a moment.';
    }
    if (!err.response) return 'Cannot reach the server. Check your connection and try again.';
    const message = (err.response.data as { message?: string | string[] } | undefined)?.message;
    if (Array.isArray(message)) return message[0] ?? fallback;
    if (typeof message === 'string' && message) return message;
    if (err.response.status === 429) return 'Too many requests. Please wait a moment and try again.';
    if (err.response.status === 413) return 'That file is too large.';
  }
  return fallback;
}

export const httpStatus = (err: unknown): number | undefined =>
  axios.isAxiosError(err) ? err.response?.status : undefined;
