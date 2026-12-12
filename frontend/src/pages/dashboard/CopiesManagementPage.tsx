import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search } from 'lucide-react';
import type { CopyStatus } from '@/features/catalog/catalog.types';
import {
  createManagedCopy,
  fetchManagedBooks,
  fetchManagedCopies,
  updateManagedCopy,
} from '@/features/management/management.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export function CopiesManagementPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<CopyStatus | ''>('');
  const [page, setPage] = useState(1);

  const [bookId, setBookId] = useState('');
  const [copyCode, setCopyCode] = useState('');
  const [initialStatus, setInitialStatus] = useState<'AVAILABLE' | 'DAMAGED' | 'MAINTENANCE'>(
    'AVAILABLE',
  );
  const [conditionNotes, setConditionNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const copiesQuery = useQuery({
    queryKey: ['managed', 'copies', { search, statusFilter, page }],
    queryFn: () =>
      fetchManagedCopies({
        q: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit: 15,
      }),
  });

  const booksQuery = useQuery({
    queryKey: ['managed', 'books', 'dropdown'],
    queryFn: () => fetchManagedBooks({ page: 1, limit: 50 }),
  });

  const createCopyMutation = useMutation({
    mutationFn: createManagedCopy,
    onSuccess: (created) => {
      setFeedback({ type: 'success', text: `Physical copy ${created.copyCode} registered.` });
      setCopyCode('');
      setConditionNotes('');
      void queryClient.invalidateQueries({ queryKey: ['managed', 'copies'] });
      void queryClient.invalidateQueries({ queryKey: ['managed', 'books'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: (err: Error) => {
      setFeedback({ type: 'error', text: err.message });
    },
  });

  const updateCopyMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: CopyStatus }) =>
      updateManagedCopy(id, { status }),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Copy status updated.' });
      void queryClient.invalidateQueries({ queryKey: ['managed', 'copies'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog'] });
    },
    onError: (err: Error) => {
      setFeedback({ type: 'error', text: err.message });
    },
  });

  const handleCreateCopy = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!bookId) {
      setFeedback({ type: 'error', text: 'Select a book title first.' });
      return;
    }
    createCopyMutation.mutate({
      bookId,
      copyCode,
      status: initialStatus,
      conditionNotes: conditionNotes || undefined,
    });
  };

  const pagination = copiesQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">Physical Book Copies</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Track individual shelf items by unique barcode/copy code (e.g., LIB-001) and condition.
        </p>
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

      {/* Register Copy Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Register New Physical Copy</CardTitle>
          <CardDescription>Assign a unique copy code to an active book title.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateCopy} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5 lg:col-span-2">
              <Label htmlFor="copy-book">Book Title *</Label>
              <select
                id="copy-book"
                required
                value={bookId}
                onChange={(e) => setBookId(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
              >
                <option value="">Choose a book...</option>
                {(booksQuery.data?.items ?? []).map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="copy-code">Copy Code *</Label>
              <Input
                id="copy-code"
                required
                value={copyCode}
                onChange={(e) => setCopyCode(e.target.value)}
                placeholder="LIB-010"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="copy-status">Initial Status</Label>
              <select
                id="copy-status"
                value={initialStatus}
                onChange={(e) =>
                  setInitialStatus(e.target.value as 'AVAILABLE' | 'DAMAGED' | 'MAINTENANCE')
                }
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
                <option value="DAMAGED">DAMAGED</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={createCopyMutation.isPending}>
                <Plus className="h-4 w-4" />
                Add Copy
              </Button>
            </div>

            <div className="space-y-1.5 sm:col-span-2 lg:col-span-5">
              <Label htmlFor="copy-notes">Condition Notes (Optional)</Label>
              <Input
                id="copy-notes"
                value={conditionNotes}
                onChange={(e) => setConditionNotes(e.target.value)}
                placeholder="Hardcover first printing, shelf B2"
              />
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Filter Bar */}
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
              placeholder="Search by copy code (e.g., LIB-001) or book title..."
              className="pl-9"
            />
          </div>

          <select
            aria-label="Filter copies by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as CopyStatus | '');
              setPage(1);
            }}
            className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
          >
            <option value="">All Statuses</option>
            <option value="AVAILABLE">AVAILABLE</option>
            <option value="BORROWED">BORROWED</option>
            <option value="RESERVED">RESERVED</option>
            <option value="DAMAGED">DAMAGED</option>
            <option value="MAINTENANCE">MAINTENANCE</option>
            <option value="LOST">LOST</option>
          </select>
        </CardContent>
      </Card>

      {/* Copies Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Copy Code</th>
                <th className="px-4 py-3">Book Title</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Quick Status Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(copiesQuery.data?.items ?? []).map((copy) => (
                <tr key={copy.id} className="hover:bg-[#FAF8F5]">
                  <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#0F2342]">
                    {copy.copyCode}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-[#0F2342]">{copy.book.title}</p>
                    {copy.activeLoan && (
                      <p className="text-xs text-[#92400E]">
                        On loan to {copy.activeLoan.member.user.fullName} (
                        {copy.activeLoan.member.memberCode})
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#475569]">
                    {copy.conditionNotes || 'Standard condition'}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge
                      variant={
                        copy.status === 'AVAILABLE'
                          ? 'success'
                          : copy.status === 'BORROWED' || copy.status === 'RESERVED'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {copy.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {copy.status === 'BORROWED' ? (
                      <span className="text-xs text-[#64748B]">Return via Circulation</span>
                    ) : (
                      <select
                        aria-label={`Status for ${copy.copyCode}`}
                        value={copy.status}
                        onChange={(e) =>
                          updateCopyMutation.mutate({
                            id: copy.id,
                            status: e.target.value as CopyStatus,
                          })
                        }
                        className="h-8 rounded-md border border-[#CBD5E1] bg-white px-2 text-xs text-[#0F2342]"
                      >
                        <option value="AVAILABLE">AVAILABLE</option>
                        <option value="MAINTENANCE">MAINTENANCE</option>
                        <option value="DAMAGED">DAMAGED</option>
                        <option value="LOST">LOST</option>
                      </select>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#64748B]">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} copies)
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