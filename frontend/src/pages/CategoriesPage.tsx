import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, FolderOpen } from 'lucide-react';
import { fetchCatalogCategories } from '@/features/catalog/catalog.api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function CategoriesPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['catalog', 'categories'],
    queryFn: fetchCatalogCategories,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-[#0F2342]">Categories</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Browse collections by discipline and check how many copies are currently available.
        </p>
      </div>

      {isLoading && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-48 animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
          ))}
        </div>
      )}

      {error && (
        <Card className="border-[#FCA5A5]">
          <CardContent className="py-6 text-sm text-[#991B1B]">
            {(error as Error).message}
          </CardContent>
        </Card>
      )}

      {data && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((category) => (
            <Card key={category.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <FolderOpen className="h-5 w-5 text-[#2563EB]" />
                  <Badge variant="info">{category.availableCopies ?? 0} copies free</Badge>
                </div>
                <CardTitle className="pt-2 text-lg">{category.name}</CardTitle>
                <CardDescription>
                  {category.description || 'Explore curated titles in this collection.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between border-t border-[#E2E8F0] pt-4">
                <span className="text-xs font-medium text-[#475569]">
                  {category.bookCount ?? 0} book titles
                </span>
                <Link to={`/books?categorySlug=${encodeURIComponent(category.slug)}`}>
                  <Button type="button" size="sm" variant="outline">
                    Browse
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}