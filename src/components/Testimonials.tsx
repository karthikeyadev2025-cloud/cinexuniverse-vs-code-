import { Star, Quote } from 'lucide-react';
import { Reveal } from './Reveal';

const LOGOS = [
  'Annapurna Studios',
  'PVP Cinema',
  'Mythri Movie Makers',
  'Arka Mediaworks',
  'UV Creations',
  'People Media Factory',
];

const TESTIMONIALS = [
  {
    quote:
      'CINEX replaced five separate tools for our pre-production pipeline. The Actress Vault alone saves us two days of reshoots per project.',
    name: 'Kiran Abburi',
    title: 'Director, Tollywood',
    location: 'Hyderabad',
    img: 'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=200',
  },
  {
    quote:
      'Seeing my storyboards animate into 4K pre-vis in under a minute changed how I pitch to producers. Completely different conversations now.',
    name: 'Divya Reddy',
    title: 'Independent Director',
    location: 'Mumbai',
    img: 'https://images.pexels.com/photos/1542252/pexels-photo-1542252.jpeg?auto=compress&cs=tinysrgb&w=200',
  },
  {
    quote:
      'The voice commands on set are genuinely magical. Crew Mode with realtime sync means my AD and I are always on the same frame.',
    name: 'Sathish Varma',
    title: 'Director of Photography',
    location: 'Chennai',
    img: 'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=200',
  },
  {
    quote:
      'Finally a tool that understands Telugu cinema. Native font rendering and bilingual call sheets — our entire crew switched in week one.',
    name: 'Padmavathi Nair',
    title: 'Line Producer',
    location: 'Vizag',
    img: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=200',
  },
];

export function Testimonials() {
  return (
    <section className="relative py-28 px-6 md:px-10 overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(to right, transparent, rgba(255,100,72,0.2), transparent)' }}
      />
      <div
        className="absolute -right-40 top-1/3 w-96 h-96 rounded-full pointer-events-none blur-3xl"
        style={{ background: 'rgba(26,216,214,0.04)' }}
      />

      <div className="max-w-7xl mx-auto">
        {/* Studio logos */}
        <Reveal>
          <div className="text-center mb-16">
            <p className="text-[9px] uppercase tracking-cinema mb-7" style={{ color: 'rgba(232,234,255,0.25)' }}>
              Trusted by production teams at
            </p>
            <div className="flex flex-wrap justify-center items-center gap-6 sm:gap-10">
              {LOGOS.map((logo) => (
                <span
                  key={logo}
                  className="font-display text-sm sm:text-base tracking-wide transition-colors duration-300 cursor-default"
                  style={{ color: 'rgba(232,234,255,0.18)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(232,234,255,0.55)')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(232,234,255,0.18)')}
                >
                  {logo}
                </span>
              ))}
            </div>
          </div>
        </Reveal>

        {/* Divider */}
        <div
          className="w-full h-px mb-16"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,100,72,0.15), rgba(26,216,214,0.15), transparent)' }}
        />

        {/* Heading */}
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[10px] uppercase tracking-cinema mb-3" style={{ color: '#FF6448' }}>
              From the Director's Chair
            </p>
            <h2
              className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.1]"
              style={{
                background: 'linear-gradient(135deg, #FFFFFF 0%, #FF8870 45%, #1AD8D6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Trusted by crews who never stop rolling.
            </h2>
          </div>
        </Reveal>

        {/* Grid */}
        <div className="grid md:grid-cols-2 gap-5">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 70}>
              <article
                className="group relative h-full rounded-2xl p-7 sm:p-8 transition-all duration-400 hover:-translate-y-0.5"
                style={{
                  border: '1px solid rgba(255,100,72,0.14)',
                  background: 'rgba(14,20,40,0.5)',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,100,72,0.32)';
                  (e.currentTarget as HTMLElement).style.background = 'rgba(14,20,40,0.8)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,100,72,0.14)';
                  (e.currentTarget as HTMLElement).style.background = 'rgba(14,20,40,0.5)';
                }}
              >
                {/* Hover spotlight */}
                <div
                  className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{ background: 'radial-gradient(circle at 20% 20%, rgba(255,100,72,0.05), transparent 60%)' }}
                />

                <Quote size={22} className="mb-4" style={{ color: 'rgba(255,100,72,0.4)' }} />

                <div className="flex gap-1 mb-5">
                  {Array.from({ length: 5 }).map((_, j) => (
                    <Star key={j} size={13} style={{ color: '#FF6448', fill: '#FF6448' }} />
                  ))}
                </div>

                <blockquote className="leading-[1.85] mb-7 text-base" style={{ color: 'rgba(232,234,255,0.7)' }}>
                  "{t.quote}"
                </blockquote>

                <div className="flex items-center gap-3.5">
                  <div
                    className="h-11 w-11 rounded-full overflow-hidden flex-shrink-0"
                    style={{ border: '2px solid rgba(255,100,72,0.25)' }}
                  >
                    <img src={t.img} alt={t.name} className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <div className="font-semibold text-[15px]" style={{ color: '#E8EAFF' }}>{t.name}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'rgba(232,234,255,0.4)' }}>
                      {t.title} · {t.location}
                    </div>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
