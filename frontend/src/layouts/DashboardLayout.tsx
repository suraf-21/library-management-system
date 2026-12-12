import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookCopy,
  BookOpen,
  ChevronRight,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '@/features/auth/auth.context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface NavEntry {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
  adminOnly?: boolean;
}

const DASHBOARD_NAV: NavEntry[] = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Circulation', to: '/dashboard/circulation', icon: ArrowLeftRight },
  { label: 'Fines & Notices', to: '/dashboard/fines', icon: Bell },
  { label: 'Reports', to: '/dashboard/reports', icon: BarChart3 },
  { label: 'Books', to: '/dashboard/books', icon: BookOpen },
  { label: 'Book Copies', to: '/dashboard/copies', icon: BookCopy },
  { label: 'Authors', to: '/dashboard/authors', icon: UserCog },
  { label: 'Categories', to: '/dashboard/categories', icon: FolderTree },
  { label: 'Members', to: '/dashboard/members', icon: Users },
  { label: 'Staff & Users', to: '/dashboard/users', icon: Shield, adminOnly: true },
];

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleNav = DASHBOARD_NAV.filter((item) => !item.adminOnly || user?.role === 'ADMIN');

  const activeEntry =
    visibleNav.find((item) =>
      item.to === '/dashboard'
        ? location.pathname === '/dashboard'
        : location.pathname.startsWith(item.to),
    ) ?? visibleNav[0];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav aria-label="Management Sidebar" className="space-y-1">
      {visibleNav.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/dashboard'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-[#0F2342] text-white shadow-xs'
                  : 'text-[#334155] hover:bg-[#F1F3F6] hover:text-[#0F2342]'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF8F5] text-[#0F2342]">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#E2E8F0] bg-white lg:flex">
        <div>
          <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] px-5 py-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F2342] text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#0F2342]">LibraCore</span>
              <p className="text-[11px] font-medium text-[#64748B]">Staff Operations</p>
            </div>
          </div>
          <div className="p-4">
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              Circulation &amp; Inventory
            </p>
            <SidebarLinks />
          </div>
        </div>

        <div className="space-y-3 border-t border-[#E2E8F0] p-4">
          <Link
            to="/"
            className="flex items-center justify-between rounded-md border border-[#E2E8F0] bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#0F2342] hover:border-[#2563EB]"
          >
            <span>Public Catalog</span>
            <ExternalLink className="h-3.5 w-3.5 text-[#64748B]" />
          </Link>
          <div className="rounded-md bg-[#F8FAFC] p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-[#0F2342]">{user?.fullName}</p>
              {user && <Badge variant="info">{user.role}</Badge>}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[#64748B]">{user?.email}</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleLogout()}
              className="mt-2 w-full justify-start px-2 text-xs text-[#991B1B] hover:bg-[#FEF2F2] hover:text-[#991B1B]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0F2342]/40 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-50 flex w-72 flex-col justify-between bg-white p-4 shadow-xl">
            <div>
              <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#0F2342] text-white">
                    <BookOpen className="h-4 w-4" />
                  </div>
                  <span className="font-bold text-[#0F2342]">LibraCore Staff</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close sidebar"
                  className="rounded-md p-1 text-[#475569] hover:bg-[#F1F3F6]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SidebarLinks onNavigate={() => setSidebarOpen(false)} />
            </div>

            <div className="border-t border-[#E2E8F0] pt-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleLogout()}
                className="w-full"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E2E8F0] bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F2342] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
              <Link to="/dashboard" className="hover:text-[#0F2342]">
                Management
              </Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#0F2342]">{activeEntry?.label ?? 'Overview'}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/books">
              <Button type="button" variant="outline" size="sm">
                View Public Site
              </Button>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}