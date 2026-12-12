import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ImagePlus, Plus, Search, Star } from 'lucide-react';
import {
  archiveManagedBook,
  createManagedBook,
  fetchManagedAuthors,
  fetchManagedBooks,
  fetchManagedCategories,
  updateManagedBook,
  uploadBookCoverFile,
} from '@/features/management/management.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export function BooksManagementPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [page, setPage] = useState(1);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [isbn, setIsbn] = useState('');
  const [publisher, setPublisher] = useState('');
  const [publishedYear, setPublishedYear] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [selectedAuthorIds, setSelectedAuthorIds] = useState<string[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const booksQuery = useQuery({
    queryKey: ['managed', 'books', { search, categoryFilter, includeArchived, page }],
    queryFn: () =>
      fetchManagedBooks({
        q: search.trim() || undefined,
        categoryId: categoryFilter || undefined,
        includeArchived,
        page,
        limit: 10,
      }),
  });

  const categoriesQuery = useQuery({
    queryKey: ['managed', 'categories'],
    queryFn: fetchManagedCategories,
  });

  const authorsQuery = useQuery({
    queryKey: ['managed', 'authors', 'all'],
    queryFn: () => fetchManagedAuthors(),
  });

  const createMutation = useMutation({
    mutationFn: createManagedBook,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Book title created successfully.' });
      setShowCreateForm(false);
      setTitle('');
      setSubtitle('');
      setIsbn('');
      setPublisher('');
      setPublishedYear('');
      setDescription('');
      setSelectedAuthorIds([]);
      setIsFeatured(false);
      void queryClient.invalidateQueries({ queryKey: ['managed', 'books'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: (err: Error) => {
      setFeedback({ type: 'error', text: err.message });
    },
  });

  const archiveMutation = useMutation({
    mutationFn: archiveManagedBook,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Book archived from active circulation.' });
      void queryClient.invalidateQueries({ queryKey: ['managed', 'books'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: (err: Error) => {
      setFeedback({ type: 'error', text: err.message });
    },
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: ({ id, nextFeatured }: { id: string; nextFeatured: boolean }) =>
      updateManagedBook(id, { isFeatured: nextFeatured }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['managed', 'books'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: (err: Error) => {
      setFeedback({ type: 'error', text: err.message });
    },
  });

  const uploadCoverMutation = useMutation({
    mutationFn: ({ bookId, file }: { bookId: string; file: File }) =>
      uploadBookCoverFile(bookId, file),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Book cover image uploaded.' });
      void queryClient.invalidateQueries({ queryKey: ['managed', 'books'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: (err: Error) => {
      setFeedback({ type: 'error', text: err.message });
    },
  });

  const handleToggleAuthor = (authorId: string) => {
    setSelectedAuthorIds((prev) =>
      prev.includes(authorId) ? prev.filter((id) => id !== authorId) : [...prev, authorId],
    );
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!categoryId) {
      setFeedback({ type: 'error', text: 'Please select a category.' });
      return;
    }
    if (selectedAuthorIds.length === 0) {
      setFeedback({ type: 'error', text: 'Please select at least one author.' });
      return;
    }

    createMutation.mutate({
      title,
      subtitle: subtitle || undefined,
      isbn: isbn || undefined,
      publisher: publisher || undefined,
      publishedYear: publishedYear ? Number(publishedYear) : undefined,
      description: description || undefined,
      categoryId,
      authorIds: selectedAuthorIds,
      isFeatured,
    });
  };

  const handleFileChange = (bookId: string, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    uploadCoverMutation.mutate({ bookId, file });
    e.target.value = '';
  };

  const pagination = booksQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">Books Catalog</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Create bibliographic records, assign authors and categories, upload covers, and archive
            retired titles.
          </p>
        </div>
        <Button type="button" onClick={() => setShowCreateForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showCreateForm ? 'Close Form' : 'New Book Title'}
        </Button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-md border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-[#86EFAC] bg-[#F0FDF4] text-[#166534]'
              : 'border-[#FCA5A5] bg-[#FEF2F2] text-[#991B1B]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showCreateForm && (
        <Card className="border-[#CBD5E1]">
          <CardHeader>
            <CardTitle>Create Book Title</CardTitle>
            <CardDescription>
              Physical copies (e.g., LIB-010) are registered separately under Book Copies.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="book-title">Title *</Label>
                <Input
                  id="book-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Refactoring"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="book-subtitle">Subtitle</Label>
                <Input
                  id="book-subtitle"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Improving the Design of Existing Code"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="book-isbn">ISBN (10 or 13 digits, unique if provided)</Label>
                <Input
                  id="book-isbn"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  placeholder="9780134757599"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="book-category">Category *</Label>
                <select
                  id="book-category"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
                >
                  <option value="">Select category...</option>
                  {(categoriesQuery.data ?? []).map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="book-publisher">Publisher</Label>
                <Input
                  id="book-publisher"
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  placeholder="Addison-Wesley"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="book-year">Published Year</Label>
                <Input
                  id="book-year"
                  type="number"
                  min={1000}
                  max={2100}
                  value={publishedYear}
                  onChange={(e) => setPublishedYear(e.target.value)}
                  placeholder="2018"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Authors * (Select one or more)</Label>
                <div className="flex flex-wrap gap-2 rounded-md border border-[#E2E8F0] bg-[#FAF8F5] p-3">
                  {(authorsQuery.data ?? []).map((author) => {
                    const selected = selectedAuthorIds.includes(author.id);
                    return (
                      <button
                        key={author.id}
                        type="button"
                        onClick={() => handleToggleAuthor(author.id)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[#0F2342] text-white'
                            : 'border border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0F2342]'
                        }`}
                      >
                        {author.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="book-description">Synopsis / Description</Label>
                <textarea
                  id="book-description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F2342]"
                />
              </div>

              <div className="flex items-center justify-between sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#0F2342]">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1]"
                  />
                  Feature on public homepage
                </label>

                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Saving...' : 'Save Book Title'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Search & Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-6">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title, author, or ISBN..."
              className="pl-9"
            />
          </div>

          <select
            aria-label="Filter books by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
          >
            <option value="">All Categories</option>
            {(categoriesQuery.data ?? []).map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#334155]">
            <input
              type="checkbox"
              checked={includeArchived}
              onChange={(e) => {
                setIncludeArchived(e.target.checked);
                setPage(1);
              }}
              className="h-4 w-4 rounded border-[#CBD5E1]"
            />
            Show archived
          </label>
        </CardContent>
      </Card>

      {/* Books Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Book Title</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">ISBN</th>
                <th className="px-4 py-3">Copies</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {booksQuery.isLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#64748B]">
                    Loading book inventory...
                  </td>
                </tr>
              )}
              {(booksQuery.data?.items ?? []).map((book) => (
                <tr key={book.id} className="hover:bg-[#FAF8F5]">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      {book.coverImageUrl ? (
                        <img
                          src={book.coverImageUrl}
                          alt={book.title}
                          className="h-11 w-8 rounded-xs border border-[#E2E8F0] object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-8 shrink-0 items-center justify-center rounded-xs border border-[#CBD5E1] bg-[#F1F3F6] text-[10px] font-bold text-[#0F2342]">
                          BK
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-[#0F2342]">{book.title}</p>
                        <p className="text-xs text-[#64748B]">
                          {book.authors.map((a) => a.name).join(', ')}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-[#334155]">{book.category.name}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#475569]">
                    {book.isbn || '—'}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge variant={book.availability.availableCopies > 0 ? 'success' : 'warning'}>
                      {book.availability.availableCopies}/{book.availability.totalCopies} free
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      {book.isArchived ? (
                        <Badge variant="danger">Archived</Badge>
                      ) : (
                        <Badge variant="default">Active</Badge>
                      )}
                      {book.isFeatured && <Badge variant="info">Featured</Badge>}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-medium text-[#0F2342] hover:bg-[#F1F3F6]">
                        <ImagePlus className="h-3.5 w-3.5" />
                        <span>Cover</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) => handleFileChange(book.id, e)}
                        />
                      </label>

                      {!book.isArchived && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            title="Toggle featured"
                            onClick={() =>
                              toggleFeaturedMutation.mutate({
                                id: book.id,
                                nextFeatured: !book.isFeatured,
                              })
                            }
                          >
                            <Star
                              className={`h-3.5 w-3.5 ${
                                book.isFeatured ? 'fill-[#2563EB] text-[#2563EB]' : ''
                              }`}
                            />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            title="Archive book"
                            onClick={() => archiveMutation.mutate(book.id)}
                          >
                            <Archive className="h-3.5 w-3.5 text-[#991B1B]" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-white px-4 py-3 text-xs text-[#64748B]">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} titles)
            </span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasPrevPage}
                onClick={() => setPage((p) => p - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}