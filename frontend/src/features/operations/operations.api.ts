import type { PaginationMeta } from '@/features/management/management.types';
import type {
  FineRecord,
  FineStatus,
  NotificationChannel,
  NotificationItem,
  NotificationStatus,
  ReportSummary,
} from './operations.types';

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

export async function fetchFines(params: {
  status?: FineStatus;
  memberId?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: FineRecord[]; pagination: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.memberId) sp.set('memberId', params.memberId);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return requestJson<{ items: FineRecord[]; pagination: PaginationMeta }>(
    `/fines${qs ? `?${qs}` : ''}`,
  );
}

export async function assessLoanFineRequest(input: {
  loanId: string;
  dailyRate?: number;
  reason?: string;
}): Promise<FineRecord> {
  const data = await requestJson<{ fine: FineRecord }>('/fines/assess', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.fine;
}

export async function payFineRequest(
  fineId: string,
  input: { amount: number; paymentMethod?: string; notes?: string },
): Promise<FineRecord> {
  const data = await requestJson<{ fine: FineRecord }>(
    `/fines/${encodeURIComponent(fineId)}/pay`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return data.fine;
}

export async function waiveFineRequest(
  fineId: string,
  input: { reason: string },
): Promise<FineRecord> {
  const data = await requestJson<{ fine: FineRecord }>(
    `/fines/${encodeURIComponent(fineId)}/waive`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  );
  return data.fine;
}

export async function fetchNotifications(params: {
  status?: NotificationStatus;
  channel?: NotificationChannel;
  limit?: number;
}): Promise<NotificationItem[]> {
  const sp = new URLSearchParams();
  if (params.status) sp.set('status', params.status);
  if (params.channel) sp.set('channel', params.channel);
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const data = await requestJson<{ notifications: NotificationItem[] }>(
    `/notifications${qs ? `?${qs}` : ''}`,
  );
  return data.notifications;
}

export async function sendNotificationRequest(input: {
  recipientUserId: string;
  channel: NotificationChannel;
  subject: string;
  message: string;
}): Promise<NotificationItem> {
  const data = await requestJson<{ notification: NotificationItem }>('/notifications/send', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.notification;
}

export async function markNotificationReadRequest(notificationId: string): Promise<NotificationItem> {
  const data = await requestJson<{ notification: NotificationItem }>(
    `/notifications/${encodeURIComponent(notificationId)}/read`,
    { method: 'POST' },
  );
  return data.notification;
}

export async function fetchReportsSummary(): Promise<ReportSummary> {
  const data = await requestJson<{ report: ReportSummary }>('/reports/summary');
  return data.report;
}