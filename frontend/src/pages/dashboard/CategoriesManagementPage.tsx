import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import {
  createManagedCategory,
  deleteManagedCategory,
  fetchManagedCategories,
} from '@/features/management/management.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export function CategoriesManagementPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['managed', 'categories'],
    queryFn: fetchManagedCategories,
  });

  const createMutation = useMutation({
    mutationFn: createManagedCategory,
    onSuccess: () => {
      setName('');
      setDescription('');
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['managed', 'categories'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'categories'] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteManagedCategory,
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['managed', 'categories'] });
      void queryClient.invalidateQueries({ queryKey: ['catalog', 'categories'] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate({ name, description: description || undefined });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">Categories</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Organize the library catalog into clear subject classifications.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create Category</CardTitle>
          <CardDescription>URL slugs are generated automatically from the name.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Category Name *</Label>
              <Input
                id="cat-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Computer Science"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description (Optional)</Label>
              <Input
                id="cat-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Algorithms, systems, and theory"
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                <Plus className="h-4 w-4" />
                Save Category
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Slug</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Titles</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(categoriesQuery.data ?? []).map((cat) => (
                <tr key={cat.id} className="hover:bg-[#FAF8F5]">
                  <td className="px-4 py-3.5 font-semibold text-[#0F2342]">{cat.name}</td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#475569]">{cat.slug}</td>
                  <td className="px-4 py-3.5 text-xs text-[#475569]">{cat.description || '—'}</td>
                  <td className="px-4 py-3.5">
                    <Badge variant="default">{cat.bookCount} titles</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={cat.bookCount > 0}
                      title={
                        cat.bookCount > 0
                          ? 'Cannot delete a category with books assigned'
                          : 'Delete category'
                      }
                      onClick={() => deleteMutation.mutate(cat.id)}
                    >
                      <Trash2 className="h-4 w-4 text-[#991B1B]" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}