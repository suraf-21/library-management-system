import { useQuery } from '@tanstack/react-query';
import { BookOpen, Database, RefreshCw, Server } from 'lucide-react';
import { fetchHealthStatus } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function FoundationHealthPage() {
  const { data, error, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealthStatus,
    retry: 1,
  });

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#0F2342]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F2342] text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#0F2342]">LibraCore</span>
              <p className="text-xs text-[#475569]">Sprint 1 — Foundation &amp; Database Verification</p>
            </div>
          </div>
          <Badge variant={data ? 'success' : error ? 'danger' : 'warning'}>
            {isLoading ? 'Checking...' : data ? 'API Connected' : 'Connection Issue'}
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <section className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              Sprint 1 Foundation
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2342] sm:text-3xl">
              System &amp; PostgreSQL Health Check
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569]">
              Verifies communication between the React + Vite frontend, Express REST backend, and
              seeded PostgreSQL database prior to implementing authentication in Sprint 2.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="self-start sm:self-auto"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Re-check Health
          </Button>
        </section>

        {isLoading && (
          <Card>
            <CardContent className="py-8 text-sm text-[#475569]">
              Querying backend health endpoint at <code className="font-mono">/api/health</code>...
            </CardContent>
          </Card>
        )}

        {error && (
          <Card className="border-[#FCA5A5]">
            <CardHeader>
              <CardTitle className="text-[#991B1B]">Backend or Database Unreachable</CardTitle>
              <CardDescription>{error.message}</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-[#475569]">
              Confirm <code className="font-mono">libracore-postgres</code> is running and start the
              backend server with <code className="font-mono">npm --workspace=backend run dev</code>.
            </CardContent>
          </Card>
        )}

        {data && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Backend API</CardTitle>
                  <Server className="h-4 w-4 text-[#2563EB]" />
                </div>
                <CardDescription>Service: {data.service}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Status</span>
                  <Badge variant="success">{data.status}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Timestamp</span>
                  <span className="font-mono text-xs text-[#0F2342]">
                    {new Date(data.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">PostgreSQL</CardTitle>
                  <Database className="h-4 w-4 text-[#2563EB]" />
                </div>
                <CardDescription>Prisma Migrate + Seed Active</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Database</span>
                  <Badge variant="success">{data.database}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Port Mapping</span>
                  <span className="font-mono text-xs text-[#0F2342]">5544 -&gt; 5432</span>
                </div>
              </CardContent>
            </Card>

            <Card className="sm:col-span-2 lg:col-span-1">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Seeded Records</CardTitle>
                  <BookOpen className="h-4 w-4 text-[#2563EB]" />
                </div>
                <CardDescription>Initial catalog &amp; member baseline</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Active Titles</span>
                  <span className="font-semibold">{data.seedSummary.books}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Physical Copies</span>
                  <span className="font-semibold">{data.seedSummary.copies}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Registered Members</span>
                  <span className="font-semibold">{data.seedSummary.members}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}