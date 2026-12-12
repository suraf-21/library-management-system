export type LoanStatus = 'ACTIVE' | 'RETURNED' | 'LOST';

export type ReservationStatus =
  | 'PENDING'
  | 'READY_FOR_PICKUP'
  | 'FULFILLED'
  | 'CANCELLED'
  | 'EXPIRED';

export interface CirculationLoanItem {
  id: string;
  memberId: string;
  bookCopyId: string;
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  status: LoanStatus;
  renewalCount: number;
  isOverdue: boolean;
  daysOverdue: number;
  member: {
    id: string;
    memberCode: string;
    membershipStatus: string;
    user: {
      id: string;
      fullName: string;
      email: string;
    };
  };
  bookCopy: {
    id: string;
    copyCode: string;
    status: string;
    book: {
      id: string;
      title: string;
      isbn: string | null;
      coverImageUrl: string | null;
    };
  };
}

export interface CirculationReservationItem {
  id: string;
  bookId: string;
  memberId: string;
  createdAt: string;
  expiresAt: string | null;
  status: ReservationStatus;
  queuePosition: number | null;
  book: {
    id: string;
    title: string;
    isbn: string | null;
    coverImageUrl: string | null;
  };
  member: {
    id: string;
    memberCode: string;
    membershipStatus: string;
    user: {
      id: string;
      fullName: string;
      email: string;
    };
  };
}