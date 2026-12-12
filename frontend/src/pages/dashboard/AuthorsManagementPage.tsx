import { useState } from 'react';
import type { FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import {
  createManagedAuthor,
  deleteManagedAuthor,
  fetchManagedAuthors,
} from '@/features/management/management.api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';

export function AuthorsManagementPage() {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [error, setError] = useState<string | null>(null);

  const authorsQuery = useQuery({
    queryKey: ['managed', 'authors'],
    queryFn: () => fetchManagedAuthors(),
  });

  const createMutation = useMutation({
    mutationFn: createManagedAuthor,
    onSuccess: () => {
      setName('');
      setBio('');
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['managed', 'authors'] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteManagedAuthor,
    onSuccess: () => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['managed', 'authors'] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createMutation.mutate({ name, bio: bio || undefined });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2342]">Authors</h1>
        <p className="mt-1 text-sm text-[#475569]">
          Maintain canonical author profiles linked across catalog titles.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Author</CardTitle>
          <CardDescription>Create an author profile before attaching to new books.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="author-name">Full Name *</Label>
              <Input
                id="author-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Martin Fowler"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="author-bio">Short Bio (Optional)</Label>
              <Input
                id="author-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Software architect and author"
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                <Plus className="h-4 w-4" />
                Save Author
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
                <th className="px-4 py-3">Author Name</th>
                <th className="px-4 py-3">Biography</th>
                <th className="px-4 py-3">Books</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {(authorsQuery.data ?? []).map((author) => (
                <tr key={author.id} className="hover:bg-[#FAF8F5]">
                  <td className="px-4 py-3.5 font-semibold text-[#0F2342]">{author.name}</td>
                  <td className="px-4 py-3.5 text-xs text-[#475569]">{author.bio || '—'}</td>
                  <td className="px-4 py-3.5">
                    <Badge variant="default">{author.bookCount} titles</Badge>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={author.bookCount > 0}
                      title={
                        author.bookCount > 0
                          ? 'Cannot delete an author linked to books'
                          : 'Delete author'
                      }
                      onClick={() => deleteMutation.mutate(author.id)}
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