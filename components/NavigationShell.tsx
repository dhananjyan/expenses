'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard, ReceiptText, Tags, LogOut, Loader2, Landmark, 
  User as UserIcon, PiggyBank, HandCoins, Users, Wallet 
} from 'lucide-react';

export default function NavigationShell({ 
  children, 
  username,
  role,
  permissions
}: { 
  children: React.ReactNode; 
  username: string | null;
  role: 'admin' | 'member' | null;
  permissions: any;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const isLoginPage = pathname === '/login';

  const allNavItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard, key: 'dashboard' },
    { name: 'Expenses', href: '/expenses', icon: ReceiptText, key: 'expenses' },
    { name: 'Categories', href: '/categories', icon: Tags, key: 'categories' },
    { name: 'Income', href: '/income', icon: Wallet, key: 'income' },
    { name: 'Savings', href: '/savings', icon: PiggyBank, key: 'savings' },
    { name: 'Loans', href: '/loans', icon: HandCoins, key: 'loans' },
    { name: 'Users', href: '/users', icon: Users, key: 'users' },
  ];

  // Filter items based on user role and permissions
  const navItems = allNavItems.filter((item) => {
    if (role === 'admin') return true;
    if (item.key === 'users') return false; // Only admin can access users page
    if (!permissions) return false;
    const modulePerm = permissions[item.key as keyof typeof permissions];
    return modulePerm?.view === true;
  });

  const handleLogout = async () => {
    if (confirm('Are you sure you want to log out?')) {
      setLoggingOut(true);
      try {
        const res = await fetch('/api/auth', { method: 'DELETE' });
        if (res.ok) {
          router.refresh();
          router.push('/login');
        }
      } catch (err) {
        console.error('Logout failed:', err);
      } finally {
        setLoggingOut(false);
      }
    }
  };

  // If on the login page, render clean without navigation chrome
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Get current page title for top bar
  const currentTitle = navItems.find((item) => item.href === pathname)?.name || 'Tracker';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 border-r border-slate-800 p-6 flex-shrink-0">
        <div className="flex items-center gap-3 mb-8 px-2">
          <div className="w-10 h-10 bg-gradient-to-tr from-indigo-500 to-violet-500 rounded-xl flex items-center justify-center shadow-md shadow-indigo-500/10">
            <Landmark className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-bold text-white tracking-wide">Home Expenses</h2>
            <p className="text-xs text-slate-400">Daily tracker</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all group ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-500/15 to-violet-500/15 text-indigo-400 border-l-4 border-indigo-500'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform group-hover:scale-105 ${isActive ? 'text-indigo-400' : 'text-slate-400'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="pt-6 border-t border-slate-850">
          {username && (
            <div className="flex items-center gap-3 px-4 py-3 mb-3 bg-slate-950/40 border border-slate-850/40 rounded-xl select-none">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <UserIcon className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Logged In As</p>
                <p className="text-xs font-bold text-white truncate">{username}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center gap-3 px-4 py-3 text-slate-450 hover:text-red-400 hover:bg-red-500/5 rounded-xl font-medium transition-all cursor-pointer disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <LogOut className="w-5 h-5" />
            )}
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="bg-slate-900/60 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-3 md:hidden">
            <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 to-violet-500 rounded-lg flex items-center justify-center">
              <Landmark className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg font-bold text-white">Home Expenses</h1>
          </div>
          <h2 className="hidden md:block text-xl font-bold text-white tracking-tight">{currentTitle}</h2>
          
          <div className="md:hidden flex items-center gap-2">
            {username && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-950/60 border border-slate-850 rounded-xl text-[11px] font-semibold text-slate-300">
                <UserIcon className="w-3 h-3 text-indigo-400" />
                <span>{username}</span>
              </span>
            )}
            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              aria-label="Log out"
            >
              {loggingOut ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <LogOut className="w-5 h-5" />
              )}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-8 pb-24 md:pb-8 overflow-y-auto">
          <div className="max-w-5xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-900/90 backdrop-blur-lg border-t border-slate-800 px-4 py-2 flex justify-around items-center z-45">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-1.5 px-3 rounded-xl transition-all ${
                isActive ? 'text-indigo-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold tracking-wide uppercase">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
