import type { CopyStatus } from '@/features/catalog/catalog.types';
import type { MembershipStatus, UserRole } from '@/features/auth/auth.types';

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ManagedCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  bookCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ManagedAuthor {
  id: string;
  name: string;
  bio: string | null;
  bookCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ManagedBook {
  id: string;
  title: string;
  subtitle: string | null;
  isbn: string | null;
  description: string | null;
  publisher: string | null;
  publishedYear: number | null;
  language: string;
  pageCount: number | null;
  coverImageUrl: string | null;
  isFeatured: boolean;
  isArchived: boolean;
  categoryId: string;
  category: { id: string; name: string; slug: string };
  authors: { id: string; name: string }[];
  availability: {
    totalCopies: number;
    availableCopies: number;
    borrowedCopies: number;
  };
}

export interface ManagedBookCopy {
  id: string;
  bookId: string;
  copyCode: string;
  status: CopyStatus;
  conditionNotes: string | null;
  acquiredAt: string;
  book: {
    id: string;
    title: string;
    isbn: string | null;
    isArchived: boolean;
  };
  activeLoan: {
    id: string;
    dueDate: string;
    member: {
      id: string;
      memberCode: string;
      user: { fullName: string };
    };
  } | null;
}

export interface ManagedMember {
  id: string;
  userId: string;
  memberCode: string;
  phone: string | null;
  address: string | null;
  membershipStatus: MembershipStatus;
  maxActiveLoans: number | null;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    isActive: boolean;
  };
  activeLoansCount: number;
  outstandingFineBalance: number;
}

export interface ManagedUserAccount {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  member: {
    id: string;
    memberCode: string;
    membershipStatus: MembershipStatus;
  } | null;
}