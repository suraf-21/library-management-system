export interface HealthPayload {
  service: string;
  status: string;
  database: string;
  timestamp: string;
  seedSummary: {
    books: number;
    copies: number;
    members: number;
  };
}

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

export async function fetchHealthStatus(): Promise<HealthPayload> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  });

  const payload = (await response.json()) as ApiEnvelope<HealthPayload>;

  if (!response.ok || !payload.success || !payload.data) {
    throw new Error(payload.error?.message || `Health check failed with status ${response.status}`);
  }

  return payload.data;
}