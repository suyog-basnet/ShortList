import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/authStore';
import { queryClient } from './queryClient';
import type { AuthSession } from '../types';

const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api/v1';

/** Axios instance for the NestJS API. All responses use the { success, data } envelope. */
export const http = axios.create({ baseURL, timeout: 100_000 });

http.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

// All concurrent 401s share ONE refresh call: the backend rotates refresh tokens, so two
// parallel refreshes with the same token would look like token theft and kill the session.
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { refreshToken, setTokens } = useAuthStore.getState();
  if (!refreshToken) return null;
  try {
    // Plain axios (no interceptors) so a failing refresh can't recurse.
    const res = await axios.post<{ data: AuthSession }>(`${baseURL}/auth/refresh`, { refreshToken });
    const { accessToken, refreshToken: rotated } = res.data.data;
    setTokens(accessToken, rotated);
    return accessToken;
  } catch {
    return null;
  }
}

function forceLogout() {
  useAuthStore.getState().clear();
  queryClient.clear();
}

http.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthCall = original?.url?.startsWith('/auth/');

    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      refreshInFlight ??= refreshAccessToken().finally(() => {
        refreshInFlight = null;
      });
      const token = await refreshInFlight;
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return http(original);
      }
      forceLogout();
    }
    return Promise.reject(error);
  },
);
