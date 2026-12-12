import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '@/features/auth/auth.context';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { PublicLayout } from '@/layouts/PublicLayout';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { HomePage } from '@/pages/HomePage';
import { ExploreBooksPage } from '@/pages/ExploreBooksPage';
import { BookDetailsPage } from '@/pages/BookDetailsPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { AboutPage } from '@/pages/AboutPage';
import { ContactPage } from '@/pages/ContactPage';
import { FoundationHealthPage } from '@/pages/FoundationHealthPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { MemberPortalPage } from '@/pages/MemberPortalPage';
import { DashboardOverviewPage } from '@/pages/dashboard/DashboardOverviewPage';
import { CirculationWorkbenchPage } from '@/pages/dashboard/CirculationWorkbenchPage';
import { FinesNotificationsPage } from '@/pages/dashboard/FinesNotificationsPage';
import { ReportsPage } from '@/pages/dashboard/ReportsPage';
import { BooksManagementPage } from '@/pages/dashboard/BooksManagementPage';
import { CopiesManagementPage } from '@/pages/dashboard/CopiesManagementPage';
import { AuthorsManagementPage } from '@/pages/dashboard/AuthorsManagementPage';
import { CategoriesManagementPage } from '@/pages/dashboard/CategoriesManagementPage';
import { MembersManagementPage } from '@/pages/dashboard/MembersManagementPage';
import { StaffUsersPage } from '@/pages/dashboard/StaffUsersPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Library Website */}
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/books"
              element={
                <PublicLayout>
                  <ExploreBooksPage />
                </PublicLayout>
              }
            />
            <Route
              path="/books/:id"
              element={
                <PublicLayout>
                  <BookDetailsPage />
                </PublicLayout>
              }
            />
            <Route
              path="/categories"
              element={
                <PublicLayout>
                  <CategoriesPage />
                </PublicLayout>
              }
            />
            <Route
              path="/about"
              element={
                <PublicLayout>
                  <AboutPage />
                </PublicLayout>
              }
            />
            <Route
              path="/contact"
              element={
                <PublicLayout>
                  <ContactPage />
                </PublicLayout>
              }
            />
            <Route
              path="/health"
              element={
                <PublicLayout>
                  <FoundationHealthPage />
                </PublicLayout>
              }
            />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Member Portal */}
            <Route
              path="/portal"
              element={
                <PublicLayout>
                  <ProtectedRoute allowedRoles={['MEMBER', 'LIBRARIAN', 'ADMIN']}>
                    <MemberPortalPage />
                  </ProtectedRoute>
                </PublicLayout>
              }
            />

            {/* Management Dashboard (LIBRARIAN & ADMIN) */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <DashboardOverviewPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/circulation"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <CirculationWorkbenchPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/fines"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <FinesNotificationsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/reports"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <ReportsPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/books"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <BooksManagementPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/copies"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <CopiesManagementPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/authors"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <AuthorsManagementPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/categories"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <CategoriesManagementPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/members"
              element={
                <ProtectedRoute allowedRoles={['ADMIN', 'LIBRARIAN']}>
                  <DashboardLayout>
                    <MembersManagementPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <DashboardLayout>
                    <StaffUsersPage />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;