import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, BarChart3, History } from 'lucide-react';
import { fetchReportsSummary } from '@/features/operations/operations.api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function ReportsPage() {
  const reportQuery = useQuery({
    queryKey: ['reports', 'summary'],
    queryFn: fetchReportsSummary,
  });

  if (reportQuery.isLoading) {
    return <div className="h-64 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />;
  }

  if (reportQuery.error || !reportQuery.data) {
    return (
      <Card className="border-[#FCA5A5]">
        <CardHeader>
          <CardTitle className="text-[#991B1B]">Unable to load reports</CardTitle>
          <CardDescription>{(reportQuery.error as Error | undefined)?.message}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { kpis, overdueLoans, recentAuditLogs } = reportQuery.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-[#0F2342]">
          <BarChart3 className="h-6 w-6 text-[#2563EB]" />
          Operational Reports &amp; Audit Trail
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Live circulation, overdue loans, fine balances, and audit history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Available Copies</CardDescription>
            <CardTitle className="text-2xl">
              {kpis.availableCopies} / {kpis.totalCopies}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active Loans</CardDescription>
            <CardTitle className="text-2xl">{kpis.activeLoansCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Overdue Loans</CardDescription>
            <CardTitle className="text-2xl text-[#991B1B]">{kpis.overdueLoansCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Outstanding Fines</CardDescription>
            <CardTitle className="text-2xl font-mono">
              ${kpis.outstandingFineBalance.toFixed(2)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Overdue Loans Report */}
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-[#E2E8F0]">
          <CardTitle className="flex items-center gap-2 text-base">
            <AlertTriangle className="h-4 w-4 text-[#D97706]" />
            Overdue Loans Report ({overdueLoans.length})
          </CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Book &amp; Copy</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Overdue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {overdueLoans.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-xs text-[#64748B]">
                    No overdue active loans right now.
                  </td>
                </tr>
              ) : (
                overdueLoans.map((loan) => (
                  <tr key={loan.id}>
                    <td className="px-4 py-3 font-medium text-[#0F2342]">
                      {loan.member.user.fullName}{' '}
                      <span className="font-mono text-xs text-[#64748B]">
                        ({loan.member.memberCode})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {loan.bookCopy.book.title}{' '}
                      <span className="font-mono">({loan.bookCopy.copyCode})</span>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {new Date(loan.dueDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="danger">{loan.daysOverdue} days overdue</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Audit Log */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4 text-[#2563EB]" />
            Recent Audit Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {recentAuditLogs.map((log) => (
            <div
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#E2E8F0] bg-[#FAF8F5] px-3 py-2 text-xs"
            >
              <div>
                <span className="font-mono font-semibold text-[#0F2342]">{log.action}</span>{' '}
                <span className="text-[#475569]">on {log.entityType}</span>
                {log.actor && (
                  <span className="text-[#64748B]"> by {log.actor.fullName}</span>
                )}
              </div>
              <span className="font-mono text-[11px] text-[#64748B]">
                {new Date(log.createdAt).toLocaleString()}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}