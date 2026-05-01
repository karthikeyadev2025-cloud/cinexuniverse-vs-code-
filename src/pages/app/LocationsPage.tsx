import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, RefreshCw, MapPin, Building, Phone, Mail, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const CORAL = '#FF6448';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

const LOCATION_TYPES = ['Interior', 'Exterior', 'Studio', 'Practical', 'Beach', 'Forest', 'Urban', 'Rural', 'Other'];
const PERMIT_STATUSES = ['Not Required', 'Pending', 'Applied', 'Approved', 'Rejected'];

interface Location {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  location_type: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  daily_rate: number | null;
  currency: string | null;
  permit_required: boolean;
  permit_status: string | null;
  notes: string | null;
}

const emptyForm = { name: '', address: '', city: '', location_type: 'Exterior', contact_name: '', contact_phone: '', contact_email: '', daily_rate: '', currency: 'INR', permit_required: false, permit_status: 'Not Required', notes: '' };

export default function LocationsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [filterType, setFilterType] = useState('');

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data, error } = await supabase.from('locations').select('*').eq('project_id', projectId).order('name');
    if (error) addToast({ title: 'Failed to load locations', description: error.message, variant: 'error' });
    setLocations((data ?? []) as Location[]);
    setLoading(false);
  }, [projectId, addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!projectId || !user || !form.name.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('locations').insert({
      project_id: projectId,
      user_id: user.id,
      name: form.name.trim(),
      address: form.address || null,
      city: form.city || null,
      location_type: form.location_type,
      contact_name: form.contact_name || null,
      contact_phone: form.contact_phone || null,
      contact_email: form.contact_email || null,
      daily_rate: form.daily_rate ? parseFloat(form.daily_rate) : null,
      currency: form.currency,
      permit_required: form.permit_required,
      permit_status: form.permit_status,
      notes: form.notes || null,
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) {
      addToast({ title: 'Failed to add location', description: error?.message, variant: 'error' });
      return;
    }
    setLocations(prev => [...prev, data as Location]);
    addToast({ title: 'Location added', variant: 'success' });
    setShowForm(false);
    setForm({ ...emptyForm });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('locations').delete().eq('id', id);
    if (error) return addToast({ title: 'Delete failed', description: error.message, variant: 'error' });
    setLocations(prev => prev.filter(l => l.id !== id));
  };

  const filtered = filterType ? locations.filter(l => l.location_type === filterType) : locations;

  const permitColor = (status: string | null) => {
    if (!status || status === 'Not Required') return '#8892B0';
    if (status === 'Approved') return '#4ADE80';
    if (status === 'Rejected') return CORAL;
    if (status === 'Applied') return CYAN;
    return GOLD;
  };

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.55rem 0.7rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Locations</h1>
          <p style={{ color: '#8892B0', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            {locations.length} location{locations.length !== 1 ? 's' : ''} · {locations.filter(l => l.permit_status === 'Approved').length} permit approved
          </p>
        </div>
        <button onClick={() => setShowForm(true)}
          style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
          <Plus size={16} /> Add Location
        </button>
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ ...inputStyle, maxWidth: 220 }}>
          <option value=''>All Types</option>
          {LOCATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8892B0' }}>
          <RefreshCw size={20} style={{ color: GOLD }} className="animate-spin" /> Loading...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#0A0A12', borderRadius: '16px', border: '1px dashed #2A2A3E' }}>
          <MapPin size={48} style={{ color: GOLD, margin: '0 auto 1rem' }} />
          <h3 style={{ color: SNOW, fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>
            {locations.length === 0 ? 'No Locations Yet' : 'No Matches'}
          </h3>
          <p style={{ color: '#8892B0', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
            {locations.length === 0 ? 'Scout and manage shoot locations with permit tracking.' : 'Try a different filter.'}
          </p>
          {locations.length === 0 && (
            <button onClick={() => setShowForm(true)} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem 1.5rem', fontWeight: 700, cursor: 'pointer' }}>
              Add First Location
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
          {filtered.map(l => (
            <div key={l.id} style={{ background: '#0A0A12', borderRadius: '12px', border: '1px solid #1A1A2E', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ display: 'flex', alignItems: 'start', gap: '0.75rem' }}>
                <div style={{ background: GOLD + '22', color: GOLD, borderRadius: '8px', padding: '0.5rem', flexShrink: 0 }}>
                  <Building size={18} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: SNOW, fontWeight: 600, fontSize: '0.95rem' }}>{l.name}</div>
                  {l.location_type && <div style={{ color: CYAN, fontSize: '0.72rem' }}>{l.location_type}</div>}
                </div>
                <button onClick={() => handleDelete(l.id)} title="Delete"
                  style={{ background: 'rgba(255,100,72,0.1)', border: 'none', borderRadius: '4px', padding: '0.3rem', color: CORAL, cursor: 'pointer', display: 'flex' }}>
                  <Trash2 size={12} />
                </button>
              </div>
              {(l.address || l.city) && (
                <div style={{ display: 'flex', alignItems: 'start', gap: '0.4rem', color: '#8892B0', fontSize: '0.78rem' }}>
                  <MapPin size={11} style={{ marginTop: 2, flexShrink: 0 }} />
                  <span>{[l.address, l.city].filter(Boolean).join(', ')}</span>
                </div>
              )}
              {l.contact_name && (
                <div style={{ borderTop: '1px solid #1A1A2E', paddingTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <div style={{ color: SNOW, fontSize: '0.8rem', fontWeight: 500 }}>{l.contact_name}</div>
                  {l.contact_phone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#8892B0', fontSize: '0.75rem' }}>
                      <Phone size={10} /> {l.contact_phone}
                    </div>
                  )}
                  {l.contact_email && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#8892B0', fontSize: '0.75rem' }}>
                      <Mail size={10} /> {l.contact_email}
                    </div>
                  )}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', borderTop: '1px solid #1A1A2E', paddingTop: '0.6rem' }}>
                {l.daily_rate != null ? (
                  <span style={{ color: GOLD, fontSize: '0.78rem', fontWeight: 600 }}>
                    {l.currency === 'USD' ? '$' : '₹'}{Number(l.daily_rate).toLocaleString()}/day
                  </span>
                ) : <span />}
                <span style={{ background: permitColor(l.permit_status) + '22', color: permitColor(l.permit_status), fontSize: '0.68rem', borderRadius: '4px', padding: '0.15rem 0.4rem', fontWeight: 600 }}>
                  {l.permit_status || 'Not Required'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', overflow: 'auto' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '540px', color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: GOLD }}>Add Location</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Ramoji Film City - Stage 3" style={inputStyle} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Type</label>
                <select value={form.location_type} onChange={e => setForm(f => ({ ...f, location_type: e.target.value }))} style={inputStyle}>
                  {LOCATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>City</label>
                <input value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} placeholder="Hyderabad" style={inputStyle} />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Address</label>
                <input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Contact Name</label>
                <input value={form.contact_name} onChange={e => setForm(f => ({ ...f, contact_name: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Phone</label>
                <input value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Email</label>
                <input type='email' value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Daily Rate</label>
                <input type='number' value={form.daily_rate} onChange={e => setForm(f => ({ ...f, daily_rate: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Currency</label>
                <select value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))} style={inputStyle}>
                  {['INR', 'USD'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Permit Status</label>
                <select value={form.permit_status} onChange={e => setForm(f => ({ ...f, permit_status: e.target.value, permit_required: e.target.value !== 'Not Required' }))} style={inputStyle}>
                  {PERMIT_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <button onClick={handleAdd} disabled={saving || !form.name.trim()}
              style={{ background: saving || !form.name.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem', fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: '1rem', fontSize: '0.9rem' }}>
              {saving ? 'Adding...' : 'Add Location'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
