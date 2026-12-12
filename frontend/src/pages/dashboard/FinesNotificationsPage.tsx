import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, DollarSign, Send } from 'lucide-react';
import {
  assessLoanFineRequest,
  fetchFines,
  fetchNotifications,
  payFineRequest,
  sendNotificationRequest,
  waiveFineRequest,
} from '@/features/operations/operations.api';
import { fetchLoans } from '@/features/circulation/circulation.api';
import { fetchManagedMembers } from '@/features/management/management.api';
import type { NotificationChannel } from '@/features/operations/operations.types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export function FinesNotificationsPage() {
  const queryClient = useQueryClient();

  const [loanId, setLoanId] = useState('');
  const [dailyRate, setDailyRate] = useState('1.50');
  const [fineReason, setFineReason] = useState('');

  const [recipientUserId, setRecipientUserId] = useState('');
  const [channel, setChannel] = useState<NotificationChannel>('IN_APP');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const finesQuery = useQuery({
    queryKey: ['operations', 'fines'],
    queryFn: () => fetchFines({ page: 1, limit: 30 }),
  });

  const loansQuery = useQuery({
    queryKey: ['circulation', 'loans', 'for-fines'],
    queryFn: () => fetchLoans({ page: 1, limit: 30 }),
  });

  const membersQuery = useQuery({
    queryKey: ['managed', 'members', 'for-notifications'],
    queryFn: () => fetchManagedMembers({ page: 1, limit: 50 }),
  });

  const notificationsQuery = useQuery({
    queryKey: ['operations', 'notifications'],
    queryFn: () => fetchNotifications({ limit: 30 }),
  });

  const refreshOps = () => {
    void queryClient.invalidateQueries({ queryKey: ['operations'] });
    void queryClient.invalidateQueries({ queryKey: ['reports'] });
  };

  const assessMutation = useMutation({
    mutationFn: assessLoanFineRequest,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Overdue fine assessed.' });
      setFineReason('');
      refreshOps();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const payMutation = useMutation({
    mutationFn: ({ fineId, amount }: { fineId: string; amount: number }) =>
      payFineRequest(fineId, { amount, paymentMethod: 'CASH' }),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Fine payment recorded.' });
      refreshOps();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const waiveMutation = useMutation({
    mutationFn: ({ fineId, reason }: { fineId: string; reason: string }) =>
      waiveFineRequest(fineId, { reason }),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Fine waived.' });
      refreshOps();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const sendNotifMutation = useMutation({
    mutationFn: sendNotificationRequest,
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Notification dispatched and logged.' });
      setSubject('');
      setMessage('');
      refreshOps();
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const handleAssessSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!loanId) {
      setFeedback({ type: 'error', text: 'Select a loan to assess a fine.' });
      return;
    }
    assessMutation.mutate({
      loanId,
      dailyRate: Number(dailyRate) || 1,
      reason: fineReason.trim() || undefined,
    });
  };

  const handleSendNotification = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!recipientUserId) {
      setFeedback({ type: 'error', text: 'Select a recipient member.' });
      return;
    }
    sendNotifMutation.mutate({ recipientUserId, channel, subject, message });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">
          Fines &amp; Notifications
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Assess overdue fines, record payments or waivers, and send member notifications.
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

      {/* Assess Fine Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <DollarSign className="h-4 w-4 text-[#2563EB]" />
            Assess Loan Fine
          </CardTitle>
          <CardDescription>
            Calculates overdue days against the due date and creates a tracked fine balance.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAssessSubmit} className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="fine-loan">Loan Record *</Label>
              <select
                id="fine-loan"
                required
                value={loanId}
                onChange={(e) => setLoanId(e.target.value)}
                className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
              >
                <option value="">Select loan...</option>
                {(loansQuery.data?.items ?? []).map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.bookCopy.copyCode} — {l.bookCopy.book.title} ({l.member.user.fullName})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fine-rate">Daily Rate ($)</Label>
              <Input
                id="fine-rate"
                type="number"
                step="0.25"
                min="0.1"
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={assessMutation.isPending}>
                {assessMutation.isPending ? 'Assessing...' : 'Assess Fine'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Fines Ledger */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle className="text-base">Member Fines Ledger</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(finesQuery.data?.items ?? []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-xs text-[#64748B]">
                    No fine records found.
                  </td>
                </tr>
              ) : (
                (finesQuery.data?.items ?? []).map((fine) => {
                  const total = Number(fine.amount);
                  const paid = Number(fine.paidAmount);
                  const remaining = Math.max(0, Number((total - paid).toFixed(2)));
                  const isOpen = fine.status === 'UNPAID' || fine.status === 'PARTIALLY_PAID';

                  return (
                    <tr key={fine.id} className="hover:bg-[#FAF8F5]">
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[#0F2342]">{fine.member.user.fullName}</p>
                        <p className="font-mono text-xs text-[#64748B]">{fine.member.memberCode}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#334155]">
                        {fine.reason || 'Library fine'}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs">
                        ${remaining.toFixed(2)} remaining / ${total.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          variant={
                            fine.status === 'PAID'
                              ? 'success'
                              : fine.status === 'WAIVED'
                                ? 'info'
                                : 'warning'
                          }
                        >
                          {fine.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {isOpen ? (
                          <div className="inline-flex gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                payMutation.mutate({ fineId: fine.id, amount: remaining })
                              }
                            >
                              Pay ${remaining.toFixed(2)}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                waiveMutation.mutate({
                                  fineId: fine.id,
                                  reason: 'Librarian courtesy waiver',
                                })
                              }
                            >
                              Waive
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#64748B]">Settled</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Send Notification & Log */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Send className="h-4 w-4 text-[#2563EB]" />
              Send Member Notice
            </CardTitle>
            <CardDescription>Dispatch a due-date reminder or reservation hold notice.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSendNotification} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="notif-recipient">Recipient Member *</Label>
                <select
                  id="notif-recipient"
                  required
                  value={recipientUserId}
                  onChange={(e) => setRecipientUserId(e.target.value)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
                >
                  <option value="">Select member...</option>
                  {(membersQuery.data?.items ?? []).map((m) => (
                    <option key={m.id} value={m.user.id}>
                      {m.user.fullName} ({m.memberCode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notif-channel">Channel</Label>
                <select
                  id="notif-channel"
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as NotificationChannel)}
                  className="h-10 w-full rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
                >
                  <option value="IN_APP">IN_APP</option>
                  <option value="EMAIL">EMAIL</option>
                  <option value="SMS">SMS</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notif-subject">Subject *</Label>
                <Input
                  id="notif-subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Reservation Ready for Pickup"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notif-message">Message *</Label>
                <Input
                  id="notif-message"
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Your reserved book is waiting at the circulation desk."
                />
              </div>
              <Button type="submit" disabled={sendNotifMutation.isPending}>
                {sendNotifMutation.isPending ? 'Sending...' : 'Send Notification'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-[#2563EB]" />
              Recent Notification Log
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(notificationsQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-[#64748B]">No notifications dispatched yet.</p>
            ) : (
              (notificationsQuery.data ?? []).slice(0, 8).map((n) => (
                <div
                  key={n.id}
                  className="rounded-md border border-[#E2E8F0] bg-[#FAF8F5] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#0F2342]">{n.subject}</span>
                    <Badge variant={n.status === 'READ' ? 'success' : 'info'}>{n.status}</Badge>
                  </div>
                  <p className="mt-1 text-[#475569]">{n.message}</p>
                  <p className="mt-1 font-mono text-[11px] text-[#64748B]">
                    To: {n.recipientUser?.fullName ?? n.recipientUserId} • {n.channel}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}