import { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  motion, useScroll, useTransform, useInView,
  useMotionValue, useSpring, AnimatePresence,
} from 'framer-motion';
import {
  Play, PenTool, List, Camera, Image, Calendar,
  DollarSign, Phone, Users, CheckSquare, MapPin,
  CircleUser as UserCircle, Check, X, ArrowRight,
  Sparkles, Film, Zap, Shield, Star, ChevronDown,
} from 'lucide-react';

/* ─── Design tokens ─────────────────────────────────────────── */
const G  = '#D4AF37';
const GL = '#F9E2AF';
const GD = '#B8962A';
const BG = '#050505';
const CY = '#1AD8D6';

/* ─── Data ───────────────────────────────────────────────────── */
const STUDIOS = [
  'Netflix','Amazon Prime','Disney+','Sony Pictures','Sun Pictures',
  'Mythri Movie Makers','Pen Studios','T-Series','Hombale Films',
  'AA Films','PVP Cinema','UV Creations','Arka Media','Vyjayanthi Films',
];

const FEATURES = [
  { icon: PenTool,    name: 'AI Screenwriting',  desc: 'Draft scenes, dialogue and arcs with Claude + Gemini AI.',     color: G   },
  { icon: List,       name: 'Script Breakdown',  desc: 'Auto-tag cast, props, VFX, locations across every scene.',     color: CY  },
  { icon: Camera,     name: 'Shot List',          desc: 'Build shot lists with lens, angle and camera movement.',        color: '#818CF8' },
  { icon: Image,      name: 'AI Storyboard',     desc: 'Generate 4K pre-vis frames locked to your cast faces.',        color: G   },
  { icon: Calendar,   name: 'Shooting Schedule', desc: 'Drag-and-drop stripboard with auto DooD charts.',              color: CY  },
  { icon: DollarSign, name: 'Budget Tracker',    desc: 'Top-sheet with estimated vs actual per department.',           color: '#22c55e' },
  { icon: Phone,      name: 'Call Sheets',        desc: 'Digital sheets delivered via WhatsApp, SMS and email.',        color: '#f59e0b' },
  { icon: Users,      name: 'Casting Agency',    desc: 'Full actor profiles, audition pipeline, assignments.',         color: '#FF6448' },
  { icon: CheckSquare,name: 'Task Manager',      desc: 'Kanban board — assign tasks by dept with due dates.',          color: G   },
  { icon: MapPin,     name: 'Location Manager',  desc: 'Scout, compare and approve locations with GPS + photos.',      color: CY  },
  { icon: UserCircle, name: 'Actress Vault',     desc: 'Lock faces for 100% consistent AI-generated characters.',      color: '#818CF8' },
  { icon: Film,       name: 'DooD Reports',      desc: 'Day Out of Days chart — who works which day, exportable.',     color: '#22c55e' },
];

const PAINS  = [
  'Spreadsheets that break on day one',
  'Emailing call sheets nobody opens',
  'Losing storyboard sketches',
  'Chasing budget approvals on WhatsApp',
  'Rebuilding shot lists every project',
  'No AI — waiting days for visuals',
];
const GAINS  = [
  'Drag-and-drop stripboard with auto DooD',
  'WhatsApp call sheets with read-receipts',
  'AI storyboards in minutes, locked to cast',
  'Live budget visible to producers instantly',
  'Reusable shot list templates every project',
  'Kling 3.0 4K pre-vis from script in hours',
];

const PLANS = [
  { name:'Spotlight', price_inr:0,     price_usd:0,   tokens:100,    badge:'Free forever', color:'rgba(255,255,255,0.5)', who:'First-time filmmakers', features:['3 projects','Script editor','Shot list','PDF exports','100 AI tokens/mo'] },
  { name:'Indie Auteur', price_inr:1499, price_usd:19, tokens:1000,  badge:'Most popular', color:G,                       who:'Short film directors', features:['Unlimited projects','AI script assist','AI breakdown','Storyboard pre-viz','Actress Vault (3)','1,000 tokens/mo'] },
  { name:'Studio Pro', price_inr:4999,  price_usd:59,  tokens:5000,  badge:'Best value',   color:CY,                      who:'Professional teams', features:['Everything in Indie','Kling 3.0 4K pre-vis','Unlimited Actress Vault','DooD reports','Call sheet SMS/WhatsApp','Budget tracker','5,000 tokens/mo'] },
  { name:'Enterprise', price_inr:19999, price_usd:249, tokens:25000, badge:'Studio grade',  color:'#22c55e',               who:'Production companies', features:['Everything in Studio','Dedicated AI router','White-label exports','SSO + custom domain','Priority SLA','API access','25,000 tokens/mo'] },
];

const STATS = [
  { n:'12,000+', l:'Filmmakers' },
  { n:'48',      l:'Countries' },
  { n:'3.2M+',   l:'Scripts created' },
  { n:'4K',      l:'Pre-vis quality' },
];

const TESTIMONIALS = [
  { name:'Sai Madhav Burra', role:'Screenwriter — Akhanda, Bheemla Nayak', quote:'The AI script breakdown alone saves my team 2 full days per project. CINEX understands Indian cinema language.', avatar:'SB' },
  { name:'Naga Vamsi',       role:'Producer — Pushpa, DJ Tillu',             quote:'We manage 4 films simultaneously. The stripboard and call sheet delivery changed how our ADs work on set.', avatar:'NV' },
  { name:'Ratna Siva',       role:'Director — Shyam Singha Roy',             quote:'The Actress Vault face-lock feature is something no other tool has. Our AI storyboards are indistinguishable from concept art.', avatar:'RS' },
];

/* ─── Animation helpers ──────────────────────────────────────── */
const fadeUp   = { hidden:{ opacity:0, y:32 }, show:{ opacity:1, y:0, transition:{ duration:0.6, ease: [0.22,1,0.36,1] as any } } };
const fadeIn   = { hidden:{ opacity:0 },       show:{ opacity:1, transition:{ duration:0.5 } } };
const stagger  = (del=0.07) => ({ show:{ transition:{ staggerChildren:del } } });

function InView({ children, className, style, delay=0 }: { children:React.ReactNode; className?:string; style?:React.CSSProperties; delay?:number }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once:true, margin:'-60px' });
  return (
    <motion.div ref={ref} initial="hidden" animate={inView?'show':'hidden'}
      variants={fadeUp} style={{ ...style, transitionDelay:`${delay}s` }} className={className}>
      {children}
    </motion.div>
  );
}

/* ─── Film-grain overlay ─────────────────────────────────────── */
function Grain() {
  return (
    <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:999, opacity:0.025,
      backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
    }}/>
  );
}

/* ─── Animated counter ───────────────────────────────────────── */
function Counter({ to, suffix='' }: { to:number; suffix?:string }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once:true });
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!inView) return;
    let start = 0; const step = Math.ceil(to / 60);
    const id = setInterval(() => { start = Math.min(start+step, to); setVal(start); if (start>=to) clearInterval(id); }, 16);
    return () => clearInterval(id);
  }, [inView, to]);
  return <span ref={ref}>{val.toLocaleString('en-IN')}{suffix}</span>;
}

/* ─── Rotating word ─────────────────────────────────────────── */
function RotatingWord({ words }: { words:string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const id = setInterval(()=>setI(p=>(p+1)%words.length), 2800); return ()=>clearInterval(id); }, [words.length]);
  return (
    <AnimatePresence mode="wait">
      <motion.span key={i} initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0, y:-20 }}
        transition={{ duration:0.38, ease: [0.22,1,0.36,1] as any }}
        style={{ display:'inline-block', color:G, fontStyle:'italic' }}>
        {words[i]}
      </motion.span>
    </AnimatePresence>
  );
}

/* ─── Ticker ─────────────────────────────────────────────────── */
function Ticker({ reverse=false }: { reverse?:boolean }) {
  const items = [...STUDIOS,...STUDIOS,...STUDIOS];
  return (
    <div style={{ overflow:'hidden', maskImage:'linear-gradient(90deg,transparent,black 10%,black 90%,transparent)' }}>
      <motion.div style={{ display:'flex', gap:48, whiteSpace:'nowrap', width:'max-content' }}
        animate={{ x: reverse ? ['0%','-33.33%'] : ['-33.33%','0%'] }}
        transition={{ repeat:Infinity, duration:28, ease:'linear' }}>
        {items.map((s,i)=>(
          <span key={i} style={{ fontSize:13, fontWeight:600, letterSpacing:'0.14em', textTransform:'uppercase', color:'rgba(255,255,255,0.35)', cursor:'default' }}
            onMouseEnter={e=>(e.currentTarget.style.color=G)} onMouseLeave={e=>(e.currentTarget.style.color='rgba(255,255,255,0.35)')}>
            {s}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ─── Feature card ───────────────────────────────────────────── */
function FeatureCard({ icon:Icon, name, desc, color, index }: { icon:React.ElementType; name:string; desc:string; color:string; index:number }) {
  const [hov, setHov] = useState(false);
  return (
    <motion.div variants={fadeUp} custom={index}
      onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{ background: hov?`rgba(${color==='#D4AF37'?'212,175,55':color===CY?'26,216,214':'129,140,248'},0.06)`:'rgba(255,255,255,0.02)', border:`1px solid ${hov?color+'44':'rgba(255,255,255,0.06)'}`, borderRadius:16, padding:'24px 22px', cursor:'default', transition:'all 0.25s ease', position:'relative', overflow:'hidden' }}>
      <motion.div animate={{ opacity: hov?0.06:0 }} style={{ position:'absolute', inset:0, background:`radial-gradient(circle at 50% 0%, ${color}, transparent 70%)`, pointerEvents:'none' }}/>
      <div style={{ width:40, height:40, borderRadius:10, background:`${color}18`, border:`1px solid ${color}30`, display:'flex', alignItems:'center', justifyContent:'center', marginBottom:14 }}>
        <Icon size={19} style={{ color }} />
      </div>
      <div style={{ fontSize:14, fontWeight:600, color:'#E8EAFF', marginBottom:6 }}>{name}</div>
      <div style={{ fontSize:13, color:'#6b7280', lineHeight:1.6 }}>{desc}</div>
    </motion.div>
  );
}

/* ─── Plan card ──────────────────────────────────────────────── */
function PlanCard({ plan, currency }: { plan:typeof PLANS[0]; currency:'INR'|'USD' }) {
  const [hov, setHov] = useState(false);
  const popular = plan.name === 'Indie Auteur';
  const price = currency==='INR' ? (plan.price_inr===0?'Free':`₹${plan.price_inr.toLocaleString('en-IN')}`) : (plan.price_usd===0?'Free':`$${plan.price_usd}`);
  return (
    <motion.div variants={fadeUp} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{ position:'relative', background: popular?`linear-gradient(145deg,rgba(212,175,55,0.08),rgba(212,175,55,0.03))`:'rgba(255,255,255,0.02)', border:`${popular?2:1}px solid ${hov?plan.color+'66':popular?plan.color+'44':'rgba(255,255,255,0.07)'}`, borderRadius:20, padding:'28px 24px', transition:'all 0.25s ease', display:'flex', flexDirection:'column', gap:0 }}>
      {popular && <motion.div initial={{ opacity:0,y:-8 }} animate={{ opacity:1,y:0 }} style={{ position:'absolute', top:-14, left:'50%', transform:'translateX(-50%)', background:G, color:'#050505', fontSize:11, fontWeight:700, letterSpacing:'0.08em', padding:'4px 14px', borderRadius:20 }}>MOST POPULAR</motion.div>}
      <div style={{ fontSize:11, fontWeight:600, color:plan.color, letterSpacing:'0.1em', textTransform:'uppercase', marginBottom:6 }}>{plan.badge}</div>
      <div style={{ fontSize:22, fontWeight:700, color:'#E8EAFF', fontFamily:'Cormorant Garamond, serif', marginBottom:2 }}>{plan.name}</div>
      <div style={{ fontSize:12, color:'#6b7280', marginBottom:20 }}>For {plan.who}</div>
      <div style={{ display:'flex', alignItems:'baseline', gap:4, marginBottom:4 }}>
        <span style={{ fontSize:36, fontWeight:700, color:plan.price_inr===0?'#E8EAFF':plan.color, fontFamily:'Cormorant Garamond, serif', lineHeight:1 }}>{price}</span>
        {plan.price_inr>0 && <span style={{ fontSize:13, color:'#6b7280' }}>/month</span>}
      </div>
      <div style={{ fontSize:11, color:`${plan.color}99`, marginBottom:22 }}>{plan.tokens.toLocaleString('en-IN')} AI tokens/month</div>
      <div style={{ flex:1, display:'flex', flexDirection:'column', gap:9, marginBottom:24 }}>
        {plan.features.map(f=>(
          <div key={f} style={{ display:'flex', alignItems:'flex-start', gap:9, fontSize:13, color:'rgba(232,234,255,0.75)' }}>
            <Check size={14} style={{ color:plan.color, flexShrink:0, marginTop:2 }}/>
            {f}
          </div>
        ))}
      </div>
      <Link to="/auth/signup" style={{ display:'block', textAlign:'center', padding:'11px', borderRadius:10, background:popular?G:'transparent', border:`1px solid ${popular?G:plan.color+'55'}`, color:popular?'#050505':plan.color, fontWeight:700, fontSize:14, textDecoration:'none', transition:'all 0.2s ease' }}
        onMouseEnter={e=>{if(!popular)(e.currentTarget as HTMLAnchorElement).style.background=plan.color+'18';}}
        onMouseLeave={e=>{if(!popular)(e.currentTarget as HTMLAnchorElement).style.background='transparent';}}>
        {plan.price_inr===0?'Start Free':'Get Started'}
      </Link>
    </motion.div>
  );
}

/* ─── Main ───────────────────────────────────────────────────── */
export default function HomePage() {
  const heroRef  = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target:heroRef, offset:['start start','end start'] });
  const heroOpacity  = useTransform(scrollYProgress, [0,0.6], [1,0]);
  const heroY        = useTransform(scrollYProgress, [0,1], ['0%','20%']);
  const [currency, setCurrency] = useState<'INR'|'USD'>('INR');
  const [menuOpen, setMenuOpen] = useState(false);

  // Magnetic cursor glow
  const mx = useMotionValue(0); const my = useMotionValue(0);
  const sx = useSpring(mx,{stiffness:80,damping:20}); const sy = useSpring(my,{stiffness:80,damping:20});
  useEffect(()=>{
    const h=(e:MouseEvent)=>{mx.set(e.clientX);my.set(e.clientY);};
    window.addEventListener('mousemove',h);
    return ()=>window.removeEventListener('mousemove',h);
  },[mx,my]);

  return (
    <div style={{ background:BG, color:'#fff', fontFamily:'Inter,sans-serif', overflowX:'hidden' }}>
      <Grain/>

      {/* Cursor glow */}
      <motion.div style={{ position:'fixed', pointerEvents:'none', zIndex:0, width:600, height:600, borderRadius:'50%', x:sx, y:sy, translateX:'-50%', translateY:'-50%', background:'radial-gradient(circle,rgba(212,175,55,0.04) 0%,transparent 70%)' }}/>

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section ref={heroRef} style={{ position:'relative', minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', textAlign:'center', padding:'0 24px', overflow:'hidden' }}>

        {/* Ambient background layers */}
        <div style={{ position:'absolute', inset:0, pointerEvents:'none', background:'radial-gradient(ellipse 100% 65% at 50% -10%,rgba(212,175,55,0.16) 0%,transparent 65%)' }}/>
        <motion.div style={{ position:'absolute', top:'-20%', left:'20%', width:500, height:500, borderRadius:'50%', background:'radial-gradient(circle,rgba(26,216,214,0.06) 0%,transparent 70%)', pointerEvents:'none' }}
          animate={{ x:[0,40,-20,0], y:[0,-30,15,0] }} transition={{ duration:18, repeat:Infinity, ease:'easeInOut' }}/>
        <motion.div style={{ position:'absolute', bottom:'-10%', right:'15%', width:400, height:400, borderRadius:'50%', background:'radial-gradient(circle,rgba(212,175,55,0.07) 0%,transparent 70%)', pointerEvents:'none' }}
          animate={{ x:[0,-30,20,0], y:[0,20,-10,0] }} transition={{ duration:22, repeat:Infinity, ease:'easeInOut', delay:4 }}/>

        {/* Floating film-frame lines */}
        {[...Array(3)].map((_,i)=>(
          <motion.div key={i} style={{ position:'absolute', inset:0, border:'1px solid rgba(212,175,55,0.04)', borderRadius:24, margin:`${(i+1)*40}px`, pointerEvents:'none' }}
            animate={{ opacity:[0.3,0.7,0.3], scale:[1,1.01,1] }} transition={{ duration:6+i*2, repeat:Infinity, ease:'easeInOut', delay:i*1.5 }}/>
        ))}

        <motion.div style={{ opacity:heroOpacity, y:heroY, position:'relative', zIndex:1, maxWidth:900 }}>
          {/* Badge */}
          <motion.div initial={{ opacity:0, scale:0.8 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.2, duration:0.5 }}
            style={{ display:'inline-flex', alignItems:'center', gap:8, padding:'6px 16px', borderRadius:20, background:'rgba(212,175,55,0.1)', border:'1px solid rgba(212,175,55,0.2)', marginBottom:28 }}>
            <Sparkles size={13} style={{ color:G }}/>
            <span style={{ fontSize:12, fontWeight:600, color:G, letterSpacing:'0.08em', textTransform:'uppercase' }}>Now with Kling 3.0 · 4K Pre-Viz</span>
          </motion.div>

          {/* Headline */}
          <motion.h1 initial={{ opacity:0, y:40 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.35, duration:0.8, ease: [0.22,1,0.36,1] as any }}
            style={{ fontFamily:'Cormorant Garamond, serif', fontSize:'clamp(44px,7.5vw,88px)', fontWeight:700, lineHeight:1.05, letterSpacing:'-0.02em', marginBottom:12 }}>
            <span style={{ background:`linear-gradient(135deg,${GL} 0%,${G} 50%,${GD} 100%)`, WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
              The AI Brain
            </span>
            <br/>
            <span style={{ color:'#E8EAFF' }}>Behind Every Great</span>
            <br/>
            <span style={{ position:'relative' }}>
              <RotatingWord words={['Telugu Film','Indie Story','Bollywood Hit','Studio Series','Short Film']}/>
            </span>
          </motion.h1>

          {/* Subheadline */}
          <motion.p initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.55, duration:0.7 }}
            style={{ fontSize:'clamp(16px,2.2vw,21px)', color:'rgba(232,234,255,0.65)', lineHeight:1.65, maxWidth:640, margin:'0 auto 36px' }}>
            Script to screen — AI screenwriting, 4K storyboards, schedules, call sheets, casting and budget in one studio-grade platform built for Indian cinema.
          </motion.p>

          {/* CTA buttons */}
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.7 }}
            style={{ display:'flex', flexWrap:'wrap', gap:12, justifyContent:'center', marginBottom:48 }}>
            <Link to="/auth/signup">
              <motion.div whileHover={{ scale:1.04, boxShadow:`0 0 40px rgba(212,175,55,0.5)` }} whileTap={{ scale:0.97 }}
                style={{ display:'inline-flex', alignItems:'center', gap:9, padding:'13px 30px', borderRadius:12, background:`linear-gradient(135deg,${GL},${G},${GD})`, color:'#050505', fontWeight:700, fontSize:16, cursor:'pointer', letterSpacing:'0.02em' }}>
                Start Free — No Card Needed <ArrowRight size={16}/>
              </motion.div>
            </Link>
            <motion.a href="#features" whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
              style={{ display:'inline-flex', alignItems:'center', gap:9, padding:'13px 28px', borderRadius:12, background:'transparent', border:'1px solid rgba(212,175,55,0.3)', color:G, fontWeight:600, fontSize:16, cursor:'pointer', textDecoration:'none' }}>
              <Play size={15} fill={G}/> Watch Demo
            </motion.a>
          </motion.div>

          {/* Stats row */}
          <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.9 }}
            style={{ display:'flex', flexWrap:'wrap', justifyContent:'center', gap:8 }}>
            {STATS.map(s=>(
              <div key={s.l} style={{ padding:'7px 16px', borderRadius:20, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', fontSize:13, color:'rgba(232,234,255,0.7)', fontWeight:500 }}>
                <span style={{ color:G, fontWeight:700 }}>{s.n}</span> {s.l}
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:1.6 }}
          style={{ position:'absolute', bottom:32, left:'50%', transform:'translateX(-50%)' }}>
          <motion.div animate={{ y:[0,8,0] }} transition={{ duration:2, repeat:Infinity, ease:'easeInOut' }}>
            <ChevronDown size={24} style={{ color:'rgba(212,175,55,0.4)' }}/>
          </motion.div>
        </motion.div>
      </section>

      {/* ── STUDIO TICKER ─────────────────────────────────────── */}
      <section style={{ padding:'28px 0', borderTop:'1px solid rgba(255,255,255,0.05)', borderBottom:'1px solid rgba(255,255,255,0.05)', background:'rgba(255,255,255,0.01)' }}>
        <p style={{ textAlign:'center', fontSize:11, letterSpacing:'0.16em', color:'rgba(255,255,255,0.25)', textTransform:'uppercase', marginBottom:16 }}>
          Trusted by productions working with
        </p>
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <Ticker/><Ticker reverse/>
        </div>
      </section>

      {/* ── PROBLEM / SOLUTION ────────────────────────────────── */}
      <section id="why" style={{ maxWidth:1080, margin:'0 auto', padding:'100px 24px' }}>
        <InView>
          <h2 style={{ textAlign:'center', fontFamily:'Cormorant Garamond,serif', fontSize:'clamp(28px,4vw,46px)', fontWeight:700, color:'#E8EAFF', marginBottom:56 }}>
            Why filmmakers switch to CinexUniverse
          </h2>
        </InView>
        <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-80px' }}
          variants={stagger(0.06)} style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
          <motion.div variants={fadeUp} style={{ borderRadius:20, padding:'32px 28px', background:'rgba(255,100,72,0.03)', border:'1px solid rgba(255,100,72,0.14)' }}>
            <h3 style={{ fontSize:17, fontWeight:700, color:'#FF6448', marginBottom:20, display:'flex', alignItems:'center', gap:9 }}><X size={18}/>The Old Way</h3>
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {PAINS.map(p=>(
                <motion.div key={p} variants={fadeUp} style={{ display:'flex', alignItems:'flex-start', gap:10, fontSize:14, color:'rgba(232,234,255,0.55)', lineHeight:1.5 }}>
                  <X size={14} style={{ color:'#FF6448', flexShrink:0, marginTop:2 }}/>{p}
                </motion.div>
              ))}
            </div>
          </motion.div>
          <motion.div variants={fadeUp} style={{ borderRadius:20, padding:'32px 28px', background:'rgba(212,175,55,0.03)', border:'1px solid rgba(212,175,55,0.18)' }}>
            <h3 style={{ fontSize:17, fontWeight:700, color:G, marginBottom:20, display:'flex', alignItems:'center', gap:9 }}><Check size={18}/>The CinexUniverse Way</h3>
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {GAINS.map(g=>(
                <motion.div key={g} variants={fadeUp} style={{ display:'flex', alignItems:'flex-start', gap:10, fontSize:14, color:'rgba(232,234,255,0.8)', lineHeight:1.5 }}>
                  <Check size={14} style={{ color:G, flexShrink:0, marginTop:2 }}/>{g}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* ── FEATURES GRID ─────────────────────────────────────── */}
      <section id="features" style={{ maxWidth:1200, margin:'0 auto', padding:'80px 24px' }}>
        <InView>
          <h2 style={{ textAlign:'center', fontFamily:'Cormorant Garamond,serif', fontSize:'clamp(28px,4vw,46px)', fontWeight:700, color:'#E8EAFF', marginBottom:8 }}>
            Everything your film needs
          </h2>
          <p style={{ textAlign:'center', fontSize:17, color:'#6b7280', marginBottom:52 }}>12 production modules · one seamless workspace</p>
        </InView>
        <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-80px' }}
          variants={stagger(0.05)}
          style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:14 }}>
          {FEATURES.map((f,i)=><FeatureCard key={f.name} {...f} index={i}/>)}
        </motion.div>
      </section>

      {/* ── STATS COUNTER SECTION ─────────────────────────────── */}
      <section style={{ padding:'80px 24px', background:'rgba(212,175,55,0.02)', borderTop:'1px solid rgba(212,175,55,0.08)', borderBottom:'1px solid rgba(212,175,55,0.08)' }}>
        <motion.div initial="hidden" whileInView="show" viewport={{ once:true }}
          variants={stagger(0.12)}
          style={{ maxWidth:900, margin:'0 auto', display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:24, textAlign:'center' }}>
          {[
            { n:12000, s:'+', l:'Filmmakers worldwide' },
            { n:48, s:'', l:'Countries using CINEX' },
            { n:3200000, s:'+', l:'Scripts created' },
            { n:4100000, s:'+', l:'Call sheets sent' },
          ].map(s=>(
            <motion.div key={s.l} variants={fadeUp}>
              <div style={{ fontSize:'clamp(36px,5vw,58px)', fontWeight:700, fontFamily:'Cormorant Garamond,serif', color:G, lineHeight:1 }}>
                <Counter to={s.n} suffix={s.s}/>
              </div>
              <div style={{ fontSize:14, color:'rgba(232,234,255,0.5)', marginTop:8 }}>{s.l}</div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── TESTIMONIALS ──────────────────────────────────────── */}
      <section style={{ maxWidth:1100, margin:'0 auto', padding:'100px 24px' }}>
        <InView>
          <h2 style={{ textAlign:'center', fontFamily:'Cormorant Garamond,serif', fontSize:'clamp(26px,4vw,42px)', fontWeight:700, color:'#E8EAFF', marginBottom:52 }}>
            Trusted by India's best filmmakers
          </h2>
        </InView>
        <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-60px' }}
          variants={stagger(0.12)}
          style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(300px,1fr))', gap:20 }}>
          {TESTIMONIALS.map(t=>(
            <motion.div key={t.name} variants={fadeUp}
              style={{ background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:20, padding:'28px 24px', position:'relative' }}>
              <div style={{ fontSize:48, color:`${G}18`, fontFamily:'Georgia,serif', lineHeight:1, marginBottom:12, display:'block' }}>"</div>
              <p style={{ fontSize:14, color:'rgba(232,234,255,0.72)', lineHeight:1.75, marginBottom:24, fontStyle:'italic' }}>{t.quote}</p>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ width:44, height:44, borderRadius:'50%', background:`linear-gradient(135deg,${G}44,${CY}22)`, border:`1px solid ${G}44`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:15, fontWeight:700, color:G }}>{t.avatar}</div>
                <div>
                  <div style={{ fontSize:14, fontWeight:600, color:'#E8EAFF' }}>{t.name}</div>
                  <div style={{ fontSize:12, color:'#6b7280', marginTop:2 }}>{t.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* ── PRICING ───────────────────────────────────────────── */}
      <section id="pricing" style={{ maxWidth:1200, margin:'0 auto', padding:'80px 24px' }}>
        <InView>
          <h2 style={{ textAlign:'center', fontFamily:'Cormorant Garamond,serif', fontSize:'clamp(28px,4vw,46px)', fontWeight:700, color:'#E8EAFF', marginBottom:8 }}>
            One platform. Every budget.
          </h2>
          <p style={{ textAlign:'center', fontSize:16, color:'#6b7280', marginBottom:24 }}>From short film to studio blockbuster</p>
        </InView>
        {/* Currency toggle */}
        <div style={{ display:'flex', justifyContent:'center', marginBottom:40 }}>
          <div style={{ display:'flex', gap:2, padding:4, borderRadius:12, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)' }}>
            {(['INR','USD'] as const).map(c=>(
              <motion.button key={c} onClick={()=>setCurrency(c)} whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
                style={{ padding:'7px 22px', borderRadius:9, border:'none', background:currency===c?G:'transparent', color:currency===c?'#050505':'#8892B0', fontWeight:currency===c?700:500, fontSize:14, cursor:'pointer', transition:'all 0.2s' }}>
                {c==='INR'?'₹ INR':'$ USD'}
              </motion.button>
            ))}
          </div>
        </div>
        <motion.div initial="hidden" whileInView="show" viewport={{ once:true, margin:'-80px' }}
          variants={stagger(0.08)}
          style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:18, alignItems:'stretch' }}>
          {PLANS.map(p=><PlanCard key={p.name} plan={p} currency={currency}/>)}
        </motion.div>
        <motion.p initial={{ opacity:0 }} whileInView={{ opacity:1 }} viewport={{ once:true }}
          style={{ textAlign:'center', fontSize:13, color:'rgba(232,234,255,0.3)', marginTop:24 }}>
          All plans include 7-day free trial · Cancel anytime · Razorpay + Stripe + PhonePe UPI accepted
        </motion.p>
      </section>

      {/* ── CASTING CTA ───────────────────────────────────────── */}
      <section style={{ padding:'70px 24px', background:'rgba(26,216,214,0.02)', borderTop:'1px solid rgba(26,216,214,0.08)', borderBottom:'1px solid rgba(26,216,214,0.08)' }}>
        <InView>
          <div style={{ maxWidth:700, margin:'0 auto', textAlign:'center' }}>
            <Film size={40} style={{ color:CY, margin:'0 auto 20px' }}/>
            <h2 style={{ fontFamily:'Cormorant Garamond,serif', fontSize:'clamp(26px,4vw,40px)', fontWeight:700, color:'#E8EAFF', marginBottom:14 }}>
              Are you an actor or actress?
            </h2>
            <p style={{ fontSize:16, color:'rgba(232,234,255,0.6)', marginBottom:28, lineHeight:1.7 }}>
              Create your casting profile and get discovered by filmmakers across India. Verified profiles appear directly in production dashboards.
            </p>
            <Link to="/casting/enroll">
              <motion.div whileHover={{ scale:1.04, boxShadow:`0 0 40px rgba(26,216,214,0.3)` }} whileTap={{ scale:0.97 }}
                style={{ display:'inline-flex', alignItems:'center', gap:9, padding:'13px 32px', borderRadius:12, background:CY, color:'#050505', fontWeight:700, fontSize:16, cursor:'pointer' }}>
                Enroll as Cast Member <ArrowRight size={16}/>
              </motion.div>
            </Link>
          </div>
        </InView>
      </section>

      {/* ── FINAL CTA ─────────────────────────────────────────── */}
      <section style={{ padding:'120px 24px', position:'relative', overflow:'hidden', textAlign:'center' }}>
        <motion.div style={{ position:'absolute', inset:0, pointerEvents:'none' }} initial={{ opacity:0 }} whileInView={{ opacity:1 }} viewport={{ once:true }}>
          <div style={{ position:'absolute', top:'50%', left:'50%', transform:'translate(-50%,-50%)', width:700, height:700, borderRadius:'50%', background:'radial-gradient(circle,rgba(212,175,55,0.1) 0%,transparent 70%)' }}/>
        </motion.div>
        <InView style={{ position:'relative', zIndex:1 }}>
          <h2 style={{ fontFamily:'Cormorant Garamond,serif', fontSize:'clamp(36px,6vw,70px)', fontWeight:700, lineHeight:1.08, marginBottom:20 }}>
            <span style={{ background:`linear-gradient(135deg,${GL},${G},${GD})`, WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
              Your Next Film<br/>Starts Here
            </span>
          </h2>
          <p style={{ fontSize:18, color:'rgba(232,234,255,0.55)', marginBottom:36, maxWidth:500, margin:'0 auto 36px' }}>
            Join 12,000+ directors, producers and crew who use CinexUniverse to make films that matter.
          </p>
          <div style={{ display:'flex', flexWrap:'wrap', gap:12, justifyContent:'center' }}>
            <Link to="/auth/signup">
              <motion.div whileHover={{ scale:1.05, boxShadow:`0 0 60px rgba(212,175,55,0.5)` }} whileTap={{ scale:0.97 }}
                style={{ display:'inline-flex', alignItems:'center', gap:9, padding:'14px 36px', borderRadius:12, background:`linear-gradient(135deg,${GL},${G},${GD})`, color:'#050505', fontWeight:700, fontSize:17, cursor:'pointer' }}>
                Create Free Account <ArrowRight size={18}/>
              </motion.div>
            </Link>
            <Link to="/pricing">
              <motion.div whileHover={{ scale:1.04 }} whileTap={{ scale:0.97 }}
                style={{ display:'inline-flex', alignItems:'center', gap:9, padding:'14px 28px', borderRadius:12, border:`1px solid rgba(212,175,55,0.3)`, color:G, fontWeight:600, fontSize:17, cursor:'pointer' }}>
                View Pricing
              </motion.div>
            </Link>
          </div>
          <div style={{ display:'flex', flexWrap:'wrap', gap:16, justifyContent:'center', marginTop:28 }}>
            {['Free plan available','No credit card required','Cancel anytime'].map(t=>(
              <div key={t} style={{ display:'flex', alignItems:'center', gap:6, fontSize:13, color:'rgba(232,234,255,0.4)' }}>
                <Check size={13} style={{ color:`${G}88` }}/>{t}
              </div>
            ))}
          </div>
        </InView>
      </section>
    </div>
  );
}
