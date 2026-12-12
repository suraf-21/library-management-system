import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookCopy,
  BookOpen,
  CheckCircle2,
  FolderPlus,
  Library,
  UserPlus,
  Users,
} from 'lucide-react';
import { fetchPublicLibraryStats } from '@/features/catalog/catalog.api';
import { fetchManagedBooks, fetchManagedCopies } from '@/features/management/management.api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function DashboardOverviewPage() {
  const statsQuery = useQuery({
    queryKey: ['catalog', 'stats'],
    queryFn: fetchPublicLibraryStats,
  });

  const recentBooksQuery = useQuery({
    queryKey: ['managed', 'books', 'recent'],
    queryFn: () => fetchManagedBooks({ page: 1, limit: 5 }),
  });

  const copiesQuery = useQuery({
    queryKey: ['managed', 'copies', 'overview'],
    queryFn: () => fetchManagedCopies({ page: 1, limit: 6 }),
  });

  const stats = statsQuery.data;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Operations Console
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2342] sm:text-3xl">
            Library Overview
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Live catalog inventory, physical copy distribution, and quick administrative actions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/dashboard/books">
            <Button type="button" size="sm">
              <FolderPlus className="h-4 w-4" />
              Add Book Title
            </Button>
          </Link>
          <Link to="/dashboard/copies">
            <Button type="button" size="sm" variant="outline">
              <BookCopy className="h-4 w-4" />
              Register Copy
            </Button>
          </Link>
          <Link to="/dashboard/members">
            <Button type="button" size="sm" variant="outline">
              <UserPlus className="h-4 w-4" />
              Register Member
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium uppercase tracking-wider">Book Titles</span>
              <BookOpen className="h-4 w-4 text-[#2563EB]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-[#0F2342]">{stats?.totalTitles ?? '—'}</p>
            <p className="mt-0.5 text-xs text-[#64748B]">Active catalog records</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium uppercase tracking-wider">Physical Copies</span>
              <Library className="h-4 w-4 text-[#2563EB]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-[#0F2342]">{stats?.totalCopies ?? '—'}</p>
            <p className="mt-0.5 text-xs text-[#64748B]">Barcoded shelf items</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium uppercase tracking-wider">Available Copies</span>
              <CheckCircle2 className="h-4 w-4 text-[#166534]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-[#166534]">{stats?.availableCopies ?? '—'}</p>
            <p className="mt-0.5 text-xs text-[#64748B]">Ready for checkout</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium uppercase tracking-wider">Active Loans</span>
              <BookCopy className="h-4 w-4 text-[#92400E]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-[#92400E]">{stats?.activeLoans ?? '—'}</p>
            <p className="mt-0.5 text-xs text-[#64748B]">Currently checked out</p>
          </CardContent>
        </Card>

        <Card className="sm:col-span-2 lg:col-span-1">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between text-[#64748B]">
              <span className="text-xs font-medium uppercase tracking-wider">Active Members</span>
              <Users className="h-4 w-4 text-[#2563EB]" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-[#0F2342]">{stats?.activeMembers ?? '—'}</p>
            <p className="mt-0.5 text-xs text-[#64748B]">Eligible borrowers</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Titles & Physical Copy Snapshot */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Cataloged Titles</CardTitle>
              <CardDescription>Recently updated books and derived copy availability.</CardDescription>
            </div>
            <Link to="/dashboard/books">
              <Button type="button" variant="ghost" size="sm">
                All Books
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[#E2E8F0]">
              {(recentBooksQuery.data?.items ?? []).map((book) => (
                <div key={book.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#0F2342]">{book.title}</p>
                    <p className="truncate text-xs text-[#64748B]">
                      {book.authors.map((a) => a.name).join(', ')} • {book.category.name}
                    </p>
                  </div>
                  <Badge variant={book.availability.availableCopies > 0 ? 'success' : 'warning'}>
                    {book.availability.availableCopies}/{book.availability.totalCopies} free
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Physical Copy Registry</CardTitle>
              <CardDescription>Individual barcoded items and current circulation status.</CardDescription>
            </div>
            <Link to="/dashboard/copies">
              <Button type="button" variant="ghost" size="sm">
                Manage Copies
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-[#E2E8F0]">
              {(copiesQuery.data?.items ?? []).map((copy) => (
                <div key={copy.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0F2342]">
                        {copy.copyCode}
                      </span>
                      <span className="truncate text-sm text-[#334155]">{copy.book.title}</span>
                    </div>
                    {copy.activeLoan && (
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        Borrowed by {copy.activeLoan.member.user.fullName} (
                        {copy.activeLoan.member.memberCode})
                      </p>
                    )}
                  </div>
                  <Badge
                    variant={
                      copy.status === 'AVAILABLE'
                        ? 'success'
                        : copy.status === 'BORROWED'
                          ? 'warning'
                          : 'danger'
                    }
                  >
                    {copy.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}