import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BookOpen, Check, RefreshCw, XCircle } from 'lucide-react';
import { useAuth } from '@/features/auth/auth.context';
import {
  cancelReservationRequest,
  fetchLoans,
  fetchReservations,
  renewLoanRequest,
} from '@/features/circulation/circulation.api';
import {
  fetchFines,
  fetchNotifications,
  markNotificationReadRequest,
} from '@/features/operations/operations.api';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function MemberPortalPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const loansQuery = useQuery({
    queryKey: ['circulation', 'loans', 'member'],
    queryFn: () => fetchLoans({ page: 1, limit: 30 }),
  });

  const reservationsQuery = useQuery({
    queryKey: ['circulation', 'reservations', 'member'],
    queryFn: () => fetchReservations({}),
  });

  const finesQuery = useQuery({
    queryKey: ['operations', 'fines', 'member'],
    queryFn: () => fetchFines({ page: 1, limit: 20 }),
  });

  const notificationsQuery = useQuery({
    queryKey: ['operations', 'notifications', 'member'],
    queryFn: () => fetchNotifications({ limit: 20 }),
  });

  const refreshMemberData = () => {
    void queryClient.invalidateQueries({ queryKey: ['circulation'] });
    void queryClient.invalidateQueries({ queryKey: ['operations'] });
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
  };

  const renewMutation = useMutation({
    mutationFn: renewLoanRequest,
    onSuccess: (updated) => {
      setFeedback({
        type: 'success',
        text: `Renewed "${updated.bookCopy.book.title}". New due date: ${new Date(updated.dueDate).toLocaleDateString()}.`,
      });
      refreshMemberData();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const cancelResMutation = useMutation({
    mutationFn: cancelReservationRequest,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Reservation cancelled.' });
      refreshMemberData();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const markReadMutation = useMutation({
    mutationFn: markNotificationReadRequest,
    onSuccess: () => {
      refreshMemberData();
    },
  });

  const loans = loansQuery.data?.items ?? [];
  const activeLoans = loans.filter((l) => l.status === 'ACTIVE');
  const pastLoans = loans.filter((l) => l.status !== 'ACTIVE');
  const reservations = reservationsQuery.data ?? [];
  const fines = finesQuery.data?.items ?? [];
  const notifications = notificationsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Reader Workspace
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0F2342]">Member Portal</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Signed in as <strong className="text-[#0F2342]">{user?.fullName}</strong>
            {user?.member && (
              <>
                {' '}
                • Member ID:{' '}
                <span className="font-mono font-semibold text-[#0F2342]">
                  {user.member.memberCode}
                </span>{' '}
                • <Badge variant="success">{user.member.membershipStatus}</Badge>
              </>
            )}
          </p>
        </div>

        <Link to="/books">
          <Button type="button" variant="outline">
            <BookOpen className="h-4 w-4" />
            Browse Catalog to Reserve
          </Button>
        </Link>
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

      {/* Active Loans */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle className="text-lg">Active Loans ({activeLoans.length})</CardTitle>
          <CardDescription>
            Eligible active loans can be renewed when not overdue and when no queue is waiting.
          </CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Book &amp; Copy</th>
                <th className="px-4 py-3">Borrowed</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Renewals</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {activeLoans.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#64748B]">
                    You have no active book loans right now.
                  </td>
                </tr>
              ) : (
                activeLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/books/${loan.bookCopy.book.id}`}
                        className="font-semibold text-[#0F2342] hover:text-[#2563EB]"
                      >
                        {loan.bookCopy.book.title}
                      </Link>
                      <p className="font-mono text-xs text-[#64748B]">{loan.bookCopy.copyCode}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#475569]">
                      {new Date(loan.borrowedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="font-medium text-[#0F2342]">
                        {new Date(loan.dueDate).toLocaleDateString()}
                      </span>
                      {loan.isOverdue && (
                        <div className="mt-0.5">
                          <Badge variant="danger">Overdue ({loan.daysOverdue}d)</Badge>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#475569]">
                      {loan.renewalCount} used
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={loan.isOverdue || renewMutation.isPending}
                        onClick={() => renewMutation.mutate(loan.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Renew Loan
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Reservations */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle className="text-lg">Reservations ({reservations.length})</CardTitle>
          <CardDescription>Your queue position and hold expiration dates.</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Book</th>
                <th className="px-4 py-3">Queue</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {reservations.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-sm text-[#64748B]">
                    No reservations found. Open any book page to place a reservation.
                  </td>
                </tr>
              ) : (
                reservations.map((r) => (
                  <tr key={r.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3.5 font-medium text-[#0F2342]">{r.book.title}</td>
                    <td className="px-4 py-3.5 text-xs text-[#475569]">
                      {r.queuePosition ? `Position #${r.queuePosition}` : '—'}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          r.status === 'PENDING' || r.status === 'READY_FOR_PICKUP'
                            ? 'info'
                            : r.status === 'FULFILLED'
                              ? 'success'
                              : 'default'
                        }
                      >
                        {r.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {(r.status === 'PENDING' || r.status === 'READY_FOR_PICKUP') && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => cancelResMutation.mutate(r.id)}
                        >
                          <XCircle className="h-3.5 w-3.5 text-[#991B1B]" />
                          Cancel
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Fines & Notifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader className="border-b border-[#E2E8F0]">
            <CardTitle className="text-base">Fines &amp; Balances ({fines.length})</CardTitle>
          </CardHeader>
          <div className="divide-y divide-[#E2E8F0]">
            {fines.length === 0 ? (
              <p className="p-6 text-xs text-[#64748B]">No fines on your account.</p>
            ) : (
              fines.map((f) => (
                <div key={f.id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div>
                    <p className="font-medium text-[#0F2342]">{f.reason || 'Library fine'}</p>
                    <p className="font-mono text-[#64748B]">
                      Paid ${Number(f.paidAmount).toFixed(2)} of ${Number(f.amount).toFixed(2)}
                    </p>
                  </div>
                  <Badge variant={f.status === 'PAID' ? 'success' : 'warning'}>{f.status}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader className="border-b border-[#E2E8F0]">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-[#2563EB]" />
              Notifications ({notifications.length})
            </CardTitle>
          </CardHeader>
          <div className="divide-y divide-[#E2E8F0]">
            {notifications.length === 0 ? (
              <p className="p-6 text-xs text-[#64748B]">No notifications yet.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="flex items-start justify-between gap-2 px-4 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0F2342]">{n.subject}</p>
                    <p className="mt-0.5 text-[#475569]">{n.message}</p>
                  </div>
                  {n.status !== 'READ' ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => markReadMutation.mutate(n.id)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Read
                    </Button>
                  ) : (
                    <Badge variant="default">READ</Badge>
                  )}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Loan History */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle className="text-base">Borrowing History ({pastLoans.length})</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Book &amp; Copy</th>
                <th className="px-4 py-3">Returned</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {pastLoans.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-xs text-[#64748B]">
                    No returned or historical loans yet.
                  </td>
                </tr>
              ) : (
                pastLoans.map((loan) => (
                  <tr key={loan.id}>
                    <td className="px-4 py-3">
                      <span className="font-medium text-[#0F2342]">{loan.bookCopy.book.title}</span>{' '}
                      <span className="font-mono text-xs text-[#64748B]">
                        ({loan.bookCopy.copyCode})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#475569]">
                      {loan.returnedAt ? new Date(loan.returnedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="default">{loan.status}</Badge>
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