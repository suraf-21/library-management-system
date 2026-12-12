import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, BookmarkCheck, RotateCcw, Search } from 'lucide-react';
import {
  cancelReservationRequest,
  checkoutLoanRequest,
  fetchLoans,
  fetchReservations,
  returnLoanRequest,
} from '@/features/circulation/circulation.api';
import { fetchManagedMembers } from '@/features/management/management.api';
import type { LoanStatus } from '@/features/circulation/circulation.types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export function CirculationWorkbenchPage() {
  const queryClient = useQueryClient();

  const [memberId, setMemberId] = useState('');
  const [copyCode, setCopyCode] = useState('');
  const [loanSearch, setLoanSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LoanStatus | ''>('ACTIVE');
  const [returnNotes, setReturnNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const membersQuery = useQuery({
    queryKey: ['managed', 'members', 'circulation-select'],
    queryFn: () => fetchManagedMembers({ status: 'ACTIVE', page: 1, limit: 50 }),
  });

  const loansQuery = useQuery({
    queryKey: ['circulation', 'loans', { loanSearch, statusFilter }],
    queryFn: () =>
      fetchLoans({
        q: loanSearch.trim() || undefined,
        status: statusFilter || undefined,
        page: 1,
        limit: 25,
      }),
  });

  const reservationsQuery = useQuery({
    queryKey: ['circulation', 'reservations', 'staff'],
    queryFn: () => fetchReservations({}),
  });

  const refreshCirculation = () => {
    void queryClient.invalidateQueries({ queryKey: ['circulation'] });
    void queryClient.invalidateQueries({ queryKey: ['managed', 'copies'] });
    void queryClient.invalidateQueries({ queryKey: ['managed', 'books'] });
    void queryClient.invalidateQueries({ queryKey: ['managed', 'members'] });
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
  };

  const checkoutMutation = useMutation({
    mutationFn: checkoutLoanRequest,
    onSuccess: (loan) => {
      setFeedback({
        type: 'success',
        text: `Checked out copy ${loan.bookCopy.copyCode} to ${loan.member.user.fullName} (due ${new Date(loan.dueDate).toLocaleDateString()}).`,
      });
      setCopyCode('');
      refreshCirculation();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const returnMutation = useMutation({
    mutationFn: ({
      loanId,
      conditionNotes,
      markDamaged,
    }: {
      loanId: string;
      conditionNotes?: string;
      markDamaged?: boolean;
    }) => returnLoanRequest(loanId, { conditionNotes, markDamaged }),
    onSuccess: (res) => {
      setFeedback({
        type: 'success',
        text: res.promotedReservationId
          ? `Loan returned. Copy placed on RESERVED hold for next queued member.`
          : `Loan returned. Copy status is now ${res.copyStatus}.`,
      });
      refreshCirculation();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const cancelReservationMutation = useMutation({
    mutationFn: cancelReservationRequest,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Reservation cancelled.' });
      refreshCirculation();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const handleCheckoutSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!memberId) {
      setFeedback({ type: 'error', text: 'Select an active member.' });
      return;
    }
    checkoutMutation.mutate({ memberId, copyCode });
  };

  const openReservations = (reservationsQuery.data ?? []).filter(
    (r) => r.status === 'PENDING' || r.status === 'READY_FOR_PICKUP',
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">
          Circulation &amp; Reservations
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Issue loans by copy code, process returns with automatic reservation queue promotion, and
          manage active holds.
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

      {/* Checkout Desk Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Issue Book Checkout</CardTitle>
          <CardDescription>
            Enforces member eligibility, active loan limits, overdue blocks, and reservation holds.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCheckoutSubmit} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="checkout-member">Active Member *</Label>
              <select
                id="checkout-member"
                required
                value={memberId}
                onChange={(e) => setMemberId(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
              >
                <option value="">Select member...</option>
                {(membersQuery.data?.items ?? []).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberCode} — {m.user.fullName} ({m.activeLoansCount} active)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="checkout-copy">Physical Copy Code *</Label>
              <Input
                id="checkout-copy"
                required
                value={copyCode}
                onChange={(e) => setCopyCode(e.target.value)}
                placeholder="LIB-001"
              />
            </div>

            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={checkoutMutation.isPending}>
                <ArrowUpRight className="h-4 w-4" />
                {checkoutMutation.isPending ? 'Issuing...' : 'Issue Loan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Loans Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col gap-3 border-b border-[#E2E8F0] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">Loans Ledger</CardTitle>
            <CardDescription>Active checkouts, overdue alerts, and completed returns.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]" />
              <Input
                type="search"
                value={loanSearch}
                onChange={(e) => setLoanSearch(e.target.value)}
                placeholder="Copy code, title, member..."
                className="h-9 w-52 pl-8 text-xs"
              />
            </div>
            <select
              aria-label="Filter loans by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as LoanStatus | '')}
              className="h-9 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs text-[#0F2342]"
            >
              <option value="">All Loans</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="RETURNED">RETURNED</option>
              <option value="LOST">LOST</option>
            </select>
          </div>
        </CardHeader>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Copy &amp; Book</th>
                <th className="px-4 py-3">Borrower</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Return Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(loansQuery.data?.items ?? []).map((loan) => (
                <tr key={loan.id} className="hover:bg-[#FAF8F5]">
                  <td className="px-4 py-3.5">
                    <span className="font-mono text-xs font-bold text-[#0F2342]">
                      {loan.bookCopy.copyCode}
                    </span>
                    <p className="font-medium text-[#0F2342]">{loan.bookCopy.book.title}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-[#0F2342]">{loan.member.user.fullName}</p>
                    <p className="font-mono text-xs text-[#64748B]">{loan.member.memberCode}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <p className="font-medium text-[#0F2342]">
                      {new Date(loan.dueDate).toLocaleDateString()}
                    </p>
                    {loan.isOverdue && (
                      <p className="text-[#991B1B]">{loan.daysOverdue}d overdue</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge
                      variant={
                        loan.status === 'ACTIVE'
                          ? loan.isOverdue
                            ? 'danger'
                            : 'info'
                          : loan.status === 'RETURNED'
                            ? 'success'
                            : 'warning'
                      }
                    >
                      {loan.isOverdue && loan.status === 'ACTIVE' ? 'OVERDUE' : loan.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    {loan.status === 'ACTIVE' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <Input
                          value={returnNotes[loan.id] ?? ''}
                          onChange={(e) =>
                            setReturnNotes((prev) => ({ ...prev, [loan.id]: e.target.value }))
                          }
                          placeholder="Condition note"
                          className="h-8 w-32 text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={returnMutation.isPending}
                          onClick={() =>
                            returnMutation.mutate({
                              loanId: loan.id,
                              conditionNotes: returnNotes[loan.id] || undefined,
                            })
                          }
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Return
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-[#64748B]">
                        {loan.returnedAt
                          ? `Returned ${new Date(loan.returnedAt).toLocaleDateString()}`
                          : 'Closed'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Active Reservations Queue */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookmarkCheck className="h-4 w-4 text-[#2563EB]" />
            Active Reservation Queue
          </CardTitle>
          <CardDescription>
            Members waiting for titles; oldest active request is promoted automatically when a copy
            returns.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Queue #</th>
                <th className="px-4 py-3">Book Title</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Hold Expiry</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {openReservations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-xs text-[#64748B]">
                    No active reservations in queue.
                  </td>
                </tr>
              ) : (
                openReservations.map((res) => (
                  <tr key={res.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3.5">
                      <Badge variant="info">#{res.queuePosition ?? 1}</Badge>
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#0F2342]">{res.book.title}</td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-medium text-[#0F2342]">{res.member.user.fullName}</span>{' '}
                      <span className="font-mono text-[#64748B]">({res.member.memberCode})</span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#475569]">
                      {res.expiresAt ? new Date(res.expiresAt).toLocaleDateString() : 'Waiting'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => cancelReservationMutation.mutate(res.id)}
                      >
                        Cancel Hold
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}