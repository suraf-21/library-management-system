export type FineStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'WAIVED';

export type NotificationChannel = 'EMAIL' | 'SMS' | 'IN_APP';
export type NotificationStatus = 'PENDING' | 'SENT' | 'FAILED' | 'READ';

export interface FineRecord {
  id: string;
  memberId: string;
  loanId: string | null;
  amount: number | string;
  paidAmount: number | string;
  status: FineStatus;
  reason: string | null;
  waivedReason: string | null;
  createdAt: string;
  member: {
    id: string;
    memberCode: string;
    user: {
      id: string;
      fullName: string;
      email: string;
    };
  };
  loan?: {
    id: string;
    dueDate: string;
    returnedAt: string | null;
    bookCopy: {
      copyCode: string;
      book: {
        id: string;
        title: string;
      };
    };
  } | null;
}

export interface NotificationItem {
  id: string;
  recipientUserId: string;
  channel: NotificationChannel;
  subject: string;
  message: string;
  status: NotificationStatus;
  sentAt: string | null;
  readAt: string | null;
  createdAt: string;
  recipientUser?: {
    id: string;
    fullName: string;
    email: string;
    role: string;
  };
}

export interface ReportSummary {
  generatedAt: string;
  kpis: {
    totalBooks: number;
    totalCopies: number;
    availableCopies: number;
    activeLoansCount: number;
    overdueLoansCount: number;
    openReservationsCount: number;
    outstandingFineBalance: number;
    notificationsCount: number;
  };
  overdueLoans: Array<{
    id: string;
    dueDate: string;
    daysOverdue: number;
    member: {
      id: string;
      memberCode: string;
      user: { fullName: string; email: string };
    };
    bookCopy: {
      copyCode: string;
      book: { id: string; title: string };
    };
  }>;
  recentAuditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string | null;
    createdAt: string;
    actor: { fullName: string; email: string; role: string } | null;
  }>;
}