import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookMarked, Layers, Search, ShieldCheck, Sparkles } from 'lucide-react';
import {
  fetchCatalogBooks,
  fetchCatalogCategories,
  fetchPublicLibraryStats,
} from '@/features/catalog/catalog.api';
import type { CatalogBookItem } from '@/features/catalog/catalog.types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

function BookCard({ book }: { book: CatalogBookItem }) {
  const authorNames = book.authors.map((a) => a.name).join(', ') || 'Unknown Author';

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <div className="flex h-40 items-center justify-between border-b border-[#E2E8F0] bg-[#F1F3F6] px-5 py-4">
          {book.coverImageUrl ? (
            <img
              src={book.coverImageUrl}
              alt={book.title}
              className="h-full w-24 rounded-xs object-cover shadow-xs"
            />
          ) : (
            <div className="flex h-28 w-20 flex-col justify-between rounded-xs border border-[#CBD5E1] bg-white p-2.5 text-[#0F2342] shadow-xs">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#2563EB]">
                {book.category.name.slice(0, 12)}
              </span>
              <span className="line-clamp-3 text-xs font-bold leading-tight">{book.title}</span>
            </div>
          )}

          <div className="flex flex-col items-end gap-2">
            <Badge variant={book.availability.isAvailable ? 'success' : 'warning'}>
              {book.availability.isAvailable
                ? `${book.availability.availableCopies} Available`
                : 'Checked Out'}
            </Badge>
            <span className="text-xs text-[#64748B]">
              {book.availability.availableCopies}/{book.availability.totalCopies} copies free
            </span>
          </div>
        </div>

        <CardHeader className="pb-3">
          <div className="text-xs font-medium text-[#2563EB]">{book.category.name}</div>
          <CardTitle className="line-clamp-2 text-base">{book.title}</CardTitle>
          <CardDescription className="line-clamp-1">{authorNames}</CardDescription>
        </CardHeader>
      </div>

      <CardContent className="pt-0">
        {book.description && (
          <p className="mb-4 line-clamp-2 text-xs leading-relaxed text-[#475569]">
            {book.description}
          </p>
        )}
        <Link to={`/books/${book.id}`}>
          <Button type="button" variant="outline" size="sm" className="w-full justify-between">
            View Details &amp; Copies
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');

  const featuredQuery = useQuery({
    queryKey: ['catalog', 'featured'],
    queryFn: () => fetchCatalogBooks({ featuredOnly: true, limit: 4 }),
  });

  const recentQuery = useQuery({
    queryKey: ['catalog', 'recent'],
    queryFn: () => fetchCatalogBooks({ page: 1, limit: 4 }),
  });

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: fetchCatalogCategories,
  });

  const statsQuery = useQuery({
    queryKey: ['catalog', 'stats'],
    queryFn: fetchPublicLibraryStats,
  });

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    navigate(trimmed ? `/books?q=${encodeURIComponent(trimmed)}` : '/books');
  };

  return (
    <div>
      {/* 2. Hero Section with Library Introduction + 3. Book Search Bar */}
      <section className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFF6FF] px-3 py-1 text-xs font-semibold text-[#2563EB]">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Reading &amp; Real-Time Copy Availability
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#0F2342] sm:text-5xl">
              Discover books, check shelf copies, and read with confidence.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#475569] sm:text-lg">
              LibraCore connects readers with physical and curated library collections through live
              copy tracking, clear borrowing rules, and effortless reservations.
            </p>

            {/* 3. Book Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                <Input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by book title, author, or ISBN..."
                  aria-label="Search books by title, author, or ISBN"
                  className="h-11 pl-10"
                />
              </div>
              <Button type="submit" size="lg" variant="accent">
                Search Catalog
              </Button>
            </form>
          </div>
        </div>
      </section>

      {/* 4. Featured Books */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F2342]">Featured Books</h2>
            <p className="text-sm text-[#475569]">
              Highlighted titles selected across our core collections.
            </p>
          </div>
          <Link to="/books?featuredOnly=true" className="text-sm font-medium text-[#2563EB] hover:underline">
            View all
          </Link>
        </div>

        {featuredQuery.isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {(featuredQuery.data?.items ?? []).map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        )}
      </section>

      {/* 5. Recently Added Books */}
      <section className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F2342]">Recently Added</h2>
              <p className="text-sm text-[#475569]">
                Fresh additions cataloged for browsing and borrowing.
              </p>
            </div>
            <Link to="/books" className="text-sm font-medium text-[#2563EB] hover:underline">
              Explore full catalog
            </Link>
          </div>

          {recentQuery.isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-72 animate-pulse rounded-lg border border-[#E2E8F0] bg-[#FAF8F5]" />
              ))}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {(recentQuery.data?.items ?? []).map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. Browse Categories */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-[#0F2342]">Browse Categories</h2>
            <p className="text-sm text-[#475569]">
              Jump directly into a subject area and see available copies.
            </p>
          </div>
          <Link to="/categories" className="text-sm font-medium text-[#2563EB] hover:underline">
            All categories
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(categoriesQuery.data ?? []).map((category) => (
            <Link key={category.id} to={`/books?categorySlug=${encodeURIComponent(category.slug)}`}>
              <Card className="h-full transition-colors hover:border-[#2563EB]">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{category.name}</CardTitle>
                    <Badge variant="default">{category.bookCount ?? 0} titles</Badge>
                  </div>
                  <CardDescription className="line-clamp-2">
                    {category.description || 'Explore books in this category.'}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. How the Library Works */}
      <section className="border-y border-[#E2E8F0] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-[#0F2342]">How LibraCore Works</h2>
          <p className="mt-1 text-sm text-[#475569]">
            A straightforward three-step experience for readers and library staff.
          </p>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Search className="h-5 w-5 text-[#2563EB]" />
                <CardTitle className="pt-2 text-base">1. Search &amp; Inspect Copies</CardTitle>
                <CardDescription>
                  Find books by title, author, or ISBN and see exact physical copy availability
                  before visiting.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <BookMarked className="h-5 w-5 text-[#2563EB]" />
                <CardTitle className="pt-2 text-base">2. Borrow or Reserve</CardTitle>
                <CardDescription>
                  Create a member account to borrow available copies or join the reservation queue
                  for high-demand titles.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <ShieldCheck className="h-5 w-5 text-[#2563EB]" />
                <CardTitle className="pt-2 text-base">3. Track Due Dates &amp; Returns</CardTitle>
                <CardDescription>
                  Keep track of active loans, return dates, and account status inside your Member
                  Portal.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* 8. Library Statistics */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-xl border border-[#E2E8F0] bg-white p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Catalog Titles
            </p>
            <p className="mt-1 text-3xl font-bold text-[#0F2342]">
              {statsQuery.data?.totalTitles ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Physical Copies
            </p>
            <p className="mt-1 text-3xl font-bold text-[#0F2342]">
              {statsQuery.data?.totalCopies ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Copies Available Now
            </p>
            <p className="mt-1 text-3xl font-bold text-[#166534]">
              {statsQuery.data?.availableCopies ?? '—'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
              Active Members
            </p>
            <p className="mt-1 text-3xl font-bold text-[#2563EB]">
              {statsQuery.data?.activeMembers ?? '—'}
            </p>
          </div>
        </div>
      </section>

      {/* 9. About the Library */}
      <section className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              <Layers className="h-4 w-4" />
              About LibraCore
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0F2342]">
              Built for accuracy at the circulation desk and clarity for every reader.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#475569]">
              Every physical copy in LibraCore has its own unique identifier and condition record.
              Whether you are browsing literature, researching engineering systems, or managing
              daily returns, the catalog reflects true shelf availability.
            </p>
            <div className="mt-5">
              <Link to="/about">
                <Button type="button" variant="outline">
                  Learn More About Us
                </Button>
              </Link>
            </div>
          </div>

          {/* 10. Call-to-Action Section */}
          <Card className="bg-[#0F2342] text-white">
            <CardHeader>
              <CardTitle className="text-xl text-white">Ready to start reading?</CardTitle>
              <CardDescription className="text-slate-300">
                Register for a free member account or sign in to view your active loans and
                reservations.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Link to="/register">
                <Button type="button" variant="accent">
                  Create Member Account
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  type="button"
                  variant="outline"
                  className="border-slate-500 bg-transparent text-white hover:bg-white/10"
                >
                  Sign In
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}