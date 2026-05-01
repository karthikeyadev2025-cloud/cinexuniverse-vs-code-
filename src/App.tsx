import { Component, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import { supabase } from './lib/supabase';
import { useAuthStore } from './store/authStore';
import { useUIStore } from './store/uiStore';
import { useAdminConfig } from './lib/adminConfig';
import { Toaster } from './components/ui/toaster';
import { MarketingLayout }  from './layouts/MarketingLayout';
import { AppLayout }        from './layouts/AppLayout';
import { AdminShellLayout } from './layouts/AdminShellLayout';
import HomePage        from './pages/marketing/HomePage';
import PricingPage     from './pages/marketing/PricingPage';
import ChangelogPage   from './pages/marketing/ChangelogPage';
import EnterprisePage  from './pages/marketing/EnterprisePage';
import StatusPage      from './pages/marketing/StatusPage';
import LoginPage           from './pages/auth/LoginPage';
import SignupPage          from './pages/auth/SignupPage';
import OnboardingPage      from './pages/auth/OnboardingPage';
import AuthCallbackPage    from './pages/auth/AuthCallbackPage';
import ForgotPasswordPage  from './pages/auth/ForgotPasswordPage';
import AppDashboard    from './pages/app/AppDashboard';
import ScriptsPage     from './pages/app/ScriptsPage';
import BreakdownPage   from './pages/app/BreakdownPage';
import ShotListPage    from './pages/app/ShotListPage';
import StoryboardPage  from './pages/app/StoryboardPage';
import SchedulePage    from './pages/app/SchedulePage';
import BudgetPage      from './pages/app/BudgetPage';
import CallSheetsPage  from './pages/app/CallSheetsPage';
import LocationsPage   from './pages/app/LocationsPage';
import DepartmentsPage from './pages/app/DepartmentsPage';
import TasksPage       from './pages/app/TasksPage';
import SettingsPage    from './pages/app/SettingsPage';
import CastingPage     from './pages/app/CastingPage';
import DoodPage        from './pages/app/DoodPage';
import AnalyticsPage   from './pages/app/AnalyticsPage';
import TeamPage        from './pages/app/TeamPage';
import CastingEnrollPage from './pages/CastingEnrollPage';
import { AdminPanel }  from './components/admin/AdminPanel';

const GOLD = '#D4AF37'; const VOID = '#03050F';

// ── Error Boundary ─────────────────────────────────────────────────────────
class ErrorBoundary extends Component<{children:ReactNode},{error:Error|null}> {
  state = { error: null };
  static getDerivedStateFromError(e: Error) { return { error: e }; }
  render() {
    if (this.state.error) return (
      <div style={{ minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:16,padding:24,background:VOID,color:'#E8EAFF' }}>
        <div style={{ fontSize:40 }}>🎬</div>
        <h1 style={{ color:GOLD,fontSize:22,fontWeight:700 }}>Something went wrong</h1>
        <p style={{ color:'rgba(232,234,255,0.5)',fontSize:14 }}>Please refresh the page</p>
        <pre style={{ fontSize:11,color:'rgba(255,100,72,0.7)',background:'rgba(255,100,72,0.06)',border:'1px solid rgba(255,100,72,0.15)',borderRadius:8,padding:'10px 16px',maxWidth:400,overflow:'auto' }}>
          {(this.state.error as Error).message}
        </pre>
        <button onClick={()=>window.location.reload()} style={{ background:GOLD,color:VOID,border:'none',borderRadius:8,padding:'10px 24px',fontWeight:700,cursor:'pointer',fontSize:14 }}>
          Reload
        </button>
      </div>
    );
    return this.props.children;
  }
}

// ── Maintenance Gate ────────────────────────────────────────────────────────
function MaintenanceGate({ children }: { children: ReactNode }) {
  const { config } = useAdminConfig();
  const { profile } = useAuthStore();
  if (config.site_maintenance_mode && !profile?.is_admin) return (
    <div style={{ minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:20,padding:24,background:VOID,color:'#E8EAFF',textAlign:'center' }}>
      <div style={{ fontSize:56 }}>🎬</div>
      <div style={{ fontFamily:'Cormorant Garamond,serif',fontSize:'clamp(28px,5vw,48px)',fontWeight:700,color:GOLD }}>CINEX Universe</div>
      <div style={{ fontSize:22,fontWeight:600,color:'#E8EAFF' }}>Under Maintenance</div>
      <p style={{ color:'rgba(232,234,255,0.5)',fontSize:15,maxWidth:440,lineHeight:1.7 }}>
        {config.maintenance_message || 'We are performing scheduled maintenance. We will be back shortly.'}
      </p>
      <div style={{ fontSize:12,color:'rgba(212,175,55,0.4)',marginTop:8 }}>{config.support_email || 'support@cinexuniverse.com'}</div>
    </div>
  );
  return <>{children}</>;
}

// ── Feature Gate ────────────────────────────────────────────────────────────
function FeatureGate({ flag, children }: { flag: keyof import('./lib/adminConfig').AdminConfig; children: ReactNode }) {
  const { config } = useAdminConfig();
  if (!config[flag]) return (
    <div style={{ display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:'60vh',gap:16,color:'#E8EAFF',textAlign:'center',padding:32 }}>
      <div style={{ width:56,height:56,borderRadius:'50%',background:'rgba(212,175,55,0.1)',border:'1px solid rgba(212,175,55,0.2)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24 }}>🚧</div>
      <h2 style={{ fontSize:20,fontWeight:700,color:GOLD }}>Feature Unavailable</h2>
      <p style={{ color:'rgba(232,234,255,0.45)',fontSize:14,maxWidth:360,lineHeight:1.6 }}>
        This feature is currently disabled. Contact your administrator to enable it.
      </p>
    </div>
  );
  return <>{children}</>;
}

// ── Signup Gate ─────────────────────────────────────────────────────────────
function SignupGate() {
  const { config } = useAdminConfig();
  if (!config.new_signups_enabled) return (
    <div style={{ minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:24,background:VOID }}>
      <div style={{ maxWidth:400,textAlign:'center',color:'#E8EAFF' }}>
        <div style={{ fontSize:48,marginBottom:16 }}>🔒</div>
        <h2 style={{ fontSize:22,fontWeight:700,color:GOLD,marginBottom:10 }}>Registration Closed</h2>
        <p style={{ color:'rgba(232,234,255,0.5)',fontSize:14,lineHeight:1.7,marginBottom:20 }}>
          New sign-ups are temporarily paused. Please check back later or contact us.
        </p>
        <a href={`mailto:${config.support_email}`} style={{ color:GOLD,fontSize:13,textDecoration:'none' }}>
          {config.support_email}
        </a>
      </div>
    </div>
  );
  return <SignupPage />;
}

// ── Auth Guards ─────────────────────────────────────────────────────────────
function RequireAuth() {
  const { user, loading } = useAuthStore();
  const location = useLocation();
  if (loading) return (
    <div style={{ minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:VOID }}>
      <div style={{ display:'flex',alignItems:'center',gap:10,color:'rgba(232,234,255,0.5)' }}>
        <div style={{ width:18,height:18,borderRadius:'50%',border:`2px solid ${GOLD}`,borderTopColor:'transparent',animation:'spin 0.8s linear infinite' }}/>
        <span style={{ fontSize:14 }}>Loading…</span>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user) return <Navigate to="/auth/login" state={{ from: location }} replace />;
  return <Outlet />;
}

function RequireAdmin() {
  const { user, profile, loading, profileLoading } = useAuthStore();
  const location = useLocation();
  // Show spinner while auth or profile is loading — never redirect prematurely
  if (loading || profileLoading || (user && !profile)) return (
    <div style={{ minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:VOID }}>
      <div style={{ display:'flex',alignItems:'center',gap:10,color:'rgba(232,234,255,0.5)' }}>
        <div style={{ width:18,height:18,borderRadius:'50%',border:`2px solid ${GOLD}`,borderTopColor:'transparent',animation:'spin 0.8s linear infinite' }}/>
        <span style={{ fontSize:14 }}>Verifying admin access…</span>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  // Not logged in → send to login, remember where they wanted to go
  if (!user) return <Navigate to="/auth/login" state={{ from: location }} replace />;
  // Logged in but not admin → send to app
  if (!profile?.is_admin) return <Navigate to="/app" replace />;
  return <Outlet />;
}

function RedirectIfAuthed() {
  const { user, loading } = useAuthStore();
  if (loading) return <Outlet />;
  if (user) return <Navigate to="/app" replace />;
  return <Outlet />;
}

// ── Auth + Config Provider ──────────────────────────────────────────────────
function AuthProvider({ children }: { children: ReactNode }) {
  const { setSession, setLoading, loadProfile, subscribeToProfile } = useAuthStore();
  const { load: loadConfig } = useAdminConfig();

  useEffect(() => {
    loadConfig();

    // Hard timeout — never hang forever
    const timeout = setTimeout(() => setLoading(false), 4000);

    supabase.auth.getSession()
      .then(({ data }) => {
        clearTimeout(timeout);
        setSession(data.session);
        if (data.session?.user) {
          loadProfile(data.session.user.id).finally(() => setLoading(false));
          // Subscribe to profile updates in real-time
          subscribeToProfile(data.session.user.id);
        } else {
          setLoading(false);
        }
      })
      .catch(() => { clearTimeout(timeout); setLoading(false); });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session?.user) {
        loadProfile(session.user.id).finally(() => setLoading(false));
        subscribeToProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    return () => { clearTimeout(timeout); subscription.unsubscribe(); };
  }, []);

  return <>{children}</>;
}

// ── Router ──────────────────────────────────────────────────────────────────
function AppRouter() {
  const { config } = useAdminConfig();

  return (
    <MaintenanceGate>
      <Routes>
        {/* Marketing */}
        <Route element={<MarketingLayout />}>
          <Route index element={<HomePage />} />
          <Route path="pricing"    element={<PricingPage />} />
          <Route path="changelog"  element={<ChangelogPage />} />
          <Route path="enterprise" element={<EnterprisePage />} />
          <Route path="status"     element={<StatusPage />} />
          <Route path="casting/enroll" element={
            config.casting_enabled ? <CastingEnrollPage /> : <Navigate to="/" replace />
          }/>
        </Route>

        {/* Auth */}
        <Route element={<RedirectIfAuthed />}>
          <Route path="auth/login"           element={<LoginPage />} />
          <Route path="auth/signup"          element={<SignupGate />} />
          <Route path="auth/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
        <Route element={<RequireAuth />}>
          <Route path="auth/onboarding" element={<OnboardingPage />} />
          <Route path="auth/callback" element={<AuthCallbackPage />} />
        </Route>

        {/* App — every module is feature-gated */}
        <Route element={<RequireAuth />}>
          <Route path="app" element={<AppLayout />}>
            <Route index element={<AppDashboard />} />
            {/* Script always available */}
            <Route path="projects/:projectId/scripts" element={<ScriptsPage />} />
            {/* Breakdown — gated */}
            <Route path="projects/:projectId/breakdown" element={
              <FeatureGate flag="ai_breakdown_enabled"><BreakdownPage /></FeatureGate>
            }/>
            {/* Shot list */}
            <Route path="projects/:projectId/shotlist" element={
              <FeatureGate flag="shotlist_enabled"><ShotListPage /></FeatureGate>
            }/>
            {/* Storyboard */}
            <Route path="projects/:projectId/storyboard" element={
              <FeatureGate flag="storyboard_enabled"><StoryboardPage /></FeatureGate>
            }/>
            {/* Schedule */}
            <Route path="projects/:projectId/schedule" element={
              <FeatureGate flag="schedule_enabled"><SchedulePage /></FeatureGate>
            }/>
            {/* Budget */}
            <Route path="projects/:projectId/budget" element={
              <FeatureGate flag="budget_enabled"><BudgetPage /></FeatureGate>
            }/>
            {/* Call Sheets */}
            <Route path="projects/:projectId/callsheets" element={
              <FeatureGate flag="callsheets_enabled"><CallSheetsPage /></FeatureGate>
            }/>
            {/* Locations */}
            <Route path="projects/:projectId/locations" element={
              <FeatureGate flag="locations_enabled"><LocationsPage /></FeatureGate>
            }/>
            {/* Departments */}
            <Route path="projects/:projectId/departments" element={
              <FeatureGate flag="departments_enabled"><DepartmentsPage /></FeatureGate>
            }/>
            {/* Tasks */}
            <Route path="projects/:projectId/tasks" element={
              <FeatureGate flag="tasks_enabled"><TasksPage /></FeatureGate>
            }/>
            {/* Casting */}
            <Route path="projects/:projectId/casting" element={
              <FeatureGate flag="casting_enabled"><CastingPage /></FeatureGate>
            }/>
            {/* DooD */}
            <Route path="projects/:projectId/dood" element={
              <FeatureGate flag="dood_enabled"><DoodPage /></FeatureGate>
            }/>
            {/* Team */}
            <Route path="projects/:projectId/team" element={
              <FeatureGate flag="team_invites_enabled"><TeamPage /></FeatureGate>
            }/>
            {/* Analytics */}
            <Route path="projects/:projectId/analytics" element={
              <FeatureGate flag="analytics_enabled"><AnalyticsPage /></FeatureGate>
            }/>
            {/* Top-level casting */}
            <Route path="casting" element={
              <FeatureGate flag="casting_enabled"><CastingPage /></FeatureGate>
            }/>
            {/* Settings always available */}
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>

        {/* Admin */}
        <Route element={<RequireAdmin />}>
          <Route path="admin/*" element={<AdminShellLayout />} />
        </Route>
        <Route path="super-admin/*" element={<AdminPanel />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </MaintenanceGate>
  );
}

export default function App() {
  const { theme } = useUIStore();
  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
          <Toaster />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
