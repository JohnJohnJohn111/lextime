import React, { useState } from 'react';

export default function MattersPanel({ matters, api, onRefresh, toast }) {
  const [form, setForm] = useState({ matter_number: '', matter_name: '', client: '', rate: '' });
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/matters', { ...form, rate: parseFloat(form.rate) || 0 });
      toast('Matter added');
      setForm({ matter_number: '', matter_name: '', client: '', rate: '' });
      setAdding(false);
      onRefresh();
    } catch(err) { toast(err.message, 'error'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Archive this matter?')) return;
    await api.del(`/matters/${id}`);
    toast('Matter archived');
    onRefresh();
  };

  return (
    <div className="matters-page fade-in">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24}}>
        <div className="matters-title">📁 Matters</div>
        <button className="btn btn-gold" onClick={() => setAdding(!adding)}>{adding ? '✕ Cancel' : '+ New Matter'}</button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="card fade-in" style={{padding:'20px 24px',marginBottom:24}}>
          <h3 style={{fontFamily:'var(--font-serif)',fontSize:20,marginBottom:16}}>New Matter</h3>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <div className="form-group">
              <label>Matter Number *</label>
              <input value={form.matter_number} onChange={e => setForm(f=>({...f,matter_number:e.target.value}))} placeholder="e.g. Test 001" required />
            </div>
            <div className="form-group">
              <label>Matter Name *</label>
              <input value={form.matter_name} onChange={e => setForm(f=>({...f,matter_name:e.target.value}))} placeholder="e.g. Smith Estate Planning" required />
            </div>
            <div className="form-group">
              <label>Client</label>
              <input value={form.client} onChange={e => setForm(f=>({...f,client:e.target.value}))} placeholder="Client name" />
            </div>
            <div className="form-group">
              <label>Default Rate ($/hr)</label>
              <input type="number" value={form.rate} onChange={e => setForm(f=>({...f,rate:e.target.value}))} placeholder="350" min={0} step={25} />
            </div>
          </div>
          <div style={{display:'flex',gap:10,marginTop:4}}>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Create Matter'}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="card">
        <table className="matters-table">
          <thead>
            <tr>
              <th>Matter No.</th>
              <th>Name</th>
              <th>Client</th>
              <th>Rate</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {matters.length === 0 && (
              <tr><td colSpan={5} style={{textAlign:'center',color:'var(--ink-muted)',padding:'32px'}}>No matters yet. Create one to get started.</td></tr>
            )}
            {matters.map(m => (
              <tr key={m.id}>
                <td><span style={{fontFamily:'var(--font-mono)',fontSize:12,background:'var(--gold-pale)',color:'var(--gold)',padding:'2px 7px',borderRadius:2}}>{m.matter_number}</span></td>
                <td style={{fontWeight:500}}>{m.matter_name}</td>
                <td style={{color:'var(--ink-muted)'}}>{m.client || '—'}</td>
                <td style={{fontFamily:'var(--font-mono)'}}>{m.rate > 0 ? `$${m.rate}/hr` : '—'}</td>
                <td style={{textAlign:'right'}}>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDelete(m.id)}>Archive</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
