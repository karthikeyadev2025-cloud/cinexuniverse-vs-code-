import { useState } from 'react';
import { Reveal } from './Reveal';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const METADATA = [
  { label: 'Scene', value: '014' },
  { label: 'Shot', value: 'A' },
  { label: 'Lens', value: '50mm' },
  { label: 'Move', value: 'Dolly In' },
  { label: 'Provider', value: 'Kling 3.0' },
];

export function BeforeAfter() {
  const [pos, setPos] = useState(50);
  const [dragging, setDragging] = useState(false);

  return (
    <section id="workflow" className="relative py-28 px-6 md:px-10 overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(to right, transparent, rgba(255,100,72,0.2), rgba(26,216,214,0.2), transparent)' }}
      />
      <div
        className="absolute -left-40 top-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'rgba(255,100,72,0.05)' }}
      />

      <div className="max-w-7xl mx-auto">
        <Reveal>
          <div className="text-center max-w-3xl mx-auto mb-14">
            <p className="text-[10px] uppercase tracking-cinema mb-3" style={{ color: '#FF6448' }}>
              Storyboard → 4K Motion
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
              From a sketched frame to a directed shot.
            </h2>
            <p className="mt-4 leading-relaxed" style={{ color: 'rgba(232,234,255,0.5)' }}>
              Drag the divider to see how CINEX transforms a storyboard into a 4K pre-vis
              clip with director camera controls in under five minutes.
            </p>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="relative">
            <div
              className="absolute -inset-2 rounded-3xl blur-2xl pointer-events-none"
              style={{ background: 'linear-gradient(to bottom, rgba(255,100,72,0.08), transparent)' }}
            />

            <div
              className="relative rounded-2xl overflow-hidden select-none shadow-[0_48px_120px_rgba(0,0,0,0.7)]"
              style={{ border: '1px solid rgba(255,100,72,0.3)' }}
            >
              {/* After: 4K cinematic */}
              <img
                src="https://images.pexels.com/photos/2873486/pexels-photo-2873486.jpeg?auto=compress&cs=tinysrgb&w=1600"
                alt="4K cinematic pre-vis output"
                className="block w-full aspect-[16/9] object-cover"
                style={{ filter: 'brightness(0.85) hue-rotate(200deg) saturate(0.8)' }}
                draggable={false}
              />

              {/* After label */}
              <div
                className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-cinema backdrop-blur rounded-lg"
                style={{
                  background: 'rgba(3,5,15,0.8)',
                  border: '1px solid rgba(255,100,72,0.35)',
                  color: '#FF8870',
                }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: '#FF6448' }} />
                4K Pre-vis
              </div>

              {/* Before: storyboard sketch */}
              <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
                <img
                  src="https://images.pexels.com/photos/4348404/pexels-photo-4348404.jpeg?auto=compress&cs=tinysrgb&w=1600"
                  alt="Storyboard sketch"
                  className="absolute inset-0 w-full h-full object-cover grayscale contrast-125 brightness-90"
                  draggable={false}
                />
                <div className="absolute inset-0" style={{ background: 'rgba(3,5,15,0.3)' }} />
                <div
                  className="absolute top-4 left-4 z-20 flex items-center gap-1.5 px-3 py-1.5 text-[10px] uppercase tracking-cinema backdrop-blur rounded-lg"
                  style={{
                    background: 'rgba(3,5,15,0.8)',
                    border: '1px solid rgba(26,216,214,0.3)',
                    color: 'rgba(232,234,255,0.75)',
                  }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: 'rgba(232,234,255,0.5)' }} />
                  Storyboard
                </div>
              </div>

              {/* Divider handle */}
              <div
                className="absolute top-0 bottom-0 z-20 flex items-center justify-center"
                style={{ left: `${pos}%`, transform: 'translateX(-50%)' }}
              >
                <div className="w-px h-full" style={{ background: 'linear-gradient(to bottom, transparent, #FF6448, #1AD8D6, transparent)' }} />
                <div
                  className="absolute h-14 w-14 rounded-full grid place-items-center transition-transform"
                  style={{
                    background: 'rgba(3,5,15,1)',
                    border: '2px solid #FF6448',
                    boxShadow: '0 0 32px rgba(255,100,72,0.5)',
                    transform: dragging ? 'scale(1.1)' : 'scale(1)',
                  }}
                >
                  <ChevronLeft size={12} className="absolute" style={{ color: '#FF8870', left: '8px' }} />
                  <ChevronRight size={12} className="absolute" style={{ color: '#FF8870', right: '8px' }} />
                </div>
              </div>

              <input
                type="range"
                min={3}
                max={97}
                value={pos}
                onChange={(e) => setPos(Number(e.target.value))}
                onMouseDown={() => setDragging(true)}
                onMouseUp={() => setDragging(false)}
                onTouchStart={() => setDragging(true)}
                onTouchEnd={() => setDragging(false)}
                className="compare-slider"
                aria-label="Compare storyboard vs pre-vis"
              />
            </div>

            {/* Metadata bar */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-1">
              {METADATA.map(({ label, value }) => (
                <div
                  key={label}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px]"
                  style={{
                    background: 'rgba(14,20,40,0.6)',
                    border: '1px solid rgba(255,100,72,0.15)',
                  }}
                >
                  <span className="uppercase tracking-cinema" style={{ color: 'rgba(232,234,255,0.3)' }}>{label}</span>
                  <span className="font-medium" style={{ color: '#1AD8D6' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
