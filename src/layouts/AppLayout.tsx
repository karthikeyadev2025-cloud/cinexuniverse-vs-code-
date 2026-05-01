import { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useNavigate, useParams, NavLink } from 'react-router-dom';
import { FileText, Tag, Camera, Image as ImageIcon, CalendarDays, DollarSign, ClipboardList, MapPin, Users, CheckSquare, Settings, Bell, Search, ChevronLeft, ChevronRight, LogOut, CircleUser as UserCircle, Info, CheckCircle, AlertTriangle, X, Clapperboard, Calendar, TrendingUp, type LucideIcon } from 'lucide-react';
import { CinexLogo } from '../components/ui/CinexLogo';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';
import { useProjectStore } from '../store/projectStore';
import { useAdminConfig } from '../lib/adminConfig';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '../components/ui/dropdown-menu';

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED_WIDTH = 64;
const TOPBAR_HEIGHT = 56;

interface NavSection {
  label: string;
  items: {
    icon: LucideIcon;
    label: string;
    path: (id: string) => string;
  }[];
}

// Maps each nav path segment to its admin flag key
const NAV_FLAGS: Record<string, string> = {
  breakdown:   'ai_breakdown_enabled',
  shotlist:    'shotlist_enabled',
  storyboard:  'storyboard_enabled',
  schedule:    'schedule_enabled',
  budget:      'budget_enabled',
  callsheets:  'callsheets_enabled',
  locations:   'locations_enabled',
  departments: 'departments_enabled',
  tasks:       'tasks_enabled',
  casting:     'casting_enabled',
  dood:        'dood_enabled',
  team:        'team_invites_enabled',
  analytics:   'analytics_enabled',
};

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Write',
    items: [
      { icon: FileText, label: 'Script Editor', path: (id) => `/app/projects/${id}/scripts` },
      { icon: Tag, label: 'Breakdown', path: (id) => `/app/projects/${id}/breakdown` },
    ],
  },
  {
    label: 'Visualize',
    items: [
      { icon: Camera, label: 'Shot List', path: (id) => `/app/projects/${id}/shotlist` },
      { icon: ImageIcon, label: 'Storyboard', path: (id) => `/app/projects/${id}/storyboard` },
    ],
  },
  {
    label: 'Plan',
    items: [
      { icon: CalendarDays, label: 'Schedule', path: (id) => `/app/projects/${id}/schedule` },
      { icon: DollarSign, label: 'Budget', path: (id) => `/app/projects/${id}/budget` },
      { icon: ClipboardList, label: 'Call Sheets', path: (id) => `/app/projects/${id}/callsheets` },
      { icon: MapPin, label: 'Locations', path: (id) => `/app/projects/${id}/locations` },
    ],
  },
  {
    label: 'Manage',
    items: [
      { icon: Users, label: 'Departments', path: (id) => `/app/projects/${id}/departments` },
      { icon: CheckSquare, label: 'Tasks', path: (id) => `/app/projects/${id}/tasks` },
      { icon: Clapperboard, label: 'Casting', path: (id) => `/app/projects/${id}/casting` },
      { icon: Calendar, label: 'Day Out of Days', path: (id) => `/app/projects/${id}/dood` },
      { icon: Users, label: 'Team', path: (id) => `/app/projects/${id}/team` },
      { icon: TrendingUp, label: 'Analytics', path: (id) => `/app/projects/${id}/analytics` },
    ],
  },
];

export function AppLayout() {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { config } = useAdminConfig();
  const { user, profile, signOut } = useAuthStore();
  const { currentProject } = useProjectStore();
  const navigate = useNavigate();
  const { id: projectId } = useParams<{ id: string }>();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!notifOpen) return;
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [notifOpen]);
  const effectiveProjectId = projectId ?? currentProject?.id ?? '';

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const sidebarWidth = sidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  const avatarInitials = profile?.display_name
    ? profile.display_name
        .split(' ')
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? '')
        .join('')
    : user?.email?.[0]?.toUpperCase() ?? 'U';

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: '#03050F',
        color: '#E8EAFF',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      {/* ── Sidebar ── */}
      <aside
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          width: sidebarWidth,
          backgroundColor: 'rgba(5,5,10,0.98)',
          borderRight: '1px solid rgba(212,175,55,0.1)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 50,
          transition: 'width 0.22s cubic-bezier(0.4,0,0.2,1)',
          overflowX: 'hidden',
        }}
      >
        {/* Logo + project breadcrumb */}
        <div
          style={{
            height: TOPBAR_HEIGHT + 8,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: sidebarCollapsed ? '0 14px' : '0 20px',
            borderBottom: '1px solid rgba(212,175,55,0.08)',
            flexShrink: 0,
          }}
        >
          <Link to="/app" style={{ textDecoration: 'none', overflow: 'hidden' }}>
            {sidebarCollapsed ? (
              <CinexLogo variant="mark" size="sm" scheme="gold" />
            ) : (
              <CinexLogo size="sm" scheme="gold" />
            )}
          </Link>

          {!sidebarCollapsed && currentProject && (
            <div
              style={{
                marginTop: 4,
                fontSize: '0.72rem',
                color: 'rgba(232,234,255,0.4)',
                letterSpacing: '0.04em',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                paddingLeft: 2,
              }}
            >
              <span style={{ color: 'rgba(212,175,55,0.5)', marginRight: 4 }}>▶</span>
              {currentProject.name}
            </div>
          )}
        </div>

        {/* Nav sections */}
        <nav
          style={{
            flex: 1,
            overflowY: 'auto',
            overflowX: 'hidden',
            padding: '12px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {NAV_SECTIONS.map((section) => (
            <div key={section.label} style={{ marginBottom: 4 }}>
              {!sidebarCollapsed && (
                <div
                  style={{
                    fontSize: '0.65rem',
                    fontWeight: 600,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color: 'rgba(232,234,255,0.28)',
                    padding: '8px 10px 4px',
                  }}
                >
                  {section.label}
                </div>
              )}
              {section.items.map((item) => {
                const to = effectiveProjectId ? item.path(effectiveProjectId) : '#';
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.label}
                    to={to}
                    title={sidebarCollapsed ? item.label : undefined}
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: sidebarCollapsed ? '9px 14px' : '9px 10px',
                      borderRadius: 8,
                      textDecoration: 'none',
                      fontSize: '0.84rem',
                      fontWeight: isActive ? 500 : 400,
                      color: isActive ? '#D4AF37' : 'rgba(232,234,255,0.65)',
                      backgroundColor: isActive ? 'rgba(212,175,55,0.12)' : 'transparent',
                      transition: 'color 0.15s ease, background-color 0.15s ease',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                    })}
                    onMouseEnter={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      if (!el.getAttribute('data-active')) {
                        el.style.backgroundColor = 'rgba(212,175,55,0.06)';
                        el.style.color = 'rgba(232,234,255,0.9)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      const el = e.currentTarget as HTMLElement;
                      if (!el.getAttribute('data-active')) {
                        el.style.backgroundColor = '';
                        el.style.color = '';
                      }
                    }}
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          size={16}
                          strokeWidth={isActive ? 2 : 1.75}
                          style={{ flexShrink: 0, color: isActive ? '#D4AF37' : undefined }}
                        />
                        {!sidebarCollapsed && item.label}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}

          {/* Settings link */}
          <div style={{ marginTop: 4 }}>
            {!sidebarCollapsed && (
              <div
                style={{
                  fontSize: '0.65rem',
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'rgba(232,234,255,0.28)',
                  padding: '8px 10px 4px',
                }}
              >
                Account
              </div>
            )}
            <NavLink
              to="/app/settings"
              title={sidebarCollapsed ? 'Settings' : undefined}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: sidebarCollapsed ? '9px 14px' : '9px 10px',
                borderRadius: 8,
                textDecoration: 'none',
                fontSize: '0.84rem',
                fontWeight: isActive ? 500 : 400,
                color: isActive ? '#D4AF37' : 'rgba(232,234,255,0.65)',
                backgroundColor: isActive ? 'rgba(212,175,55,0.12)' : 'transparent',
                transition: 'color 0.15s ease, background-color 0.15s ease',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
              })}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.backgroundColor = 'rgba(212,175,55,0.06)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLElement;
                el.style.backgroundColor = '';
              }}
            >
              {({ isActive }) => (
                <>
                  <Settings
                    size={16}
                    strokeWidth={isActive ? 2 : 1.75}
                    style={{ flexShrink: 0, color: isActive ? '#D4AF37' : undefined }}
                  />
                  {!sidebarCollapsed && 'Settings'}
                </>
              )}
            </NavLink>
          </div>
        </nav>

        {/* Collapse toggle */}
        <button
          onClick={toggleSidebar}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
            gap: 8,
            padding: sidebarCollapsed ? '12px 14px' : '12px 16px',
            background: 'none',
            border: 'none',
            borderTop: '1px solid rgba(212,175,55,0.08)',
            cursor: 'pointer',
            color: 'rgba(232,234,255,0.35)',
            fontSize: '0.78rem',
            transition: 'color 0.15s ease',
            width: '100%',
            flexShrink: 0,
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = '#D4AF37';
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = 'rgba(232,234,255,0.35)';
          }}
        >
          {sidebarCollapsed ? (
            <ChevronRight size={16} strokeWidth={1.75} />
          ) : (
            <>
              <ChevronLeft size={16} strokeWidth={1.75} />
              <span>Collapse</span>
            </>
          )}
        </button>
      </aside>

      {/* ── Main area ── */}
      <div
        style={{
          marginLeft: sidebarWidth,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          transition: 'margin-left 0.22s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {/* Top bar */}
        <header
          style={{
            height: TOPBAR_HEIGHT,
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 20,
            paddingRight: 20,
            backgroundColor: 'rgba(5,5,10,0.85)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(212,175,55,0.08)',
            flexShrink: 0,
            position: 'sticky',
            top: 0,
            zIndex: 40,
          }}
        >
          {/* Search */}
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
            <button
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '7px 16px',
                borderRadius: 10,
                border: '1px solid rgba(212,175,55,0.12)',
                backgroundColor: 'rgba(212,175,55,0.04)',
                color: 'rgba(232,234,255,0.35)',
                cursor: 'text',
                fontSize: '0.84rem',
                width: 320,
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.borderColor = 'rgba(212,175,55,0.25)';
                el.style.backgroundColor = 'rgba(212,175,55,0.07)';
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.borderColor = 'rgba(212,175,55,0.12)';
                el.style.backgroundColor = 'rgba(212,175,55,0.04)';
              }}
              onClick={() => useUIStore.getState().setCommandOpen(true)}
            >
              <Search size={14} strokeWidth={1.75} />
              <span style={{ flex: 1, textAlign: 'left' }}>Search anything…</span>
              <kbd
                style={{
                  fontSize: '0.7rem',
                  padding: '2px 6px',
                  borderRadius: 5,
                  border: '1px solid rgba(232,234,255,0.15)',
                  color: 'rgba(232,234,255,0.3)',
                  fontFamily: 'inherit',
                  lineHeight: 1.5,
                }}
              >
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Notification bell */}
            <div ref={notifRef} style={{ position: 'relative' }}>
              <button
                onClick={() => { setNotifOpen((v) => !v); setNotifRead(true); }}
                style={{
                  width: 36, height: 36, borderRadius: 8,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: notifOpen ? 'rgba(212,175,55,0.1)' : 'none',
                  border: notifOpen ? '1px solid rgba(212,175,55,0.2)' : 'none',
                  cursor: 'pointer',
                  color: notifOpen ? '#D4AF37' : 'rgba(255,255,255,0.5)',
                  position: 'relative',
                  transition: 'color 0.15s ease, background-color 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!notifOpen) { (e.currentTarget as HTMLButtonElement).style.color = '#D4AF37'; (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'rgba(212,175,55,0.08)'; }
                }}
                onMouseLeave={(e) => {
                  if (!notifOpen) { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,255,255,0.5)'; (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'; }
                }}
              >
                <Bell size={18} strokeWidth={1.75} />
                {!notifRead && (
                  <span style={{ position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: '50%', backgroundColor: '#D4AF37', border: '1.5px solid #050505' }} />
                )}
              </button>

              {/* Notification dropdown */}
              {notifOpen && (
                <div
                  style={{
                    position: 'absolute', top: 44, right: 0, width: 320, zIndex: 200,
                    background: '#121212', border: '1px solid rgba(212,175,55,0.14)',
                    borderRadius: 12, boxShadow: '0 20px 60px rgba(0,0,0,0.8)',
                    overflow: 'hidden',
                  }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px 12px', borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#FFFFFF', letterSpacing: '0.03em' }}>Notifications</span>
                    <button onClick={() => setNotifOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.35)', padding: 2, display: 'flex' }}>
                      <X size={14} />
                    </button>
                  </div>

                  {/* Items */}
                  <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                    {[
                      { icon: CheckCircle, color: '#22c55e', title: 'Storyboard export ready', time: '2 min ago', desc: 'Your storyboard PDF has been generated.' },
                      { icon: Info, color: '#D4AF37', title: 'AI credits refreshed', time: '1 hr ago', desc: 'Your monthly token allowance has been reset.' },
                      { icon: AlertTriangle, color: '#f59e0b', title: 'Call sheet unread', time: '3 hr ago', desc: '2 crew members have not opened today\'s call sheet.' },
                    ].map(({ icon: Icon, color, title, time, desc }, idx) => (
                      <div
                        key={idx}
                        style={{ display: 'flex', gap: 12, padding: '12px 16px', cursor: 'pointer', borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(212,175,55,0.04)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                      >
                        <div style={{ width: 32, height: 32, borderRadius: 8, background: `rgba(${color === '#22c55e' ? '34,197,94' : color === '#D4AF37' ? '212,175,55' : '245,158,11'},0.12)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <Icon size={15} style={{ color }} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 2 }}>
                            <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{title}</span>
                            <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.3)', flexShrink: 0 }}>{time}</span>
                          </div>
                          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.45)', lineHeight: 1.4, margin: 0 }}>{desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Footer */}
                  <div style={{ padding: '10px 16px', borderTop: '1px solid rgba(212,175,55,0.08)', textAlign: 'center' }}>
                    <button style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.78rem', color: '#D4AF37', fontWeight: 500 }}>
                      View all notifications
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Avatar dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 8,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: profile?.avatar_url
                      ? 'none'
                      : 'linear-gradient(135deg, rgba(212,175,55,0.25) 0%, rgba(26,216,214,0.15) 100%)',
                    border: '1px solid rgba(212,175,55,0.2)',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    padding: 0,
                    transition: 'border-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(212,175,55,0.5)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(212,175,55,0.2)';
                  }}
                >
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.display_name ?? 'User'}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span
                      style={{
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#D4AF37',
                        letterSpacing: '0.04em',
                        userSelect: 'none',
                      }}
                    >
                      {avatarInitials}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" style={{ minWidth: 180 }}>
                <DropdownMenuLabel>
                  {profile?.display_name ?? user?.email ?? 'Account'}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/app/settings')}>
                  <UserCircle size={15} strokeWidth={1.75} />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/app/settings')}>
                  <Settings size={15} strokeWidth={1.75} />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  style={{ color: '#FF6448' }}
                >
                  <LogOut size={15} strokeWidth={1.75} />
                  Sign Out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page content */}
        <main
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: 28,
            minHeight: 0,
          }}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
