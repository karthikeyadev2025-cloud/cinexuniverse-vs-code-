import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Clapperboard } from 'lucide-react';
import { CinexLogo } from '../../components/ui/CinexLogo';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

const GRAIN_SVG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.08'/%3E%3C/svg%3E")`;

type ProjectType = 'Feature Film' | 'Short Film' | 'Web Series' | 'Commercial' | 'Other';
type Language = 'English' | 'Telugu' | 'Hindi' | 'Tamil' | 'Kannada' | 'Other';

const PROJECT_TYPES: ProjectType[] = ['Feature Film', 'Short Film', 'Web Series', 'Commercial', 'Other'];
const LANGUAGES: Language[] = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Other'];

interface SelectButtonProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

function SelectButton({ label, selected, onClick }: SelectButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150"
      style={{
        background: selected ? 'rgba(212,175,55,0.18)' : 'rgba(255,255,255,0.04)',
        border: selected ? '1.5px solid #D4AF37' : '1.5px solid rgba(255,255,255,0.08)',
        color: selected ? '#D4AF37' : '#c8cad8',
      }}
    >
      {label}
    </button>
  );
}

export default function OnboardingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  const [projectName, setProjectName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType | null>(null);
  const [language, setLanguage] = useState<Language | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayName = profile?.display_name ?? user?.user_metadata?.full_name ?? 'Filmmaker';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!projectName.trim()) {
      setError('Please enter a project name.');
      return;
    }
    if (!projectType) {
      setError('Please select a project type.');
      return;
    }
    if (!language) {
      setError('Please select a primary language.');
      return;
    }
    if (!user) {
      setError('Session expired. Please sign in again.');
      return;
    }

    setLoading(true);

    // Ensure profile exists before creating project
    await supabase.from('profiles').upsert({
      id: user.id,
      display_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Filmmaker',
      user_type: user.user_metadata?.user_type || 'Director',
      is_admin: false,
      plan: 'spotlight',
    }, { onConflict: 'id' });

    const { error: insertError } = await supabase.from('projects').insert({
      owner_id: user.id,
      user_id: user.id,
      name: projectName.trim(),
      type: projectType,
      primary_language: language,
      status: 'active',
      genre: [],
    });

    setLoading(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    navigate('/app');
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{
        background: '#03050F',
        backgroundImage: `radial-gradient(ellipse 90% 60% at 50% -10%, rgba(212,175,55,0.15) 0%, transparent 70%), ${GRAIN_SVG}`,
      }}
    >
      <div
        className="card-cinema w-full max-w-lg rounded-2xl"
        style={{ padding: '40px 32px' }}
      >
        {/* Header */}
        <div className="flex justify-center mb-8">
          <CinexLogo size="md" scheme="gold" />
        </div>

        {/* Welcome */}
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center gap-2 mb-3 rounded-full px-4 py-1.5 text-sm"
            style={{ background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.25)', color: '#D4AF37' }}
          >
            <Clapperboard size={14} />
            Account created successfully
          </div>
          <h1
            className="text-gradient-gold font-bold mb-2"
            style={{ fontSize: '28px', fontFamily: 'Cormorant Garamond, serif' }}
          >
            Welcome to CinexUniverse,
          </h1>
          <h2
            className="font-semibold mb-2"
            style={{ color: '#E8EAFF', fontSize: '22px' }}
          >
            {displayName}!
          </h2>
          <p style={{ color: '#8890a4', fontSize: '15px' }}>
            Let&apos;s create your first project to get you started.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-5">
            <label className="block mb-1.5 text-sm font-medium" style={{ color: '#c8cad8' }}>
              Project Name
            </label>
            <input
              type="text"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="e.g. Mahanati Remake, The Silent Forest…"
              className="input-cinema w-full"
            />
          </div>

          <div className="mb-5">
            <label className="block mb-2 text-sm font-medium" style={{ color: '#c8cad8' }}>
              Project Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PROJECT_TYPES.map((pt) => (
                <SelectButton
                  key={pt}
                  label={pt}
                  selected={projectType === pt}
                  onClick={() => setProjectType(pt)}
                />
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block mb-2 text-sm font-medium" style={{ color: '#c8cad8' }}>
              Primary Language
            </label>
            <div className="grid grid-cols-3 gap-2">
              {LANGUAGES.map((lang) => (
                <SelectButton
                  key={lang}
                  label={lang}
                  selected={language === lang}
                  onClick={() => setLanguage(lang)}
                />
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <p
              className="text-sm mb-4 rounded-lg px-3 py-2"
              style={{
                color: '#FF6448',
                background: 'rgba(255,100,72,0.1)',
                border: '1px solid rgba(255,100,72,0.25)',
              }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-gold w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={17} className="animate-spin" />
                Creating project…
              </>
            ) : (
              'Create Your First Project →'
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate('/app')}
            className="w-full mt-3 text-sm text-center hover:underline transition-colors"
            style={{ color: '#8890a4' }}
          >
            Skip for now
          </button>
        </form>
      </div>
    </div>
  );
}
