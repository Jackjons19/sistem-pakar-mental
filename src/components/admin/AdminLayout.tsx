import { useState } from 'react';
import {
  Brain,
  Calculator,
  ChevronRight,
  ExternalLink,
  Grid3X3,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useAdminAuth } from './AdminAuthContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/kondisi', label: 'Master Kondisi', icon: Brain, end: false },
  { to: '/admin/gejala', label: 'Gejala & Skala', icon: ListChecks, end: false },
  {
    to: '/admin/basis-pengetahuan',
    label: 'Basis Pengetahuan CF',
    icon: Grid3X3,
    end: false,
  },
  {
    to: '/admin/simulasi-cf',
    label: 'Simulasi Konsultasi',
    icon: Calculator,
    end: false,
  },
] as const;

const ROUTE_BREADCRUMBS: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/kondisi': 'Master Kondisi',
  '/admin/gejala': 'Gejala & Skala',
  '/admin/basis-pengetahuan': 'Basis Pengetahuan CF',
  '/admin/simulasi-cf': 'Simulasi Konsultasi',
};

export default function AdminLayout() {
  const { session, loading, logout, repository } = useAdminAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7F5] p-6">
        <div className="rounded-[6px] bg-white px-5 py-3.5 text-sm font-medium text-[#26352B]">
          Memverifikasi sesi administrator…
        </div>
      </div>
    );
  }

  if (!session || !session.isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate('/admin/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const isFixture = repository.mode === 'fixture';
  const currentBreadcrumb =
    ROUTE_BREADCRUMBS[location.pathname] ?? 'Administrator';

  // Vuestic-inspired Light Sidebar (#FFFFFF surface, 4px left accent bar on active)
  const sidebarNav = (
    <div className="flex h-full flex-col bg-white text-[#26352B]">
      <div className="flex h-16 items-center justify-between px-4 lg:hidden border-b border-[#DCE6DF]">
        <span className="text-sm font-bold text-[#26352B]">Menu Admin</span>
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setDrawerOpen(false)}
          className="rounded p-1.5 text-[#526458] hover:bg-[#ECF3EE]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        aria-label="Navigasi Administrator"
        className="flex-1 py-3 space-y-0.5"
      >
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex h-11 items-center gap-2.5 border-l-4 px-4 text-[14px] font-semibold transition-colors ${
                isActive
                  ? 'border-[#064E3B] bg-[#064E3B]/[0.08] text-[#064E3B]'
                  : 'border-transparent text-[#26352B] hover:bg-[#F4F7F5]'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-[#DCE6DF] p-3 space-y-1.5">
        <Link
          to="/"
          className="flex h-9 items-center justify-center gap-2 rounded border border-[#DCE6DF] bg-white px-3 text-xs font-semibold text-[#26352B] transition hover:bg-[#F4F7F5]"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[#526458]" />
          <span>Halaman Publik</span>
        </Link>
        <button
          type="button"
          disabled={loggingOut}
          onClick={() => void handleLogout()}
          className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded bg-[#B91C1C] px-3 text-xs font-semibold text-white transition hover:bg-[#991B1B] disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{loggingOut ? 'Keluar…' : 'Keluar'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F7F5] text-[#26352B]">
      {/* Vuestic-inspired 64px Pure White Flat Top Navbar */}
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 bg-white px-4 border-b border-[#DCE6DF]/70 lg:px-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-label="Buka menu navigasi"
            onClick={() => setDrawerOpen(true)}
            className="rounded p-1.5 text-[#26352B] hover:bg-[#F4F7F5] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/admin" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-[#064E3B] text-white">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-bold tracking-tight text-[#26352B]">
              MindCare <span className="font-semibold text-[#064E3B]">Admin</span>
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-semibold ${
              isFixture
                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                : 'bg-[#ECF3EE] text-[#064E3B]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isFixture ? 'bg-amber-500' : 'bg-[#064E3B]'
              }`}
            />
            {isFixture ? 'Development / Fixture Mode' : 'Supabase Live'}
          </span>

          <div className="hidden items-center gap-2 border-l border-[#DCE6DF] pl-3 sm:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#064E3B] text-xs font-bold text-white uppercase">
              {session.email.slice(0, 1)}
            </span>
            <span className="text-xs font-semibold text-[#26352B]">
              {session.email}
            </span>
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Desktop Light Sidebar (256px, sticky di bawah navbar 64px) */}
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-64 shrink-0 overflow-y-auto bg-white lg:block">
          {sidebarNav}
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/35"
              onClick={() => setDrawerOpen(false)}
            />
            <aside className="relative z-10 w-64 max-w-[82vw] bg-white shadow-lg">
              {sidebarNav}
            </aside>
          </div>
        )}

        {/* Main Content Column (Vuestic pattern: Breadcrumb -> Page Heading -> Flat Cards) */}
        <main className="min-w-0 flex-1 px-4 py-4 sm:px-6 sm:py-5">
          <nav
            aria-label="Breadcrumb"
            className="mb-2 flex items-center gap-1.5 text-[13px] text-[#526458]"
          >
            <Link to="/admin" className="hover:text-[#064E3B] hover:underline">
              Admin
            </Link>
            <ChevronRight className="h-3.5 w-3.5 text-[#8A9A90]" />
            <span className="font-semibold text-[#26352B]">
              {currentBreadcrumb}
            </span>
          </nav>

          <Outlet />
        </main>
      </div>
    </div>
  );
}
