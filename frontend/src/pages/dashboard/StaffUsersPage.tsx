import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UserRole } from '@/features/auth/auth.types';
import {
  fetchManagedUsers,
  updateManagedUserAccess,
} from '@/features/management/management.api';
import { useAuth } from '@/features/auth/auth.context';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function StaffUsersPage() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const usersQuery = useQuery({
    queryKey: ['managed', 'users'],
    queryFn: fetchManagedUsers,
  });

  const accessMutation = useMutation({
    mutationFn: ({ id, role, isActive }: { id: string; role?: UserRole; isActive?: boolean }) =>
      updateManagedUserAccess(id, { role, isActive }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['managed', 'users'] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">Staff &amp; User Accounts</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Administrator access control for librarian and member accounts.
        </p>
      </div>

      {accessMutation.error && (
        <div className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {(accessMutation.error as Error).message}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Member Code</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Account State</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(usersQuery.data ?? []).map((account) => {
                const isSelf = account.id === currentUser?.id;
                return (
                  <tr key={account.id} className="hover:bg-[#FAF8F5]">
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#0F2342]">{account.fullName}</p>
                      <p className="text-xs text-[#64748B]">{account.email}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#475569]">
                      {account.member?.memberCode || 'Staff'}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Role for ${account.email}`}
                        disabled={isSelf}
                        value={account.role}
                        onChange={(e) =>
                          accessMutation.mutate({
                            id: account.id,
                            role: e.target.value as UserRole,
                          })
                        }
                        className="h-8 rounded-md border border-[#CBD5E1] bg-white px-2 text-xs text-[#0F2342] disabled:opacity-50"
                      >
                        <option value="MEMBER">MEMBER</option>
                        <option value="LIBRARIAN">LIBRARIAN</option>
                        <option value="ADMIN">ADMIN</option>
                      </select>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={account.isActive ? 'success' : 'danger'}>
                        {account.isActive ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isSelf}
                        onClick={() =>
                          accessMutation.mutate({
                            id: account.id,
                            isActive: !account.isActive,
                          })
                        }
                      >
                        {account.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}