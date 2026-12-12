import type { AuthUser } from './auth.types';
import type { LoginFormValues, RegisterFormValues } from './auth.schemas';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

async function parseApiResponse<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.error?.message || `Request failed with status ${response.status}`);
  }
  return payload.data;
}

export async function loginRequest(values: LoginFormValues): Promise<AuthUser> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values),
  });
  const data = await parseApiResponse<{ user: AuthUser }>(res);
  return data.user;
}

export async function registerRequest(values: RegisterFormValues): Promise<AuthUser> {
  const res = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(values),
  });
  const data = await parseApiResponse<{ user: AuthUser }>(res);
  return data.user;
}

export async function logoutRequest(): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  });
  await parseApiResponse<{ message: string }>(res);
}

export async function fetchCurrentUserRequest(): Promise<AuthUser | null> {
  const res = await fetch(`${API_BASE_URL}/auth/me`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  if (res.status === 401) {
    return null;
  }

  const data = await parseApiResponse<{ user: AuthUser }>(res);
  return data.user;
}