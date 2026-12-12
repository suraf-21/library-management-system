import type {
  CatalogBookItem,
  CatalogBooksResponse,
  CategorySummary,
  PublicLibraryStats,
} from './catalog.types';

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || '/api';

async function parseEnvelope<T>(response: Response): Promise<T> {
  const payload = (await response.json()) as ApiEnvelope<T>;
  if (!response.ok || !payload.success || payload.data === undefined) {
    throw new Error(payload.error?.message || `Request failed with status ${response.status}`);
  }
  return payload.data;
}

export interface CatalogQueryParams {
  q?: string;
  categoryId?: string;
  categorySlug?: string;
  availableOnly?: boolean;
  featuredOnly?: boolean;
  page?: number;
  limit?: number;
}

export async function fetchCatalogBooks(params: CatalogQueryParams = {}): Promise<CatalogBooksResponse> {
  const searchParams = new URLSearchParams();
  if (params.q) searchParams.set('q', params.q);
  if (params.categoryId) searchParams.set('categoryId', params.categoryId);
  if (params.categorySlug) searchParams.set('categorySlug', params.categorySlug);
  if (params.availableOnly) searchParams.set('availableOnly', 'true');
  if (params.featuredOnly) searchParams.set('featuredOnly', 'true');
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));

  const queryString = searchParams.toString();
  const url = `${API_BASE_URL}/catalog/books${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  return parseEnvelope<CatalogBooksResponse>(response);
}

export async function fetchCatalogBookById(bookId: string): Promise<CatalogBookItem> {
  const response = await fetch(`${API_BASE_URL}/catalog/books/${encodeURIComponent(bookId)}`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  const data = await parseEnvelope<{ book: CatalogBookItem }>(response);
  return data.book;
}

export async function fetchCatalogCategories(): Promise<CategorySummary[]> {
  const response = await fetch(`${API_BASE_URL}/catalog/categories`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  const data = await parseEnvelope<{ categories: CategorySummary[] }>(response);
  return data.categories;
}

export async function fetchPublicLibraryStats(): Promise<PublicLibraryStats> {
  const response = await fetch(`${API_BASE_URL}/catalog/stats`, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });

  const data = await parseEnvelope<{ stats: PublicLibraryStats }>(response);
  return data.stats;
}