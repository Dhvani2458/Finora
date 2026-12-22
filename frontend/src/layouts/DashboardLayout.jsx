import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from '../components/layout/Sidebar';
import { Topbar } from '../components/layout/Topbar';

const PAGE_META = {
  '/': { title: 'Dashboard', subtitle: 'Your live financial command center' },
  '/transactions': { title: 'Transactions', subtitle: 'Manage every income and expense record' },
  '/categories': { title: 'Categories', subtitle: 'Organize cash flow with custom icons & colors' },
  '/budgets': { title: 'Budgets', subtitle: 'Set spending limits and monitor utilization' },
  '/goals': { title: 'Savings Goals', subtitle: 'Track progress toward your financial milestones' },
  '/recurring': { title: 'Recurring Transactions', subtitle: 'Automated weekly, monthly & yearly schedules' },
  '/analytics': { title: 'Analytics & Reports', subtitle: 'Deep insights with CSV & PDF export' },
  '/notifications': { title: 'Notifications', subtitle: 'Budget warnings, milestones & automated events' },
  '/settings': { title: 'Profile & Settings', subtitle: 'Customize preferences, alerts & security' },
};

export const DashboardLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const meta = PAGE_META[pathname] || { title: 'Finora', subtitle: 'Smart Personal Finance Manager' };

  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-navy-950">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="lg:pl-64 min-h-screen flex flex-col">
        <Topbar onOpenMobile={() => setMobileOpen(true)} title={meta.title} subtitle={meta.subtitle} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
