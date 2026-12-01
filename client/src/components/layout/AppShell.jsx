import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  MessageSquare,
  Package,
  Ticket,
  Inbox,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Headphones,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export default function AppShell({ children }) {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isStaff = ['support', 'admin'].includes(user?.role);
  const isAdmin = user?.role === 'admin';

  const navItems = [
    { to: '/chat', label: 'Support Chat', icon: MessageSquare, show: true },
    { to: '/orders', label: 'My Orders', icon: Package, show: true },
    { to: '/tickets', label: 'My Tickets', icon: Ticket, show: !isStaff },
    { to: '/dashboard', label: 'Ticket Queue', icon: Inbox, show: isStaff },
    { to: '/admin', label: 'Admin Overview', icon: ShieldCheck, show: isAdmin },
  ].filter((item) => item.show);

  const isActive = (path) =>
    location.pathname === path || (path === '/dashboard' && location.pathname.startsWith('/tickets/'));

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 w-56">
      <div>
        {/* Brand Header */}
        <div className="flex h-13 items-center gap-2.5 border-b border-slate-200 px-4 py-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-700 text-white">
            <Headphones className="h-4 w-4" strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-slate-900 leading-none">
              ShopAssist
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-none">Customer Support</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-2.5 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-brand-50 text-brand-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 flex-shrink-0 ${
                    active ? 'text-brand-700' : 'text-slate-400'
                  }`}
                  strokeWidth={1.75}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Footer */}
      {user && (
        <div className="border-t border-slate-200 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-slate-900">{user.name}</p>
              <p className="truncate text-[11px] text-slate-500 capitalize">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-700 transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full">
            <SidebarContent />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="ml-2 mt-3 flex h-8 w-8 items-center justify-center rounded-md bg-white text-slate-600 border border-slate-200"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Mobile Top Bar */}
        <header className="flex h-12 items-center justify-between border-b border-slate-200 bg-white px-4 md:hidden flex-shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-slate-900">ShopAssist</span>
          </div>
          {user && (
            <span className="text-xs text-slate-500 capitalize">{user.role}</span>
          )}
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
