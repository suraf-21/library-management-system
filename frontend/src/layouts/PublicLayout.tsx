import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, Menu, X } from 'lucide-react';
import { useAuth } from '@/features/auth/auth.context';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Explore Books', to: '/books' },
  { label: 'Categories', to: '/categories' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
];

export function PublicLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#0F2342]">
      {/* 1. Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#0F2342] text-white">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-[#0F2342]">LibraCore</span>
              <span className="hidden text-xs text-[#475569] sm:block">Editorial Digital Library</span>
            </div>
          </Link>

          <nav aria-label="Primary Navigation" className="hidden items-center gap-6 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `text-sm font-medium transition-colors ${
                    isActive ? 'text-[#2563EB]' : 'text-[#334155] hover:text-[#0F2342]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <Link
                  to={
                    user.role === 'ADMIN' || user.role === 'LIBRARIAN' ? '/dashboard' : '/portal'
                  }
                >
                  <Button type="button" variant="outline" size="sm">
                    {user.role === 'ADMIN' || user.role === 'LIBRARIAN'
                      ? 'Dashboard'
                      : 'Member Portal'}
                  </Button>
                </Link>
                <Badge variant="info">{user.role}</Badge>
                <Button type="button" variant="ghost" size="sm" onClick={() => void handleLogout()}>
                  Sign Out
                </Button>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button type="button" variant="ghost" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button type="button" size="sm">
                    Join Library
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#CBD5E1] bg-white text-[#0F2342] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E2E8F0] bg-white px-4 py-4 md:hidden">
            <nav className="flex flex-col space-y-3">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `text-sm font-medium ${
                      isActive ? 'text-[#2563EB]' : 'text-[#334155] hover:text-[#0F2342]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0] pt-4">
              {user ? (
                <>
                  <Link
                    to={
                      user.role === 'ADMIN' || user.role === 'LIBRARIAN' ? '/dashboard' : '/portal'
                    }
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Button type="button" size="sm" variant="outline">
                      Open Workspace
                    </Button>
                  </Link>
                  <Button type="button" size="sm" variant="ghost" onClick={() => void handleLogout()}>
                    Sign Out
                  </Button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button type="button" size="sm" variant="outline">
                      Sign In
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button type="button" size="sm">
                      Join Library
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* 11. Footer */}
      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-[#0F2342]" />
              <span className="text-base font-bold text-[#0F2342]">LibraCore</span>
            </div>
            <p className="text-sm leading-relaxed text-[#475569]">
              Thoughtful catalog access, reliable copy tracking, and clear member circulation for
              readers and librarians.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F2342]">
              Catalog
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#475569]">
              <li>
                <Link to="/books" className="hover:text-[#0F2342]">
                  Explore All Books
                </Link>
              </li>
              <li>
                <Link to="/categories" className="hover:text-[#0F2342]">
                  Browse Categories
                </Link>
              </li>
              <li>
                <Link to="/books?availableOnly=true" className="hover:text-[#0F2342]">
                  Available Copies
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F2342]">
              Library
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#475569]">
              <li>
                <Link to="/about" className="hover:text-[#0F2342]">
                  About LibraCore
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#0F2342]">
                  Contact &amp; Hours
                </Link>
              </li>
              <li>
                <Link to="/health" className="hover:text-[#0F2342]">
                  System Status
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F2342]">
              Member Access
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#475569]">
              <li>
                <Link to="/login" className="hover:text-[#0F2342]">
                  Member &amp; Staff Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#0F2342]">
                  Register for Membership
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#E2E8F0] bg-[#FAF8F5] px-4 py-4 text-center text-xs text-[#64748B]">
          LibraCore Digital Library Management System — Production Architecture
        </div>
      </footer>
    </div>
  );
}