import type { PaginationMeta } from '@/features/management/management.types';
import type {
  CirculationLoanItem,
  CirculationReservationItem,
  LoanStatus,
  ReservationStatus,
} from './circulation.types';

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
    ...init,
  });

  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.error?.message || `Request failed with status ${response.status}`);
  }
  return payload.data;
}

export async function fetchLoans(params: {
  status?: LoanStatus;
  memberId?: string;
  q?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: CirculationLoanItem[]; pagination: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.memberId) sp.set('memberId', params.memberId);
  if (params.q) sp.set('q', params.q);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return requestJson<{ items: CirculationLoanItem[]; pagination: PaginationMeta }>(
    `/loans${qs ? `?${qs}` : ''}`,
  );
}

export async function checkoutLoanRequest(input: {
  memberId: string;
  copyCode: string;
}): Promise<CirculationLoanItem> {
  const data = await requestJson<{ loan: CirculationLoanItem }>('/loans/checkout', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.loan;
}

export async function renewLoanRequest(loanId: string): Promise<CirculationLoanItem> {
  const data = await requestJson<{ loan: CirculationLoanItem }>(
    `/loans/${encodeURIComponent(loanId)}/renew`,
    { method: 'POST' },
  );
  return data.loan;
}

export async function returnLoanRequest(
  loanId: string,
  input: { conditionNotes?: string; markDamaged?: boolean } = {},
): Promise<{
  copyStatus: string;
  wasOverdue: boolean;
  promotedReservationId: string | null;
}> {
  return requestJson(`/loans/${encodeURIComponent(loanId)}/return`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchReservations(params: {
  status?: ReservationStatus;
  bookId?: string;
  memberId?: string;
}): Promise<CirculationReservationItem[]> {
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.bookId) sp.set('bookId', params.bookId);
  if (params.memberId) sp.set('memberId', params.memberId);
  const qs = sp.toString();
  const data = await requestJson<{ reservations: CirculationReservationItem[] }>(
    `/reservations${qs ? `?${qs}` : ''}`,
  );
  return data.reservations;
}

export async function createReservationRequest(input: {
  bookId: string;
  memberId?: string;
}): Promise<CirculationReservationItem> {
  const data = await requestJson<{ reservation: CirculationReservationItem }>('/reservations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.reservation;
}

export async function cancelReservationRequest(reservationId: string): Promise<void> {
  await requestJson(`/reservations/${encodeURIComponent(reservationId)}/cancel`, {
    method: 'POST',
  });
}