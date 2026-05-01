import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, RefreshCw, DollarSign, TrendingUp, TrendingDown, Trash2, Printer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const CORAL = '#FF6448';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

const DEPARTMENTS = ['Direction', 'Camera', 'Art', 'Costume', 'Makeup', 'Sound', 'Lighting', 'Production', 'Post-Production', 'Music', 'Marketing', 'Miscellaneous'];
const CATEGORIES = ['above_the_line', 'below_the_line', 'post_production', 'other'];
const CATEGORY_LABELS: Record<string, string> = {
  above_the_line: 'Above The Line',
  below_the_line: 'Below The Line',
  post_production: 'Post-Production',
  other: 'Other',
};
const CURRENCIES = ['INR', 'USD'];

function fmt(n: number, currency: string) {
  return currency === 'INR' ? `₹${n.toLocaleString('en-IN')}` : `$${n.toLocaleString('en-US')}`;
}

function printBudget(rows: BudgetRow[], projectName = 'Budget') {
  const depts = ['Direction','Camera','Art','Costume','Makeup','Sound','Lighting','Production','Post-Production','Music','Marketing','Miscellaneous'];
  const totalEst = rows.reduce((s, r) => s + Number(r.estimated_amount || 0), 0);
  const totalAct = rows.reduce((s, r) => s + Number(r.actual_amount || 0), 0);
  const currency = rows[0]?.currency ?? 'INR';
  const deptRows = depts.map(dept => {
    const items = rows.filter(r => r.department === dept);
    if (!items.length) return '';
    const est = items.reduce((s, r) => s + Number(r.estimated_amount || 0), 0);
    const act = items.reduce((s, r) => s + Number(r.actual_amount || 0), 0);
    const lineItems = items.map(r => `<tr><td style="padding:4pt 8pt 4pt 16pt;color:#555">${r.line_item}</td><td style="padding:4pt 8pt;text-align:right;color:#333">${fmt(Number(r.estimated_amount)||0, r.currency)}</td><td style="padding:4pt 8pt;text-align:right;color:${Number(r.actual_amount||0) > Number(r.estimated_amount||0) ? '#d32f2f':'#2e7d32'}">${fmt(Number(r.actual_amount)||0, r.currency)}</td><td style="padding:4pt 8pt;color:#777;font-size:9pt">${r.notes||''}</td></tr>`).join('');
    return `<tr style="background:#f5f5f5"><td style="padding:6pt 8pt;font-weight:700">${dept}</td><td style="padding:6pt 8pt;text-align:right;font-weight:700">${fmt(est, currency)}</td><td style="padding:6pt 8pt;text-align:right;font-weight:700;color:${act > est ? '#d32f2f':'#2e7d32'}">${fmt(act, currency)}</td><td></td></tr>${lineItems}`;
  }).join('');
  const w = window.open('', '_blank'); if (!w) return;
  w.document.write(`<!DOCTYPE html><html><head><title>${projectName} Budget</title><style>
    body{font-family:Arial,sans-serif;font-size:10pt;color:#000;background:#fff;margin:0}
    .page{max-width:10in;padding:0.75in;margin:0 auto}
    h1{font-size:16pt;margin:0 0 4pt}
    .sub{color:#666;font-size:10pt;margin:0 0 18pt}
    table{width:100%;border-collapse:collapse;font-size:9.5pt}
    th{padding:6pt 8pt;background:#333;color:#fff;text-align:left}
    th:not(:first-child){text-align:right}
    tr{border-bottom:1px solid #eee}
    .total td{font-weight:700;font-size:11pt;background:#f9f9f9;padding:8pt}
  </style></head><body><div class="page">
    <h1>${projectName}</h1>
    <p class="sub">Budget Report · Generated ${new Date().toLocaleDateString()}</p>
    <table><thead><tr><th>Department / Line Item</th><th style="text-align:right">Estimated</th><th style="text-align:right">Actual</th><th>Notes</th></tr></thead>
    <tbody>${deptRows}</tbody>
    <tfoot><tr class="total"><td>TOTAL</td><td style="text-align:right">${fmt(totalEst, currency)}</td><td style="text-align:right;color:${totalAct > totalEst ? '#d32f2f':'#2e7d32'}">${fmt(totalAct, currency)}</td><td></td></tr></tfoot>
    </table>
  </div><script>window.onload=()=>{window.print();window.onafterprint=()=>window.close();}<\/script></body></html>`);
  w.document.close();
}

interface BudgetRow {
  id: string;
  category: string;
  department: string;
  line_item: string;
  estimated_amount: number;
  actual_amount: number;
  currency: string;
  notes: string | null;
  order_index: number;
}

const emptyForm = { category: 'below_the_line', department: 'Direction', line_item: '', estimated_amount: '', actual_amount: '', currency: 'INR', notes: '' };

export default function BudgetPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [rows, setRows] = useState<BudgetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [openDept, setOpenDept] = useState<Record<string, boolean>>({});

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data, error } = await supabase.from('budgets').select('*').eq('project_id', projectId).order('order_index');
    if (error) addToast({ title: 'Failed to load budget', description: error.message, variant: 'error' });
    setRows((data ?? []) as BudgetRow[]);
    setLoading(false);
  }, [projectId, addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!projectId || !user || !form.line_item.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('budgets').insert({
      project_id: projectId,
      user_id: user.id,
      category: form.category,
      department: form.department,
      line_item: form.line_item.trim(),
      estimated_amount: parseFloat(form.estimated_amount) || 0,
      actual_amount: parseFloat(form.actual_amount) || 0,
      currency: form.currency,
      notes: form.notes || null,
      order_index: rows.length,
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) {
      addToast({ title: 'Failed to add line item', description: error?.message, variant: 'error' });
      return;
    }
    setRows(prev => [...prev, data as BudgetRow]);
    addToast({ title: 'Line item added', variant: 'success' });
    setShowForm(false);
    setForm({ ...emptyForm });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('budgets').delete().eq('id', id);
    if (error) {
      addToast({ title: 'Delete failed', description: error.message, variant: 'error' });
      return;
    }
    setRows(prev => prev.filter(r => r.id !== id));
  };

  // Group by department
  const grouped = DEPARTMENTS.map(dept => {
    const items = rows.filter(r => r.department === dept);
    const estimated = items.reduce((s, r) => s + Number(r.estimated_amount || 0), 0);
    const actual = items.reduce((s, r) => s + Number(r.actual_amount || 0), 0);
    return { department: dept, items, estimated, actual };
  }).filter(g => g.items.length > 0);

  const totalEstimated = rows.reduce((s, r) => s + Number(r.estimated_amount || 0), 0);
  const totalActual = rows.reduce((s, r) => s + Number(r.actual_amount || 0), 0);
  const totalVariance = totalEstimated - totalActual;

  const fmt = (n: number, currency = 'INR') =>
    currency === 'USD' ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 0 })}` : `₹${n.toLocaleString('en-IN')}`;

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.55rem 0.7rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Budget</h1>
          <p style={{ color: '#8892B0', fontSize: '0.85rem', marginTop: '0.25rem' }}>{rows.length} line items across {grouped.length} departments</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => printBudget(rows)}
            style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.06)', color: SNOW, border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 500, cursor: 'pointer', fontSize: '0.875rem' }}>
            <Printer size={14}/> Export PDF
          </button>
          <button onClick={() => setShowForm(true)}
            style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
            <Plus size={16} /> Add Line Item
          </button>
        </div>
      </div>

      {!loading && rows.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
          {[
            { label: 'Total Estimated', value: fmt(totalEstimated), color: GOLD, icon: <DollarSign size={18} /> },
            { label: 'Total Actual', value: fmt(totalActual), color: CYAN, icon: <TrendingUp size={18} /> },
            { label: 'Variance', value: fmt(Math.abs(totalVariance)), color: totalVariance >= 0 ? '#4ADE80' : CORAL, icon: totalVariance >= 0 ? <TrendingUp size={18} /> : <TrendingDown size={18} /> },
          ].map(card => (
            <div key={card.label} style={{ background: '#0A0A12', borderRadius: '12px', border: '1px solid #1A1A2E', padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ color: card.color }}>{card.icon}</div>
              <div>
                <div style={{ color: card.color, fontWeight: 700, fontSize: '1.15rem' }}>{card.value}</div>
                <div style={{ color: '#8892B0', fontSize: '0.75rem' }}>{card.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8892B0' }}>
          <RefreshCw size={20} style={{ color: GOLD }} className="animate-spin" /> Loading budget...
        </div>
      ) : rows.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#0A0A12', borderRadius: '16px', border: '1px dashed #2A2A3E' }}>
          <DollarSign size={48} style={{ color: GOLD, margin: '0 auto 1rem' }} />
          <h3 style={{ color: SNOW, fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>No Budget Items</h3>
          <p style={{ color: '#8892B0', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Track your film's finances with detailed line items per department.</p>
          <button onClick={() => setShowForm(true)} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem 1.5rem', fontWeight: 700, cursor: 'pointer' }}>
            Add First Line Item
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {grouped.map(group => {
            const variance = group.estimated - group.actual;
            const varColor = group.actual === 0 ? '#8892B0' : variance >= 0 ? '#4ADE80' : CORAL;
            const isOpen = openDept[group.department] ?? true;
            return (
              <div key={group.department} style={{ background: '#0A0A12', borderRadius: '12px', border: '1px solid #1A1A2E', overflow: 'hidden' }}>
                <div onClick={() => setOpenDept(p => ({ ...p, [group.department]: !isOpen }))}
                  style={{ padding: '0.85rem 1.25rem', display: 'flex', alignItems: 'center', cursor: 'pointer', gap: '0.75rem', userSelect: 'none' }}>
                  <span style={{ color: GOLD, fontWeight: 600, fontSize: '0.9rem', flex: 1 }}>{group.department}</span>
                  <span style={{ color: '#8892B0', fontSize: '0.78rem' }}>Est: {fmt(group.estimated)}</span>
                  <span style={{ color: CYAN, fontSize: '0.78rem' }}>Act: {fmt(group.actual)}</span>
                  <span style={{ color: varColor, fontSize: '0.78rem', fontWeight: 600, minWidth: '80px', textAlign: 'right' }}>
                    {variance >= 0 ? '+' : ''}{fmt(variance)}
                  </span>
                  <span style={{ color: '#8892B0', fontSize: '0.75rem' }}>{isOpen ? 'v' : '>'}</span>
                </div>
                {isOpen && (
                  <div style={{ borderTop: '1px solid #1A1A2E' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead>
                        <tr style={{ background: '#0D0D14' }}>
                          {['Line Item', 'Category', 'Estimated', 'Actual', 'Variance', ''].map(h => (
                            <th key={h} style={{ padding: '0.55rem 0.85rem', textAlign: 'left', fontSize: '0.68rem', color: '#8892B0', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500 }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {group.items.map((item, i) => {
                          const v = Number(item.estimated_amount) - Number(item.actual_amount);
                          const vc = item.actual_amount === 0 ? '#8892B0' : v >= 0 ? '#4ADE80' : CORAL;
                          return (
                            <tr key={item.id} style={{ borderTop: '1px solid #1A1A2E', background: i % 2 === 0 ? 'transparent' : '#0D0D14' }}>
                              <td style={{ padding: '0.6rem 0.85rem', color: SNOW, fontSize: '0.82rem' }}>{item.line_item}</td>
                              <td style={{ padding: '0.6rem 0.85rem', color: '#8892B0', fontSize: '0.78rem' }}>{CATEGORY_LABELS[item.category] ?? item.category}</td>
                              <td style={{ padding: '0.6rem 0.85rem', color: GOLD, fontSize: '0.8rem', fontWeight: 500 }}>{fmt(Number(item.estimated_amount), item.currency)}</td>
                              <td style={{ padding: '0.6rem 0.85rem', color: CYAN, fontSize: '0.8rem' }}>{item.actual_amount > 0 ? fmt(Number(item.actual_amount), item.currency) : '-'}</td>
                              <td style={{ padding: '0.6rem 0.85rem', color: vc, fontSize: '0.8rem', fontWeight: 500 }}>
                                {item.actual_amount > 0 ? `${v >= 0 ? '+' : ''}${fmt(v, item.currency)}` : '-'}
                              </td>
                              <td style={{ padding: '0.6rem 0.85rem' }}>
                                <button onClick={() => handleDelete(item.id)} title="Delete"
                                  style={{ background: 'rgba(255,100,72,0.1)', border: 'none', borderRadius: '4px', padding: '0.25rem', color: CORAL, cursor: 'pointer', display: 'inline-flex' }}>
                                  <Trash2 size={12} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
          <div style={{ background: '#0D0D18', borderRadius: '12px', border: `1px solid ${GOLD}44`, padding: '0.85rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ color: GOLD, fontWeight: 700, fontSize: '0.95rem', flex: 1 }}>GRAND TOTAL</span>
            <span style={{ color: GOLD, fontSize: '0.9rem', fontWeight: 700 }}>Est: {fmt(totalEstimated)}</span>
            <span style={{ color: CYAN, fontSize: '0.9rem', fontWeight: 700 }}>Act: {fmt(totalActual)}</span>
            <span style={{ color: totalVariance >= 0 ? '#4ADE80' : CORAL, fontSize: '0.9rem', fontWeight: 700, minWidth: '90px', textAlign: 'right' }}>
              {totalVariance >= 0 ? '+' : ''}{fmt(totalVariance)}
            </span>
          </div>
        </div>
      )}

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '500px', color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: GOLD }}>Add Line Item</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Line Item *</label>
                <input value={form.line_item} onChange={e => setForm(f => ({ ...f, line_item: e.target.value }))} placeholder="e.g. Camera rental - ARRI Alexa Mini" style={inputStyle} autoFocus />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={inputStyle}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Department</label>
                  <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} style={inputStyle}>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Estimated</label>
                  <input type='number' value={form.estimated_amount} onChange={e => setForm(f => ({ ...f, estimated_amount: e.target.value }))} placeholder="0" style={inputStyle} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Actual</label>
                  <input type='number' value={form.actual_amount} onChange={e => setForm(f => ({ ...f, actual_amount: e.target.value }))} placeholder="0" style={inputStyle} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Currency</label>
                  <select value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))} style={inputStyle}>
                    {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
              </div>
            </div>
            <button onClick={handleAdd} disabled={saving || !form.line_item.trim()}
              style={{ background: saving || !form.line_item.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem', fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: '1rem', fontSize: '0.9rem' }}>
              {saving ? 'Adding...' : 'Add Line Item'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
