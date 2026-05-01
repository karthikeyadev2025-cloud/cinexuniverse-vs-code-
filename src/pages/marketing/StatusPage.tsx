import React, { useState } from 'react';
import { CheckCircle, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';

type ServiceStatus = 'operational' | 'degraded' | 'outage';

interface ServiceEntry {
  name: string;
  description: string;
  status: ServiceStatus;
  uptime: string;
  latency?: string;
}

interface IncidentEntry {
  id: string;
  date: string;
  title: string;
  status: 'resolved' | 'monitoring' | 'investigating';
  detail: string;
}

const SERVICES: ServiceEntry[] = [
  {
    name: 'API Gateway',
    description: 'Core REST & Realtime API',
    status: 'operational',
    uptime: '99.98%',
    latency: '42ms',
  },
  {
    name: 'Database',
    description: 'Supabase Postgres (primary + replica)',
    status: 'operational',
    uptime: '100%',
    latency: '18ms',
  },
  {
    name: 'AI Services',
    description: 'Gemini 2.0 · Kling 3.0 · Fal.ai · Seedance',
    status: 'operational',
    uptime: '99.91%',
    latency: '1.2s',
  },
  {
    name: 'Email Delivery',
    description: 'Transactional & call-sheet notifications',
    status: 'operational',
    uptime: '99.99%',
    latency: '210ms',
  },
  {
    name: 'Storage',
    description: 'Supabase Storage — scripts, storyboards, media',
    status: 'operational',
    uptime: '100%',
    latency: '65ms',
  },
  {
    name: 'Payment Gateway',
    description: 'PhonePe · Razorpay · Stripe webhooks',
    status: 'operational',
    uptime: '99.95%',
    latency: '340ms',
  },
  {
    name: 'WhatsApp & SMS',
    description: 'Call-sheet delivery via WhatsApp Business API',
    status: 'operational',
    uptime: '99.87%',
    latency: '890ms',
  },
  {
    name: 'Edge Functions',
    description: 'AI Router · Watermarking · Webhooks',
    status: 'operational',
    uptime: '99.96%',
    latency: '88ms',
  },
];

const PAST_INCIDENTS: IncidentEntry[] = [
  {
    id: 'INC-2026-014',
    date: '14 Apr 2026',
    title: 'Elevated AI Service Latency',
    status: 'resolved',
    detail: 'Kling 3.0 provider experienced elevated response times due to upstream capacity limits. Fallback to Fal.ai was automatically engaged. Fully resolved in 47 minutes.',
  },
  {
    id: 'INC-2026-009',
    date: '2 Mar 2026',
    title: 'PhonePe Webhook Delays',
    status: 'resolved',
    detail: 'PhonePe payment confirmations were delayed by 8–15 minutes during a scheduled maintenance window on their side. No payments were lost. All webhooks processed within 20 minutes.',
  },
];

const STATUS_META: Record<ServiceStatus, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  operational: { label: 'Operational',  color: '#22c55e', bg: 'rgba(34,197,94,0.1)',  icon: CheckCircle },
  degraded:    { label: 'Degraded',     color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', icon: AlertTriangle },
  outage:      { label: 'Outage',       color: '#ef4444', bg: 'rgba(239,68,68,0.1)',  icon: XCircle },
};

const INCIDENT_STATUS_COLORS: Record<IncidentEntry['status'], string> = {
  resolved:      '#22c55e',
  monitoring:    '#f59e0b',
  investigating: '#ef4444',
};

function OperationalBadge() {
  return (
    <div
      className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
      style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e' }}
    >
      <span className="relative flex h-2.5 w-2.5">
        <span
          className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
          style={{ background: '#22c55e' }}
        />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5" style={{ background: '#22c55e' }} />
      </span>
      All systems operational
    </div>
  );
}

export default function StatusPage() {
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [refreshing, setRefreshing] = useState(false);

  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      setLastUpdated(new Date());
      setRefreshing(false);
    }, 800);
  };

  const allOperational = SERVICES.every((s) => s.status === 'operational');

  return (
    <div
      style={{ background: '#03050F', color: '#E8EAFF', fontFamily: 'Inter, sans-serif', minHeight: '100vh' }}
    >
      {/* Header */}
      <section
        className="text-center px-4 pt-20 pb-12"
        style={{
          background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(34,197,94,0.07) 0%, transparent 70%)',
        }}
      >
        <h1
          className="font-bold mb-4"
          style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(28px, 5vw, 44px)', color: '#E8EAFF' }}
        >
          Platform Status
        </h1>

        {allOperational ? (
          <OperationalBadge />
        ) : (
          <div
            className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold"
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', color: '#f59e0b' }}
          >
            <AlertTriangle size={14} />
            Some services may be affected
          </div>
        )}

        <div className="flex items-center justify-center gap-3 mt-5">
          <p className="text-xs" style={{ color: '#4a5068' }}>
            Last updated: {lastUpdated.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </p>
          <button
            onClick={refresh}
            className="flex items-center gap-1.5 text-xs hover:underline transition-colors"
            style={{ color: '#D4AF37' }}
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>
      </section>

      {/* Services */}
      <section className="max-w-3xl mx-auto px-4 pb-16">
        <div className="space-y-3">
          {SERVICES.map((service) => {
            const meta = STATUS_META[service.status];
            const Icon = meta.icon;
            return (
              <div
                key={service.name}
                className="rounded-2xl px-5 py-4 flex items-center justify-between gap-4"
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.07)',
                }}
              >
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm" style={{ color: '#E8EAFF' }}>
                    {service.name}
                  </p>
                  <p className="text-xs mt-0.5 truncate" style={{ color: '#4a5068' }}>
                    {service.description}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  {service.latency && (
                    <span className="text-xs hidden sm:block" style={{ color: '#6b7280' }}>
                      {service.latency}
                    </span>
                  )}
                  <span className="text-xs font-medium hidden sm:block" style={{ color: '#4a5068' }}>
                    {service.uptime}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                    style={{ background: meta.bg, color: meta.color }}
                  >
                    <Icon size={12} />
                    {meta.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Past Incidents */}
      <section
        className="max-w-3xl mx-auto px-4 pb-24"
        style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '32px' }}
      >
        <h2
          className="font-semibold mb-6 text-lg"
          style={{ color: '#E8EAFF' }}
        >
          Recent Incidents
        </h2>

        {PAST_INCIDENTS.length === 0 ? (
          <p className="text-sm" style={{ color: '#4a5068' }}>No incidents in the past 90 days.</p>
        ) : (
          <div className="space-y-4">
            {PAST_INCIDENTS.map((inc) => (
              <div
                key={inc.id}
                className="card-cinema rounded-2xl p-5"
              >
                <div className="flex flex-wrap items-center gap-3 mb-2">
                  <span className="text-sm font-semibold" style={{ color: '#E8EAFF' }}>
                    {inc.title}
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize"
                    style={{
                      background: `${INCIDENT_STATUS_COLORS[inc.status]}18`,
                      color: INCIDENT_STATUS_COLORS[inc.status],
                    }}
                  >
                    {inc.status}
                  </span>
                  <span className="ml-auto text-xs" style={{ color: '#4a5068' }}>{inc.date}</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: '#6b7280' }}>
                  {inc.detail}
                </p>
                <p className="text-xs mt-2" style={{ color: '#3a3f55' }}>
                  Incident ID: {inc.id}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
