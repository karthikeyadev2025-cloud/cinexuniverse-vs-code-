import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, RefreshCw, Users, Phone, Mail, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const CORAL = '#FF6448';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

const DEPARTMENTS = ['Direction', 'Camera', 'Art', 'Costume', 'Makeup', 'Sound', 'Lighting', 'Production', 'Post-Production', 'Music'];

const DEPT_COLORS: Record<string, string> = {
  Direction: GOLD,
  Camera: CYAN,
  Art: '#F59E0B',
  Costume: CORAL,
  Makeup: '#EC4899',
  Sound: '#38BDF8',
  Lighting: '#FACC15',
  Production: '#60A5FA',
  'Post-Production': '#4ADE80',
  Music: '#FB923C',
};

interface Member {
  id: string;
  name: string;
  role: string | null;
  department: string;
  email: string | null;
  phone: string | null;
  agency: string | null;
  rate: number | null;
  currency: string | null;
  notes: string | null;
}

const emptyForm = { name: '', role: '', department: 'Direction', email: '', phone: '', agency: '', rate: '', currency: 'INR', notes: '' };

export default function DepartmentsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [activeTab, setActiveTab] = useState('Direction');
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data, error } = await supabase.from('department_entries').select('*').eq('project_id', projectId).order('name');
    if (error) addToast({ title: 'Failed to load crew', description: error.message, variant: 'error' });
    setMembers((data ?? []) as Member[]);
    setLoading(false);
  }, [projectId, addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!projectId || !user || !form.name.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('department_entries').insert({
      project_id: projectId,
      user_id: user.id,
      name: form.name.trim(),
      role: form.role || null,
      department: form.department,
      email: form.email || null,
      phone: form.phone || null,
      agency: form.agency || null,
      rate: form.rate ? parseFloat(form.rate) : null,
      currency: form.currency,
      notes: form.notes || null,
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) {
      addToast({ title: 'Failed to add member', description: error?.message, variant: 'error' });
      return;
    }
    setMembers(prev => [...prev, data as Member]);
    addToast({ title: 'Member added', variant: 'success' });
    setShowForm(false);
    setForm({ ...emptyForm, department: activeTab });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('department_entries').delete().eq('id', id);
    if (error) return addToast({ title: 'Delete failed', description: error.message, variant: 'error' });
    setMembers(prev => prev.filter(m => m.id !== id));
  };

  const filtered = members.filter(m => m.department === activeTab);
  const countByDept = DEPARTMENTS.reduce((acc, d) => {
    acc[d] = members.filter(m => m.department === d).length;
    return acc;
  }, {} as Record<string, number>);

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.55rem 0.7rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };

  const openForm = () => {
    setForm({ ...emptyForm, department: activeTab });
    setShowForm(true);
  };

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Departments</h1>
          <p style={{ color: '#8892B0', fontSize: '0.85rem', marginTop: '0.25rem' }}>{members.length} crew members across {DEPARTMENTS.length} departments</p>
        </div>
        <button onClick={openForm}
          style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
          <Plus size={16} /> Add Member
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap', borderBottom: '1px solid #1A1A2E', paddingBottom: '0.5rem' }}>
        {DEPARTMENTS.map(dept => {
          const color = DEPT_COLORS[dept] ?? '#8892B0';
          const isActive = activeTab === dept;
          const count = countByDept[dept] ?? 0;
          return (
            <button key={dept} onClick={() => setActiveTab(dept)}
              style={{
                background: isActive ? color + '22' : 'transparent',
                border: `1px solid ${isActive ? color : '#1A1A2E'}`,
                borderRadius: '8px', padding: '0.45rem 0.85rem',
                color: isActive ? color : '#8892B0',
                cursor: 'pointer', fontSize: '0.8rem', fontWeight: isActive ? 600 : 500,
                display: 'flex', alignItems: 'center', gap: '0.4rem',
              }}>
              {dept}
              {count > 0 && <span style={{ background: color + '33', color, fontSize: '0.65rem', borderRadius: '10px', padding: '0.05rem 0.4rem', fontWeight: 700 }}>{count}</span>}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8892B0' }}>
          <RefreshCw size={20} style={{ color: GOLD }} className="animate-spin" /> Loading...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#0A0A12', borderRadius: '16px', border: '1px dashed #2A2A3E' }}>
          <Users size={48} style={{ color: DEPT_COLORS[activeTab], margin: '0 auto 1rem' }} />
          <h3 style={{ color: SNOW, fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>No {activeTab} Crew Yet</h3>
          <p style={{ color: '#8892B0', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Add crew members to the {activeTab} department.</p>
          <button onClick={openForm} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem 1.5rem', fontWeight: 700, cursor: 'pointer' }}>
            Add First Member
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {filtered.map(m => {
            const color = DEPT_COLORS[m.department] ?? '#8892B0';
            const initials = m.name.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2);
            return (
              <div key={m.id} style={{ background: '#0A0A12', borderRadius: '12px', border: '1px solid #1A1A2E', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{ background: color + '22', color, borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0 }}>
                    {initials}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: SNOW, fontWeight: 600, fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
                    {m.role && <div style={{ color: color, fontSize: '0.75rem' }}>{m.role}</div>}
                  </div>
                  <button onClick={() => handleDelete(m.id)} title="Delete"
                    style={{ background: 'rgba(255,100,72,0.1)', border: 'none', borderRadius: '4px', padding: '0.3rem', color: CORAL, cursor: 'pointer', display: 'flex' }}>
                    <Trash2 size={12} />
                  </button>
                </div>
                {(m.phone || m.email) && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', borderTop: '1px solid #1A1A2E', paddingTop: '0.6rem' }}>
                    {m.phone && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#8892B0', fontSize: '0.78rem' }}>
                        <Phone size={11} /> {m.phone}
                      </div>
                    )}
                    {m.email && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#8892B0', fontSize: '0.78rem' }}>
                        <Mail size={11} /> {m.email}
                      </div>
                    )}
                  </div>
                )}
                {m.rate != null && (
                  <div style={{ color: GOLD, fontSize: '0.78rem', fontWeight: 600, borderTop: '1px solid #1A1A2E', paddingTop: '0.5rem' }}>
                    {m.currency === 'USD' ? '$' : '₹'}{Number(m.rate).toLocaleString()}/day
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '500px', color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: GOLD }}>Add Crew Member</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full name" style={inputStyle} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Department</label>
                <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} style={inputStyle}>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Role</label>
                <input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} placeholder="e.g. DOP, Editor" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Email</label>
                <input type='email' value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Phone</label>
                <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Agency</label>
                <input value={form.agency} onChange={e => setForm(f => ({ ...f, agency: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Daily Rate</label>
                <input type='number' value={form.rate} onChange={e => setForm(f => ({ ...f, rate: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Currency</label>
                <select value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))} style={inputStyle}>
                  {['INR', 'USD'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <button onClick={handleAdd} disabled={saving || !form.name.trim()}
              style={{ background: saving || !form.name.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem', fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: '1rem', fontSize: '0.9rem' }}>
              {saving ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
