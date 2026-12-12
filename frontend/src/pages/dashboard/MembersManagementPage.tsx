import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, UserPlus } from 'lucide-react';
import type { MembershipStatus } from '@/features/auth/auth.types';
import {
  createManagedMember,
  fetchManagedMembers,
  updateManagedMember,
} from '@/features/management/management.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export function MembersManagementPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<MembershipStatus | ''>('');
  const [page, setPage] = useState(1);

  const [showRegister, setShowRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const membersQuery = useQuery({
    queryKey: ['managed', 'members', { search, statusFilter, page }],
    queryFn: () =>
      fetchManagedMembers({
        q: search.trim() || undefined,
        status: statusFilter || undefined,
        page,
        limit: 15,
      }),
  });

  const registerMutation = useMutation({
    mutationFn: createManagedMember,
    onSuccess: (created) => {
      setFeedback({
        type: 'success',
        text: `Member ${created.memberCode} (${created.user.fullName}) registered.`,
      });
      setShowRegister(false);
      setFullName('');
      setEmail('');
      setPhone('');
      setAddress('');
      void queryClient.invalidateQueries({ queryKey: ['managed', 'members'] });
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, membershipStatus }: { id: string; membershipStatus: MembershipStatus }) =>
      updateManagedMember(id, { membershipStatus }),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Membership status updated.' });
      void queryClient.invalidateQueries({ queryKey: ['managed', 'members'] });
    },
    onError: (err: Error) => setFeedback({ type: 'error', text: err.message }),
  });

  const handleRegister = (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    registerMutation.mutate({
      fullName,
      email,
      phone: phone || undefined,
      address: address || undefined,
    });
  };

  const pagination = membersQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">Members Directory</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Register library members, review active loans and fine balances, and activate or suspend
            borrowing privileges.
          </p>
        </div>
        <Button type="button" onClick={() => setShowRegister((v) => !v)}>
          <UserPlus className="h-4 w-4" />
          {showRegister ? 'Close Form' : 'Register Member'}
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

      {showRegister && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Register New Member</CardTitle>
            <CardDescription>
              Creates a member profile with default temporary password <code className="font-mono">Welcome123!</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleRegister} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="mem-name">Full Name *</Label>
                <Input
                  id="mem-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Selamawit Girma"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mem-email">Email Address *</Label>
                <Input
                  id="mem-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="selam@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mem-phone">Phone</Label>
                <Input
                  id="mem-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+251-911-000200"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="mem-address">Address</Label>
                <Input
                  id="mem-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Adama / Addis Ababa"
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={registerMutation.isPending}>
                  {registerMutation.isPending ? 'Registering...' : 'Complete Registration'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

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
              placeholder="Search by member code, name, email, or phone..."
              className="pl-9"
            />
          </div>

          <select
            aria-label="Filter members by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as MembershipStatus | '');
              setPage(1);
            }}
            className="h-10 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F2342]"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
            <option value="INACTIVE">INACTIVE</option>
          </select>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Member Code</th>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Active Loans</th>
                <th className="px-4 py-3">Fines Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Membership Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(membersQuery.data?.items ?? []).map((member) => (
                <tr key={member.id} className="hover:bg-[#FAF8F5]">
                  <td className="px-4 py-3.5 font-mono text-xs font-bold text-[#0F2342]">
                    {member.memberCode}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-[#0F2342]">{member.user.fullName}</p>
                    <p className="text-xs text-[#64748B]">{member.user.email}</p>
                  </td>
                  <td className="px-4 py-3.5 font-medium text-[#0F2342]">
                    {member.activeLoansCount}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs">
                    ${member.outstandingFineBalance.toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge
                      variant={
                        member.membershipStatus === 'ACTIVE'
                          ? 'success'
                          : member.membershipStatus === 'SUSPENDED'
                            ? 'danger'
                            : 'default'
                      }
                    >
                      {member.membershipStatus}
                    </Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <select
                      aria-label={`Membership status for ${member.memberCode}`}
                      value={member.membershipStatus}
                      onChange={(e) =>
                        statusMutation.mutate({
                          id: member.id,
                          membershipStatus: e.target.value as MembershipStatus,
                        })
                      }
                      className="h-8 rounded-md border border-[#CBD5E1] bg-white px-2 text-xs text-[#0F2342]"
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                      <option value="INACTIVE">INACTIVE</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#64748B]">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} members)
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