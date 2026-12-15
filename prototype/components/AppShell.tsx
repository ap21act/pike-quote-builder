'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  BadgePoundSterling,
  CalendarOff,
  CheckCircle2,
  FileSpreadsheet,
  Library,
  Menu,
  RotateCcw,
  Scale,
  Users,
  X,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { formatDate } from '@/lib/engine';
import { usePikeStore } from '@/lib/pike-store';

interface AppShellProps {
  headerLeft: React.ReactNode;
  headerRight?: React.ReactNode;
  footerText: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const PRIMARY_NAV = [
  { href: '/', label: 'Quotes', icon: FileSpreadsheet, match: (p: string) => p === '/' || p.startsWith('/quotes') },
  { href: '/customers', label: 'Customers', icon: Users, match: (p: string) => p.startsWith('/customers') },
];

const ADMIN_NAV = [
  { href: '/admin/price-lists', label: 'Price lists', icon: BadgePoundSterling },
  { href: '/admin/rules', label: 'Rules', icon: Scale },
  { href: '/admin/catalogue', label: 'Catalogue', icon: Library },
  { href: '/admin/non-working-days', label: 'Non-working days', icon: CalendarOff },
];

const ROLE_LABELS = { designer: 'Designer', admin: 'Admin', viewer: 'Viewer' } as const;

export function AppShell({
  headerLeft,
  headerRight,
  footerText,
  maxWidthClass = 'max-w-7xl',
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const { state, toasts, dismissToast, currentUser, setCurrentUser, resetDemoData, pushToast } = usePikeStore();
  const initials = currentUser.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2);

  const handleReset = () => {
    if (!window.confirm('Throw away every change made in this browser and reload the data from the data/ folder?')) return;
    resetDemoData();
    pushToast('Demo data reloaded from the data/ folder.', 'info');
  };
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const sidebarContent = (
    <>
      <div>
        <div className="px-2 pt-1 pb-5 flex items-start justify-between">
          <div>
            <Link
              href="/"
              className="text-xl font-bold font-headline text-primary tracking-tight block hover:opacity-90"
            >
              Pike Quote Builder
            </Link>
            <div className="text-xs text-on-surface-variant mt-1">
              Today is {formatDate(state.settings.todayIso)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
            className="md:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="space-y-1">
          {PRIMARY_NAV.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-150 ${
                  active
                    ? 'bg-secondary-container/60 text-primary font-bold'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="text-sm whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-5 pb-1 px-3">
            <span className="text-[11px] font-semibold tracking-wider text-on-surface-variant/80">
              Admin
            </span>
          </div>

          {ADMIN_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors duration-150 ${
                  active
                    ? 'bg-secondary-container/60 text-primary font-bold'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="text-sm whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-outline-variant/60 px-2 space-y-3">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-xs font-bold font-headline shrink-0"
          >
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="current-user" className="sr-only">
              Signed in as
            </label>
            <select
              id="current-user"
              value={currentUser.id}
              onChange={(e) => setCurrentUser(e.target.value)}
              className="w-full bg-transparent text-sm font-semibold text-on-surface truncate rounded border border-transparent hover:border-outline-variant focus:border-primary focus:outline-none py-0.5"
            >
              {state.users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
            <div className="text-xs text-on-surface-variant truncate px-0.5">{ROLE_LABELS[currentUser.role]}</div>
          </div>
        </div>
        {/* The demo is public, so say plainly what it is (spec 0001, AC-5). */}
        <p data-testid="prototype-notice" className="text-xs leading-snug text-on-surface-variant px-1">
          Prototype for a university brief. Rates are estimates, and your changes stay in this browser.
        </p>
        <button
          type="button"
          onClick={handleReset}
          className="flex items-center gap-2 text-xs text-on-surface-variant hover:text-on-surface px-1"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset demo data
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 bg-surface-container-low border-r border-outline-variant flex-col justify-between h-screen sticky top-0 p-4">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-on-surface/40"
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-60 max-w-[80vw] bg-surface-container-low border-r border-outline-variant flex flex-col justify-between min-h-screen p-4 z-10"
            >
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-surface linen-header sticky top-0 z-20 px-4 sm:px-6 py-3.5 flex flex-wrap justify-between items-center gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container"
            >
              <Menu className="w-5 h-5" />
            </button>
            {headerLeft}
          </div>
          {headerRight && <div className="flex flex-wrap items-center gap-2.5">{headerRight}</div>}
        </header>

        <main className={`flex-1 p-4 sm:p-6 ${maxWidthClass} w-full mx-auto space-y-6`}>
          {children}
        </main>

        <footer className="bg-surface border-t border-outline-variant px-6 py-3 flex flex-wrap justify-between items-center gap-4 text-xs text-on-surface-variant">
          <span>{footerText}</span>
          <div className="flex items-center gap-4">
            <span>Pike Textiles Ltd</span>
            <Link className="hover:text-on-surface transition-colors duration-150" href="/admin/price-lists">
              Price lists
            </Link>
            <Link className="hover:text-on-surface transition-colors duration-150" href="/admin/rules">
              Rules
            </Link>
            <Link className="hover:text-on-surface transition-colors duration-150" href="/admin/non-working-days">
              Calendar
            </Link>
          </div>
        </footer>
      </div>

      {/* Toast notifications */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm no-print">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.16 }}
              className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-primary text-on-primary shadow-lg text-xs font-medium border border-primary-container"
            >
              {toast.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-primary-fixed shrink-0" />}
              {toast.tone === 'warning' && <AlertTriangle className="w-4 h-4 text-warning-container shrink-0" />}
              {toast.tone === 'info' && <Info className="w-4 h-4 text-primary-fixed shrink-0" />}
              {toast.tone === 'error' && <AlertTriangle className="w-4 h-4 text-error-container shrink-0" />}
              <span className="flex-1">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="p-0.5 rounded hover:bg-primary-container"
                aria-label="Dismiss message"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
