import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import {
  LayoutDashboard, Users, CreditCard, ToggleLeft, ShieldAlert,
  Activity, Megaphone, Settings, LogOut, Bell, ChevronRight,
  AlertTriangle, RefreshCw, UserX, Key, Wallet, Globe,
} from 'lucide-react';
import { CinexLogo } from '../ui/CinexLogo';
import type { User } from '@supabase/supabase-js';

export type AdminPage =
  | 'dashboard' | 'users' | 'subscriptions' | 'flags'
  | 'security' | 'health' | 'announcements' | 'settings'
  | 'integrations' | 'payments' | 'content' | 'casting' | 'activity';

const NAV_ITEMS: { id: AdminPage; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard',     label: 'Dashboard',        icon: LayoutDashboard },
  { id: 'users',         label: 'Users',             icon: Users },
  { id: 'subscriptions', label: 'Revenue & Billing', icon: CreditCard },
  { id: 'casting',       label: 'Casting Agency',    icon: UserX },
  { id: 'activity',      label: 'User Activity',     icon: Activity },
  { id: 'flags',         label: 'Feature Flags',     icon: ToggleLeft },
  { id: 'security',      label: 'Security',          icon: ShieldAlert },
  { id: 'health',        label: 'System Health',     icon: Activity },
  { id: 'announcements', label: 'Announcements',     icon: Megaphone },
  { id: 'content',       label: 'Website Content',   icon: Globe },
  { id: 'integrations',  label: 'AI Integrations',   icon: Key },
  { id: 'payments',      label: 'Payment Gateways',  icon: Wallet },
  { id: 'settings',      label: 'Settings',          icon: Settings },
];

interface Props {
  children: ReactNode;
  activePage: AdminPage;
  onNavigate: (page: AdminPage) => void;
  user: User;
  onSignOut: () => void;
  impersonating?: { email: string } | null;
  onStopImpersonation?: () => void;
  alertCount?: number;
}

function ISTClock() {
  const [time, setTime] = useState('');
  useEffect(() => {
    const tick = () => {
      const now = new Date().toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
      setTime(now + ' IST');
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span style={{ color: 'rgba(212,175,55,0.7)', fontSize: '11px', fontVariantNumeric: 'tabular-nums' }}>{time}</span>;
}

const PAGE_LABELS: Record<AdminPage, string> = {
  dashboard: 'Dashboard',
  users: 'User Management',
  subscriptions: 'Revenue & Billing',
  casting: 'Casting Agency Management',
  activity: 'User Activity — Blind Entry',
  flags: 'Feature Flags & A/B Tests',
  security: 'Security Center',
  health: 'System Health',
  announcements: 'Announcements',
  content: 'Website Content Manager',
  integrations: 'AI Integrations',
  payments: 'Payment Gateways',
  settings: 'Platform Settings',
};

export function AdminLayout({ children, activePage, onNavigate, user, onSignOut, impersonating, onStopImpersonation, alertCount = 0 }: Props) {
  return (
    <div className="min-h-screen flex" style={{ background: '#050505', color: '#FFFFFF' }}>
      {/* Impersonation banner */}
      {impersonating && (
        <div
          className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-2 text-sm font-semibold"
          style={{ background: 'linear-gradient(to right, #d97706, #f59e0b)', color: '#000' }}
        >
          <div className="flex items-center gap-2">
            <UserX size={15} />
            Impersonating: {impersonating.email}
          </div>
          <button
            onClick={onStopImpersonation}
            className="flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold"
            style={{ background: 'rgba(0,0,0,0.25)' }}
          >
            <RefreshCw size={11} /> Exit
          </button>
        </div>
      )}

      {/* Sidebar */}
      <aside
        className="flex-shrink-0 flex flex-col h-screen sticky top-0"
        style={{
          width: '260px',
          background: 'linear-gradient(180deg, #0D0D0D 0%, #050505 100%)',
          borderRight: '1px solid rgba(212,175,55,0.12)',
        }}
      >
        {/* Logo */}
        <div
          className="flex items-center px-5 py-5"
          style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}
        >
          <CinexLogo variant="admin" size="sm" scheme="gold" />
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <div className="mb-2 px-3 text-[9px] uppercase tracking-widest" style={{ color: 'rgba(212,175,55,0.3)' }}>
            Command Center
          </div>
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl mb-0.5 text-sm transition-all duration-200 text-left group"
                style={{
                  background: active ? 'rgba(212,175,55,0.12)' : 'transparent',
                  color: active ? '#D4AF37' : 'rgba(232,234,255,0.5)',
                  border: active ? '1px solid rgba(212,175,55,0.2)' : '1px solid transparent',
                }}
                onMouseEnter={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = 'rgba(212,175,55,0.06)';
                    e.currentTarget.style.color = 'rgba(232,234,255,0.8)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!active) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'rgba(232,234,255,0.5)';
                  }
                }}
              >
                <Icon size={15} />
                <span className="flex-1">{label}</span>
                {id === 'health' && alertCount > 0 && (
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                    style={{ background: '#C0392B', color: '#fff' }}
                  >
                    {alertCount}
                  </span>
                )}
                {active && <ChevronRight size={12} style={{ color: '#D4AF37' }} />}
              </button>
            );
          })}
        </nav>

        {/* User info at bottom */}
        <div
          className="px-4 py-4"
          style={{ borderTop: '1px solid rgba(212,175,55,0.08)' }}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className="h-8 w-8 rounded-full grid place-items-center flex-shrink-0 text-xs font-bold"
              style={{ background: 'linear-gradient(135deg, rgba(212,175,55,0.3), rgba(212,175,55,0.1))', color: '#D4AF37', border: '1px solid rgba(212,175,55,0.3)' }}
            >
              {(user.email?.[0] ?? 'A').toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate" style={{ color: '#E8EAFF' }}>{user.email}</div>
              <div className="text-[9px] uppercase tracking-widest" style={{ color: 'rgba(212,175,55,0.5)' }}>Super Admin</div>
            </div>
          </div>
          <button
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-colors"
            style={{
              background: 'rgba(192,57,43,0.08)',
              border: '1px solid rgba(192,57,43,0.2)',
              color: 'rgba(192,57,43,0.8)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(192,57,43,0.15)';
              e.currentTarget.style.color = '#E74C3C';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(192,57,43,0.08)';
              e.currentTarget.style.color = 'rgba(192,57,43,0.8)';
            }}
          >
            <LogOut size={12} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        {/* Topbar */}
        <header
          className="flex-shrink-0 flex items-center justify-between px-8 py-4"
          style={{
            background: 'rgba(5,5,5,0.97)',
            borderBottom: '1px solid rgba(212,175,55,0.1)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div className="flex items-center gap-2 text-sm" style={{ color: 'rgba(232,234,255,0.35)' }}>
            <span>Admin</span>
            <ChevronRight size={12} />
            <span style={{ color: 'rgba(232,234,255,0.75)' }}>{PAGE_LABELS[activePage]}</span>
          </div>
          <div className="flex items-center gap-5">
            <ISTClock />
            <button
              className="relative p-2 rounded-lg transition-colors"
              style={{ color: 'rgba(232,234,255,0.4)' }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#D4AF37'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(232,234,255,0.4)'; }}
            >
              <Bell size={16} />
              {alertCount > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full text-[9px] font-bold grid place-items-center"
                  style={{ background: '#C0392B', color: '#fff' }}
                >
                  {alertCount}
                </span>
              )}
            </button>
            <div
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg"
              style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}
            >
              <AlertTriangle size={10} />
              Privileged Session
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-8" style={{ paddingTop: impersonating ? '56px' : undefined }}>
          {children}
        </main>
      </div>
    </div>
  );
}
