import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, LogIn } from 'lucide-react';
import { loginFormSchema, type LoginFormValues } from '@/features/auth/auth.schemas';
import { useAuth } from '@/features/auth/auth.context';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const authenticatedUser = await login(values);
      const state = location.state as { from?: string } | null;
      if (state?.from) {
        navigate(state.from, { replace: true });
        return;
      }
      if (authenticatedUser.role === 'ADMIN' || authenticatedUser.role === 'LIBRARIAN') {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/portal', { replace: true });
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in');
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[#FAF8F5] px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#0F2342] text-white">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-[#0F2342]">LibraCore</span>
            <p className="text-xs text-[#475569]">Digital Library &amp; Circulation System</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>
              Access your Member Portal or Management Dashboard using your library account.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
              {serverError && (
                <div
                  role="alert"
                  className="rounded-md border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-sm text-[#991B1B]"
                >
                  {serverError}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@libracore.local"
                  {...form.register('email')}
                />
                {form.formState.errors.email && (
                  <p className="text-xs text-[#991B1B]">{form.formState.errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  {...form.register('password')}
                />
                {form.formState.errors.password && (
                  <p className="text-xs text-[#991B1B]">{form.formState.errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={form.formState.isSubmitting}
              >
                <LogIn className="h-4 w-4" />
                {form.formState.isSubmitting ? 'Signing In...' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
              <Link to="/" className="hover:text-[#0F2342] hover:underline">
                System Health
              </Link>
              <p>
                New member?{' '}
                <Link to="/register" className="font-medium text-[#2563EB] hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}