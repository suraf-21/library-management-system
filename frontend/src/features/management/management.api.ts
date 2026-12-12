import type { CopyStatus } from '@/features/catalog/catalog.types';
import type { MembershipStatus, UserRole } from '@/features/auth/auth.types';
import type {
  ManagedAuthor,
  ManagedBook,
  ManagedBookCopy,
  ManagedCategory,
  ManagedMember,
  ManagedUserAccount,
  PaginationMeta,
} from './management.types';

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
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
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

// Categories
export async function fetchManagedCategories(): Promise<ManagedCategory[]> {
  const data = await requestJson<{ categories: ManagedCategory[] }>('/categories');
  return data.categories;
}

export async function createManagedCategory(input: {
  name: string;
  slug?: string;
  description?: string;
}): Promise<ManagedCategory> {
  const data = await requestJson<{ category: ManagedCategory }>('/categories', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.category;
}

export async function deleteManagedCategory(id: string): Promise<void> {
  await requestJson<{ message: string }>(`/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Authors
export async function fetchManagedAuthors(q?: string): Promise<ManagedAuthor[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : '';
  const data = await requestJson<{ authors: ManagedAuthor[] }>(`/authors${qs}`);
  return data.authors;
}

export async function createManagedAuthor(input: {
  name: string;
  bio?: string;
}): Promise<ManagedAuthor> {
  const data = await requestJson<{ author: ManagedAuthor }>('/authors', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.author;
}

export async function deleteManagedAuthor(id: string): Promise<void> {
  await requestJson<{ message: string }>(`/authors/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Books
export async function fetchManagedBooks(params: {
  q?: string;
  categoryId?: string;
  includeArchived?: boolean;
  page?: number;
  limit?: number;
}): Promise<{ items: ManagedBook[]; pagination: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.categoryId) sp.set('categoryId', params.categoryId);
  if (params.includeArchived) sp.set('includeArchived', 'true');
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return requestJson<{ items: ManagedBook[]; pagination: PaginationMeta }>(
    `/books${qs ? `?${qs}` : ''}`,
  );
}

export async function createManagedBook(input: {
  title: string;
  subtitle?: string;
  isbn?: string;
  description?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  pageCount?: number;
  isFeatured?: boolean;
  categoryId: string;
  authorIds: string[];
}): Promise<ManagedBook> {
  const data = await requestJson<{ book: ManagedBook }>('/books', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.book;
}

export async function updateManagedBook(
  id: string,
  input: Partial<{
    title: string;
    subtitle: string;
    isbn: string;
    description: string;
    publisher: string;
    publishedYear: number;
    isFeatured: boolean;
    isArchived: boolean;
    categoryId: string;
    authorIds: string[];
  }>,
): Promise<ManagedBook> {
  const data = await requestJson<{ book: ManagedBook }>(`/books/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.book;
}

export async function archiveManagedBook(id: string): Promise<void> {
  await requestJson<{ book: ManagedBook }>(`/books/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function uploadBookCoverFile(bookId: string, file: File): Promise<string> {
  const formData = new FormData();
  formData.append('cover', file);
  const data = await requestJson<{ coverImageUrl: string }>(
    `/books/${encodeURIComponent(bookId)}/cover`,
    {
      method: 'POST',
      body: formData,
    },
  );
  return data.coverImageUrl;
}

// Physical Book Copies
export async function fetchManagedCopies(params: {
  q?: string;
  bookId?: string;
  status?: CopyStatus;
  page?: number;
  limit?: number;
}): Promise<{ items: ManagedBookCopy[]; pagination: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.bookId) sp.set('bookId', params.bookId);
  if (params.status) sp.set('status', params.status);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return requestJson<{ items: ManagedBookCopy[]; pagination: PaginationMeta }>(
    `/copies${qs ? `?${qs}` : ''}`,
  );
}

export async function createManagedCopy(input: {
  bookId: string;
  copyCode: string;
  status?: 'AVAILABLE' | 'DAMAGED' | 'MAINTENANCE';
  conditionNotes?: string;
}): Promise<ManagedBookCopy> {
  const data = await requestJson<{ copy: ManagedBookCopy }>('/copies', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.copy;
}

export async function updateManagedCopy(
  id: string,
  input: {
    status?: CopyStatus;
    conditionNotes?: string;
  },
): Promise<ManagedBookCopy> {
  const data = await requestJson<{ copy: ManagedBookCopy }>(`/copies/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.copy;
}

// Members
export async function fetchManagedMembers(params: {
  q?: string;
  status?: MembershipStatus;
  page?: number;
  limit?: number;
}): Promise<{ items: ManagedMember[]; pagination: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.status) sp.set('status', params.status);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  return requestJson<{ items: ManagedMember[]; pagination: PaginationMeta }>(
    `/members${qs ? `?${qs}` : ''}`,
  );
}

export async function createManagedMember(input: {
  fullName: string;
  email: string;
  password?: string;
  phone?: string;
  address?: string;
  maxActiveLoans?: number;
}): Promise<ManagedMember> {
  const data = await requestJson<{ member: ManagedMember }>('/members', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return data.member;
}

export async function updateManagedMember(
  id: string,
  input: Partial<{
    fullName: string;
    phone: string;
    address: string;
    membershipStatus: MembershipStatus;
    maxActiveLoans: number | null;
  }>,
): Promise<ManagedMember> {
  const data = await requestJson<{ member: ManagedMember }>(`/members/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.member;
}

// Staff & User Accounts (ADMIN)
export async function fetchManagedUsers(): Promise<ManagedUserAccount[]> {
  const data = await requestJson<{ users: ManagedUserAccount[] }>('/users');
  return data.users;
}

export async function updateManagedUserAccess(
  id: string,
  input: { role?: UserRole; isActive?: boolean },
): Promise<ManagedUserAccount> {
  const data = await requestJson<{ user: ManagedUserAccount }>(`/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  return data.user;
}