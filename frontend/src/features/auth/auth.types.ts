export type UserRole = 'ADMIN' | 'LIBRARIAN' | 'MEMBER';

export type MembershipStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export interface MemberSummary {
  id: string;
  memberCode: string;
  phone?: string | null;
  address?: string | null;
  membershipStatus: MembershipStatus;
  maxActiveLoans?: number | null;
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  member: MemberSummary | null;
}