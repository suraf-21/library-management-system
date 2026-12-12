import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, BookmarkPlus, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { fetchCatalogBookById } from '@/features/catalog/catalog.api';
import type { CopyStatus } from '@/features/catalog/catalog.types';
import { createReservationRequest } from '@/features/circulation/circulation.api';
import { useAuth } from '@/features/auth/auth.context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

function copyStatusBadgeVariant(status: CopyStatus) {
  switch (status) {
    case 'AVAILABLE':
      return 'success' as const;
    case 'BORROWED':
    case 'RESERVED':
      return 'warning' as const;
    case 'DAMAGED':
    case 'LOST':
      return 'danger' as const;
    default:
      return 'default' as const;
  }
}

export function BookDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [resMessage, setResMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const bookQuery = useQuery({
    queryKey: ['catalog', 'book', id],
    queryFn: () => fetchCatalogBookById(id!),
    enabled: Boolean(id),
  });

  const reserveMutation = useMutation({
    mutationFn: () => createReservationRequest({ bookId: id! }),
    onSuccess: (created) => {
      setResMessage({
        type: 'success',
        text: `Reservation placed! You are #${created.queuePosition ?? 1} in queue.`,
      });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'book', id] });
      void queryClient.invalidateQueries({ queryKey: ['circulation'] });
    },
    onError: (err: Error) => {
      setResMessage({ type: 'error', text: err.message });
    },
  });

  if (bookQuery.isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="h-80 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
      </div>
    );
  }

  if (bookQuery.error || !bookQuery.data) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Card className="border-[#FCA5A5]">
          <CardHeader>
            <CardTitle className="text-[#991B1B]">Book Not Found</CardTitle>
            <CardDescription>
              {(bookQuery.error as Error | undefined)?.message ||
                'This book could not be found in the catalog.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/books">
              <Button type="button" variant="outline">
                <ArrowLeft className="h-4 w-4" />
                Back to Explore Books
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const book = bookQuery.data;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <Link
          to="/books"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F2342]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant="info">{book.category.name}</Badge>
              <Badge variant={book.availability.isAvailable ? 'success' : 'warning'}>
                {book.availability.availableCopies} of {book.availability.totalCopies} Copies
                Available
              </Badge>
            </div>
            <CardTitle className="pt-2 text-2xl sm:text-3xl">{book.title}</CardTitle>
            {book.subtitle && <CardDescription className="text-base">{book.subtitle}</CardDescription>}
            <p className="pt-1 text-sm font-medium text-[#0F2342]">
              By {book.authors.map((a) => a.name).join(', ') || 'Unknown Author'}
            </p>
          </CardHeader>

          <CardContent className="space-y-6">
            {book.description && (
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Synopsis
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#334155]">{book.description}</p>
              </div>
            )}

            <dl className="grid grid-cols-2 gap-4 rounded-lg border border-[#E2E8F0] bg-[#FAF8F5] p-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-[#64748B]">ISBN</dt>
                <dd className="mt-0.5 font-mono text-xs font-medium text-[#0F2342]">
                  {book.isbn || 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Publisher</dt>
                <dd className="mt-0.5 font-medium text-[#0F2342]">{book.publisher || 'N/A'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Published Year</dt>
                <dd className="mt-0.5 font-medium text-[#0F2342]">
                  {book.publishedYear || 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Language</dt>
                <dd className="mt-0.5 font-medium text-[#0F2342]">{book.language}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#64748B]">Page Count</dt>
                <dd className="mt-0.5 font-medium text-[#0F2342]">
                  {book.pageCount ? `${book.pageCount} pages` : 'N/A'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
              Physical Copies
            </CardTitle>
            <CardDescription>Individual shelf items tracked by copy code.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(book.copies ?? []).length === 0 ? (
              <p className="text-sm text-[#475569]">No physical copies registered yet.</p>
            ) : (
              (book.copies ?? []).map((copy) => (
                <div
                  key={copy.id}
                  className="flex items-start justify-between gap-2 rounded-md border border-[#E2E8F0] bg-[#FAF8F5] p-3"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-[#0F2342]">{copy.copyCode}</p>
                    {copy.conditionNotes && (
                      <p className="mt-0.5 text-xs text-[#475569]">{copy.conditionNotes}</p>
                    )}
                  </div>
                  <Badge variant={copyStatusBadgeVariant(copy.status)}>{copy.status}</Badge>
                </div>
              ))
            )}

            {resMessage && (
              <div
                role="status"
                className={`rounded-md border px-3 py-2 text-xs ${
                  resMessage.type === 'success'
                    ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
                    : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
                }`}
              >
                {resMessage.text}
              </div>
            )}

            <div className="border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
              {book.availability.isAvailable ? (
                <p className="flex items-center gap-1.5 text-[#166534]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Copies are available at the circulation desk.
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-[#92400E]">
                  <Clock className="h-4 w-4 shrink-0" />
                  No copies free right now—join the reservation queue.
                </p>
              )}

              <div className="mt-3 space-y-2">
                {user ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="accent"
                    className="w-full"
                    disabled={reserveMutation.isPending}
                    onClick={() => reserveMutation.mutate()}
                  >
                    <BookmarkPlus className="h-4 w-4" />
                    {reserveMutation.isPending ? 'Reserving...' : 'Reserve Book'}
                  </Button>
                ) : (
                  <Link to="/login" state={{ from: `/books/${book.id}` }}>
                    <Button type="button" size="sm" className="w-full">
                      Sign In to Reserve
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}