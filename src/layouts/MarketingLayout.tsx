import { useEffect, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Twitter, Github, Linkedin, Youtube, Menu, X } from 'lucide-react';
import { CinexLogo } from '../components/ui/CinexLogo';

const NAV_LINKS = [
  { label: 'Features',   to: '/#features' },
  { label: 'Pricing',    to: '/pricing' },
  { label: 'Enterprise', to: '/enterprise' },
];

export function MarketingLayout() {
  const [scrolled, setScrolled]   = useState(false);
  const [menuOpen, setMenuOpen]   = useState(false);
  const location = useLocation();

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', fn, { passive: true });
    return () => window.removeEventListener('scroll', fn);
  }, []);

  // Close menu on route change
  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  const navBg = scrolled || menuOpen ? 'rgba(5,5,5,0.97)' : 'transparent';

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', backgroundColor:'#050505', color:'#FFFFFF', fontFamily:'Inter, sans-serif' }}>

      {/* ── Navbar ── */}
      <header style={{ position:'fixed', top:0, left:0, right:0, zIndex:200 }}>
        <nav style={{ height:64, display:'flex', alignItems:'center', padding:'0 20px',
          backgroundColor: navBg,
          backdropFilter: scrolled ? 'blur(16px)' : 'none',
          WebkitBackdropFilter: scrolled ? 'blur(16px)' : 'none',
          boxShadow: scrolled ? '0 1px 0 rgba(212,175,55,0.1)' : 'none',
          transition: 'background-color 0.25s, box-shadow 0.25s',
        }}>

          {/* Logo */}
          <Link to="/" style={{ textDecoration:'none', flexShrink:0 }}>
            <CinexLogo size="md" scheme="gold"/>
          </Link>

          {/* Desktop nav — hidden on mobile via CSS */}
          <div className="nav-desktop" style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}>
            {NAV_LINKS.map(link=>(
              <Link key={link.to} to={link.to}
                style={{ fontSize:14, fontWeight:500, padding:'6px 14px', borderRadius:8, textDecoration:'none',
                  color: location.pathname === link.to ? '#D4AF37' : 'rgba(232,234,255,0.85)',
                  transition:'color 0.15s' }}
                onMouseEnter={e => (e.currentTarget as HTMLAnchorElement).style.color='#D4AF37'}
                onMouseLeave={e => (e.currentTarget as HTMLAnchorElement).style.color = location.pathname===link.to ? '#D4AF37' : 'rgba(232,234,255,0.85)'}>
                {link.label}
              </Link>
            ))}
          </div>

          {/* Desktop auth — hidden on mobile via CSS */}
          <div className="nav-desktop" style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
            <Link to="/auth/login"
              style={{ fontSize:13, fontWeight:500, padding:'6px 14px', borderRadius:8, textDecoration:'none',
                color:'rgba(232,234,255,0.85)', border:'1px solid rgba(255,255,255,0.12)', transition:'all 0.15s' }}
              onMouseEnter={e=>{ const el=e.currentTarget as HTMLAnchorElement; el.style.borderColor='rgba(212,175,55,0.4)'; el.style.color='#D4AF37'; }}
              onMouseLeave={e=>{ const el=e.currentTarget as HTMLAnchorElement; el.style.borderColor='rgba(255,255,255,0.12)'; el.style.color='rgba(232,234,255,0.85)'; }}>
              Sign In
            </Link>
            <Link to="/auth/signup"
              style={{ fontSize:13, fontWeight:700, padding:'7px 18px', borderRadius:8, textDecoration:'none',
                color:'#03050F', background:'#D4AF37', transition:'background 0.15s' }}
              onMouseEnter={e=>((e.currentTarget as HTMLAnchorElement).style.background='#EDD37A')}
              onMouseLeave={e=>((e.currentTarget as HTMLAnchorElement).style.background='#D4AF37')}>
              Start Free
            </Link>
          </div>

          {/* Mobile right side — shown on mobile via CSS */}
          <div className="nav-mobile" style={{ marginLeft:'auto', display:'none', alignItems:'center', gap:8 }}>
            <Link to="/auth/signup"
              style={{ fontSize:12, fontWeight:700, padding:'6px 14px', borderRadius:8,
                textDecoration:'none', color:'#03050F', background:'#D4AF37' }}>
              Start Free
            </Link>
            <button onClick={()=>setMenuOpen(v=>!v)}
              style={{ width:36, height:36, borderRadius:8, background:'rgba(255,255,255,0.06)',
                border:'1px solid rgba(255,255,255,0.1)', color:'rgba(232,234,255,0.8)',
                display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}>
              {menuOpen ? <X size={18}/> : <Menu size={18}/>}
            </button>
          </div>
        </nav>

        {/* Gold glow line */}
        <div style={{ height:1, background:'linear-gradient(90deg,transparent,#D4AF37 30%,#1AD8D6 70%,transparent)',
          opacity: scrolled ? 1 : 0, transition:'opacity 0.25s' }}/>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div style={{ background:'rgba(5,5,5,0.98)', borderBottom:'1px solid rgba(212,175,55,0.1)', padding:'10px 20px 18px' }}>
            {NAV_LINKS.map(link=>(
              <Link key={link.to} to={link.to}
                style={{ display:'block', fontSize:15, fontWeight:500, padding:'11px 0',
                  color:'rgba(232,234,255,0.85)', textDecoration:'none',
                  borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
                {link.label}
              </Link>
            ))}
            <Link to="/auth/login"
              style={{ display:'block', fontSize:15, fontWeight:500, padding:'11px 0',
                color:'rgba(232,234,255,0.85)', textDecoration:'none',
                borderBottom:'1px solid rgba(255,255,255,0.05)' }}>
              Sign In
            </Link>
            <Link to="/auth/signup"
              style={{ display:'block', marginTop:12, textAlign:'center', fontSize:14,
                fontWeight:700, padding:'11px', borderRadius:10, background:'#D4AF37',
                color:'#050505', textDecoration:'none' }}>
              Create Free Account
            </Link>
          </div>
        )}
      </header>

      {/* Content */}
      <main style={{ flex:1, paddingTop:64 }}>
        <Outlet/>
      </main>

      {/* Footer */}
      <footer style={{ backgroundColor:'rgba(5,5,5,0.98)', borderTop:'1px solid rgba(212,175,55,0.1)',
        padding:'20px 24px', display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
        <span style={{ fontSize:12, color:'rgba(232,234,255,0.4)' }}>
          © {new Date().getFullYear()} CinexUniverse. All rights reserved.
        </span>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          {[
            { icon:Twitter,  href:'https://twitter.com/cinexuniverse' },
            { icon:Github,   href:'https://github.com/cinexuniverse' },
            { icon:Linkedin, href:'https://linkedin.com/company/cinexuniverse' },
            { icon:Youtube,  href:'https://youtube.com/@cinexuniverse' },
          ].map(({ icon:Icon, href })=>(
            <a key={href} href={href} target="_blank" rel="noopener noreferrer"
              style={{ color:'rgba(232,234,255,0.35)', display:'flex', transition:'color 0.15s' }}
              onMouseEnter={e=>((e.currentTarget as HTMLAnchorElement).style.color='#D4AF37')}
              onMouseLeave={e=>((e.currentTarget as HTMLAnchorElement).style.color='rgba(232,234,255,0.35)')}>
              <Icon size={17} strokeWidth={1.75}/>
            </a>
          ))}
        </div>
      </footer>
    </div>
  );
}
