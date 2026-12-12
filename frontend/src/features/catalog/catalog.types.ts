export type CopyStatus =
  | 'AVAILABLE'
  | 'BORROWED'
  | 'RESERVED'
  | 'DAMAGED'
  | 'LOST'
  | 'MAINTENANCE';

export interface AuthorSummary {
  id: string;
  name: string;
  bio?: string | null;
}

export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  bookCount?: number;
  availableCopies?: number;
}

export interface CopyAvailabilityItem {
  id: string;
  copyCode: string;
  status: CopyStatus;
  conditionNotes?: string | null;
  acquiredAt: string;
}

export interface AvailabilitySummary {
  totalCopies: number;
  availableCopies: number;
  borrowedCopies: number;
  reservedCopies: number;
  isAvailable: boolean;
}

export interface CatalogBookItem {
  id: string;
  title: string;
  subtitle?: string | null;
  isbn?: string | null;
  description?: string | null;
  publisher?: string | null;
  publishedYear?: number | null;
  language: string;
  pageCount?: number | null;
  coverImageUrl?: string | null;
  isFeatured: boolean;
  createdAt: string;
  category: CategorySummary;
  authors: AuthorSummary[];
  copies?: CopyAvailabilityItem[];
  availability: AvailabilitySummary;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface CatalogBooksResponse {
  items: CatalogBookItem[];
  pagination: PaginationMeta;
}

export interface PublicLibraryStats {
  totalTitles: number;
  totalCopies: number;
  availableCopies: number;
  activeMembers: number;
  activeLoans: number;
}