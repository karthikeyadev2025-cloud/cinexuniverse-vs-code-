import { Mic, Radio, CheckCircle2, Circle, Clock } from 'lucide-react';
import { Reveal } from './Reveal';

const SHOTS = [
  { label: 'Shot 14A — Wide',    status: 'wrap',    take: 6, dept: 'Camera' },
  { label: 'Shot 14B — CU Hero', status: 'wrap',    take: 4, dept: 'Camera' },
  { label: 'Shot 15A — Dolly In', status: 'rolling', take: 3, dept: 'Camera' },
  { label: 'Shot 15B — OTS',     status: 'pending', take: 0, dept: 'Camera' },
  { label: 'Shot 16 — Crane',    status: 'pending', take: 0, dept: 'Grip' },
];

const STATUS_STYLES = {
  wrap:    { color: '#26D980', bg: 'rgba(38,217,128,0.08)', border: 'rgba(38,217,128,0.2)', label: 'WRAP' },
  rolling: { color: '#FF8870', bg: 'rgba(255,100,72,0.08)', border: 'rgba(255,100,72,0.25)', label: 'ROLLING' },
  pending: { color: 'rgba(232,234,255,0.3)', bg: 'rgba(14,20,40,0.4)', border: 'rgba(232,234,255,0.08)', label: 'PENDING' },
};

export function CrewMode() {
  return (
    <section id="crew" className="relative py-28 px-6 md:px-10 overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(to right, transparent, rgba(255,100,72,0.2), transparent)' }}
      />
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(6,8,24,0.5) 0%, rgba(3,5,15,0.2) 50%, rgba(6,8,24,0.5) 100%)' }} />
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl pointer-events-none"
        style={{ background: 'rgba(255,100,72,0.04)' }}
      />

      <div className="relative max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 xl:gap-24 items-center">
        {/* Left copy */}
        <Reveal>
          <p className="text-[10px] uppercase tracking-cinema mb-3" style={{ color: '#FF6448' }}>
            On-Set Crew Mode
          </p>
          <h2
            className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.1] mb-6"
            style={{
              background: 'linear-gradient(135deg, #FFFFFF 0%, #FF8870 45%, #1AD8D6 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            The shot list, alive in every pocket.
          </h2>
          <p className="leading-[1.85] text-base sm:text-lg mb-10" style={{ color: 'rgba(232,234,255,0.55)' }}>
            Realtime sync between AD, DOP, script supervisor, and director.
            Wrap a shot with your voice. The slate, the schedule, the call sheet —
            updated instantly across iOS, Android, and web with zero internet lag.
          </p>

          <div className="space-y-4 mb-10">
            {[
              {
                icon: Mic,
                title: 'Voice commands',
                desc: '"CINEX, wrap shot 14A" — hands-free set control.',
                color: '#FF6448',
                iconClass: 'bento-icon-coral',
              },
              {
                icon: Radio,
                title: 'Realtime via Supabase',
                desc: 'Every status change syncs to the entire crew instantly.',
                color: '#1AD8D6',
                iconClass: 'bento-icon-cyan',
              },
              {
                icon: Clock,
                title: 'Works offline',
                desc: 'Encrypted local cache for remote sets with no internet.',
                color: '#26D980',
                iconClass: 'bento-icon-jade',
              },
            ].map(({ icon: Icon, title, desc, color, iconClass }) => (
              <div key={title} className="flex gap-4 group">
                <div className={`h-10 w-10 rounded-xl grid place-items-center shrink-0 transition-all duration-300 ${iconClass}`}>
                  <Icon size={16} style={{ color }} />
                </div>
                <div>
                  <div className="font-medium text-[14px]" style={{ color: '#E8EAFF' }}>{title}</div>
                  <div className="text-sm mt-0.5" style={{ color: 'rgba(232,234,255,0.45)' }}>{desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Voice command pill */}
          <div
            className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl backdrop-blur"
            style={{
              border: '1px solid rgba(255,100,72,0.25)',
              background: 'rgba(14,20,40,0.6)',
            }}
          >
            <div
              className="h-8 w-8 rounded-full grid place-items-center"
              style={{ background: 'linear-gradient(135deg, #FF8870, #FF6448)' }}
            >
              <Mic size={14} className="text-white" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-cinema mb-0.5" style={{ color: 'rgba(255,100,72,0.6)' }}>Voice Command</div>
              <div className="text-sm font-medium" style={{ color: '#E8EAFF' }}>"CINEX, wrap shot 15A"</div>
            </div>
          </div>
        </Reveal>

        {/* Right: phone mockup */}
        <Reveal delay={140}>
          <div className="relative max-w-[320px] mx-auto">
            <div
              className="absolute -inset-8 rounded-full pointer-events-none"
              style={{ background: 'rgba(255,100,72,0.08)', filter: 'blur(32px)' }}
            />

            {/* Phone shell */}
            <div
              className="relative p-3"
              style={{
                borderRadius: '2.8rem',
                border: '1px solid rgba(255,100,72,0.35)',
                background: '#0B0E20',
                boxShadow: '0 48px 100px rgba(0,0,0,0.75)',
              }}
            >
              {/* Inner screen */}
              <div className="overflow-hidden" style={{ borderRadius: '2.2rem', background: '#03050F' }}>
                {/* Status bar */}
                <div className="flex items-center justify-between px-6 pt-5 pb-3 text-[9px] uppercase tracking-cinema" style={{ color: 'rgba(232,234,255,0.5)' }}>
                  <span>Day 12 · 24</span>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full animate-pulse neon-dot" style={{ background: '#1AD8D6' }} />
                    <span>Live</span>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  {/* Location */}
                  <div className="mb-5">
                    <div className="font-display text-xl mb-0.5" style={{ color: '#E8EAFF' }}>Andheri Stage 2</div>
                    <div className="text-[10px]" style={{ color: 'rgba(232,234,255,0.4)' }}>Call: 06:00 · Wrap est: 19:00</div>
                  </div>

                  {/* Progress bar */}
                  <div className="mb-5">
                    <div className="flex justify-between text-[9px] uppercase tracking-cinema mb-1.5" style={{ color: 'rgba(232,234,255,0.35)' }}>
                      <span>Progress</span>
                      <span>2 / 5 shots</span>
                    </div>
                    <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(14,20,40,1)' }}>
                      <div className="h-full w-2/5 rounded-full" style={{ background: 'linear-gradient(to right, #FF6448, #1AD8D6)' }} />
                    </div>
                  </div>

                  {/* Shot list */}
                  <div className="space-y-2">
                    {SHOTS.map((s) => {
                      const st = STATUS_STYLES[s.status as keyof typeof STATUS_STYLES];
                      return (
                        <div
                          key={s.label}
                          className="flex items-center justify-between p-3 rounded-xl transition-all"
                          style={{ background: st.bg, border: `1px solid ${st.border}` }}
                        >
                          <div className="flex items-center gap-2.5">
                            {s.status === 'wrap' ? (
                              <CheckCircle2 size={14} className="shrink-0" style={{ color: st.color }} />
                            ) : s.status === 'rolling' ? (
                              <Circle size={14} className="shrink-0 animate-pulse" style={{ color: st.color }} />
                            ) : (
                              <Circle size={14} className="shrink-0" style={{ color: st.color }} />
                            )}
                            <div>
                              <div className="text-[12px] leading-tight" style={{ color: '#E8EAFF' }}>{s.label}</div>
                              <div className="text-[9px] uppercase tracking-cinema mt-0.5" style={{ color: st.color }}>
                                {st.label}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono" style={{ color: 'rgba(232,234,255,0.35)' }}>
                            T{s.take.toString().padStart(2, '0')}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Mic bar */}
                  <div
                    className="mt-5 flex items-center justify-between rounded-2xl p-2 pl-4"
                    style={{
                      background: 'rgba(14,20,40,0.9)',
                      border: '1px solid rgba(255,100,72,0.2)',
                    }}
                  >
                    <span className="text-[11px]" style={{ color: 'rgba(232,234,255,0.45)' }}>Tap to command CINEX</span>
                    <div className="relative h-10 w-10">
                      <div className="absolute inset-0 rounded-full animate-ping" style={{ background: 'rgba(255,100,72,0.2)' }} />
                      <div
                        className="relative h-10 w-10 rounded-full grid place-items-center"
                        style={{ background: 'linear-gradient(135deg, #FF8870, #FF6448)' }}
                      >
                        <Mic size={15} className="text-white" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
