import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search } from 'lucide-react';
import { fetchCatalogBooks, fetchCatalogCategories } from '@/features/catalog/catalog.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export function ExploreBooksPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQ = searchParams.get('q') ?? '';
  const initialCategorySlug = searchParams.get('categorySlug') ?? '';
  const initialAvailableOnly = searchParams.get('availableOnly') === 'true';
  const initialFeaturedOnly = searchParams.get('featuredOnly') === 'true';
  const initialPage = Number(searchParams.get('page') || '1') || 1;

  const [draftSearch, setDraftSearch] = useState(initialQ);

  useEffect(() => {
    setDraftSearch(initialQ);
  }, [initialQ]);

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: fetchCatalogCategories,
  });

  const booksQuery = useQuery({
    queryKey: [
      'catalog',
      'explore',
      {
        q: initialQ,
        categorySlug: initialCategorySlug,
        availableOnly: initialAvailableOnly,
        featuredOnly: initialFeaturedOnly,
        page: initialPage,
      },
    ],
    queryFn: () =>
      fetchCatalogBooks({
        q: initialQ || undefined,
        categorySlug: initialCategorySlug || undefined,
        availableOnly: initialAvailableOnly,
        featuredOnly: initialFeaturedOnly,
        page: initialPage,
        limit: 8,
      }),
  });

  const updateParams = (updates: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateParams({ q: draftSearch.trim() || undefined, page: '1' });
  };

  const pagination = booksQuery.data?.pagination;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#0F2342]">Explore Books</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Search titles, filter by subject category or copy availability, and inspect book details.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <Card className="mb-8">
        <CardContent className="space-y-4 pt-6">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
              <Input
                type="search"
                value={draftSearch}
                onChange={(e) => setDraftSearch(e.target.value)}
                placeholder="Search title, subtitle, author, or ISBN..."
                className="pl-10"
              />
            </div>
            <Button type="submit">Apply Search</Button>
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by category"
              value={initialCategorySlug}
              onChange={(e) =>
                updateParams({ categorySlug: e.target.value || undefined, page: '1' })
              }
              className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342] focus-visible:border-[#2563EB] focus-visible:outline-none"
            >
              <option value="">All Categories</option>
              {(categoriesQuery.data ?? []).map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F2342]">
              <input
                type="checkbox"
                checked={initialAvailableOnly}
                onChange={(e) =>
                  updateParams({
                    availableOnly: e.target.checked ? 'true' : undefined,
                    page: '1',
                  })
                }
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB]"
              />
              Available copies only
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F2342]">
              <input
                type="checkbox"
                checked={initialFeaturedOnly}
                onChange={(e) =>
                  updateParams({
                    featuredOnly: e.target.checked ? 'true' : undefined,
                    page: '1',
                  })
                }
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#2563EB]"
              />
              Featured only
            </label>

            {(initialQ || initialCategorySlug || initialAvailableOnly || initialFeaturedOnly) && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDraftSearch('');
                  setSearchParams({});
                }}
              >
                Reset filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {booksQuery.isLoading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
          ))}
        </div>
      )}

      {booksQuery.error && (
        <Card className="border-[#FCA5A5]">
          <CardContent className="py-6 text-sm text-[#991B1B]">
            {(booksQuery.error as Error).message}
          </CardContent>
        </Card>
      )}

      {booksQuery.data && booksQuery.data.items.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-[#475569]">
            No books matched your search or filter criteria.
          </CardContent>
        </Card>
      )}

      {booksQuery.data && booksQuery.data.items.length > 0 && (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {booksQuery.data.items.map((book) => (
              <Card key={book.id} className="flex flex-col justify-between">
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#2563EB]">
                        {book.category.name}
                      </span>
                      <Badge variant={book.availability.isAvailable ? 'success' : 'warning'}>
                        {book.availability.isAvailable ? 'Available' : 'Unavailable'}
                      </Badge>
                    </div>
                    <CardTitle className="line-clamp-2 text-base">{book.title}</CardTitle>
                    <CardDescription className="line-clamp-1">
                      {book.authors.map((a) => a.name).join(', ') || 'Unknown Author'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-[#475569]">
                    <p>
                      Copies: <strong className="text-[#0F2342]">{book.availability.availableCopies}</strong>{' '}
                      available of {book.availability.totalCopies} total
                    </p>
                    {book.isbn && <p className="font-mono text-[11px]">ISBN: {book.isbn}</p>}
                  </CardContent>
                </div>

                <CardContent className="pt-2">
                  <Link to={`/books/${book.id}`}>
                    <Button type="button" variant="outline" size="sm" className="w-full justify-between">
                      Inspect Copies
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-between">
              <p className="text-xs text-[#475569]">
                Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} books)
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => updateParams({ page: String(pagination.page - 1) })}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => updateParams({ page: String(pagination.page + 1) })}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}