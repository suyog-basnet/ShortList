import { QueryClient } from '@tanstack/react-query';
import { httpStatus } from './errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't retry client errors (404, 403, ...): they won't fix themselves.
      retry: (failureCount, error) => {
        const status = httpStatus(error);
        return !(status && status >= 400 && status < 500) && failureCount < 2;
      },
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});
