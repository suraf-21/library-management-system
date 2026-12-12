import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Library } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          About LibraCore
        </span>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0F2342]">
          A modern library platform built around real shelf accuracy.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#475569] sm:text-base">
          LibraCore unites catalog discovery, member self-service, and staff circulation tools on a
          single normalized relational database so every book copy, loan, reservation, and fine is
          accurate and auditable.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <Library className="h-5 w-5 text-[#2563EB]" />
            <CardTitle className="pt-2 text-lg">Title vs. Physical Copy Tracking</CardTitle>
            <CardDescription>
              Each book title can have multiple individually tracked physical copies (such as
              LIB-001, LIB-002), each with its own status and condition notes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[#475569]">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#166534]" />
              Prevents double-borrowing through transactional checks
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#166534]" />
              Preserves complete loan and fine history
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <BookOpen className="h-5 w-5 text-[#2563EB]" />
            <CardTitle className="pt-2 text-lg">Three Connected Experiences</CardTitle>
            <CardDescription>
              Visitors explore the catalog publicly, members manage loans and reservations, and
              librarians or administrators run daily operations.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3 pt-2">
            <Link to="/books">
              <Button type="button">Explore Catalog</Button>
            </Link>
            <Link to="/register">
              <Button type="button" variant="outline">
                Become a Member
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}