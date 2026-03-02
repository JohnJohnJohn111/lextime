import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';

const API = process.env.REACT_APP_API_URL || '';

export default function EntryModal({ mode, entry, date, prefill, matters, api, onSave, onClose }) {
  const [form, setForm] = useState({
    date: date || format(new Date(), 'yyyy-MM-dd'),
    matter_number: '',
    matter_name: '',
    description: '',
    hours: 0.25,
    billable: true,
    rate: 0,
  });
  const [improving, setImproving] = useState(false);
  const [improved, setImproved] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (mode === 'edit' && entry) {
      setForm({ date: entry.date, matter_number: entry.matter_number, matter_name: entry.matter_name || '', description: entry.description, hours: entry.hours, billable: !!entry.billable, rate: entry.rate || 0 });
    } else if (prefill) {
      setForm(f => ({ ...f, matter_number: prefill.matter_number || '', matter_name: prefill.matter_name || '', hours: prefill.hours || 0.25, description: prefill.description || '', date: date || f.date }));
    }
  }, [mode, entry, prefill, date]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const adjustHours = (delta) => {
    const next = Math.max(0.25, Math.round((form.hours + delta) * 4) / 4);
    set('hours', next);
  };

  const handleMatterSelect = (num) => {
    const m = matters.find(x => x.matter_number === num);
    set('matter_number', num);
    if (m) { set('matter_name', m.matter_name); set('rate', m.rate || 0); }
  };

  const improveWithAI = async () => {
    if (!form.description.trim()) { setAiError('Please write a description first.'); return; }
    setImproving(true); setAiError(''); setImproved(false);
    try {
      const r = await fetch(`${API}/api/improve`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: form.description, matter_number: form.matter_number, matter_name: form.matter_name })
      });
      const d = await r.json();
      if (d.error) { setAiError(d.error); return; }
      set('description', d.improved);
      setImproved(true);
    } catch(e) { setAiError('AI service unavailable. Check server configuration.'); }
    finally { setImproving(false); }
  };

  const getSuggestions = async () => {
    setLoadingSuggestions(true); setAiError('');
    try {
      const recent = []; // could fetch recent entries
      const r = await fetch(`${API}/api/suggest`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matter_number: form.matter_number, matter_name: form.matter_name, recent_entries: recent })
      });
      const d = await r.json();
      if (d.error) { setAiError(d.error); return; }
      setSuggestions(d.suggestions || []);
    } catch(e) { setAiError('AI service unavailable.'); }
    finally { setLoadingSuggestions(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.matter_number.trim()) { setAiError('Matter number is required.'); return; }
    if (!form.description.trim()) { setAiError('Description is required.'); return; }
    setSaving(true);
    await onSave(form);
    setSaving(false);
  };

  return (
    <div className="modal-overlay" onClick={e => { if(e.target === e.currentTarget) onClose(); }}>
      <div className="modal">
        <div className="modal-header">
          <h2>{mode === 'edit' ? 'Edit Entry' : 'New Time Entry'}</h2>
          <button className="btn-icon" onClick={onClose} style={{fontSize:18}}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div className="form-group">
                <label>Date</label>
                <input type="date" value={form.date} onChange={e => set('date', e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Hours</label>
                <div className="hours-control">
                  <button type="button" onClick={() => adjustHours(-0.25)}>−</button>
                  <input type="number" value={form.hours} min="0.25" max="24" step="0.25"
                    onChange={e => set('hours', parseFloat(e.target.value) || 0.25)} />
                  <button type="button" onClick={() => adjustHours(0.25)}>+</button>
                </div>
              </div>
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div className="form-group">
                <label>Matter Number *</label>
                <input
                  list="modal-matters-list"
                  value={form.matter_number}
                  onChange={e => handleMatterSelect(e.target.value)}
                  placeholder="e.g. Test 001"
                  required
                />
                <datalist id="modal-matters-list">
                  {matters.map(m => <option key={m.id} value={m.matter_number}>{m.matter_name}</option>)}
                </datalist>
              </div>
              <div className="form-group">
                <label>Matter Name</label>
                <input value={form.matter_name} onChange={e => set('matter_name', e.target.value)} placeholder="Optional" />
              </div>
            </div>

            <div className="form-group">
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:5}}>
                <label style={{marginBottom:0}}>Description *</label>
                <div style={{display:'flex',gap:6}}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={getSuggestions} disabled={loadingSuggestions || !form.matter_number}>
                    {loadingSuggestions ? <><span className="spinner" />Loading…</> : '✦ Suggest'}
                  </button>
                  <button type="button" className="btn btn-gold btn-sm" onClick={improveWithAI} disabled={improving}>
                    {improving ? <><span className="spinner" style={{borderColor:'rgba(255,255,255,0.4)',borderTopColor:'transparent'}} />Improving…</> : '✨ Improve with AI'}
                  </button>
                </div>
              </div>
              {improved && <div className="ai-improved-banner">✓ Description improved by AI — feel free to edit further</div>}
              <textarea
                value={form.description}
                onChange={e => { set('description', e.target.value); setImproved(false); setSuggestions([]); }}
                placeholder="Describe the legal work performed…"
                rows={4}
                required
              />
              {suggestions.length > 0 && (
                <div>
                  <div style={{fontSize:11,color:'var(--ink-muted)',margin:'6px 0 4px',textTransform:'uppercase',letterSpacing:'0.06em',fontWeight:600}}>AI Suggestions — click to use</div>
                  <div className="ai-suggestions">
                    {suggestions.map((s, i) => (
                      <button key={i} type="button" className="ai-suggestion-chip" onClick={() => { set('description', s); setSuggestions([]); }}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <div className="form-group">
                <label>Rate ($/hr)</label>
                <input type="number" value={form.rate} min={0} step={25}
                  onChange={e => set('rate', parseFloat(e.target.value) || 0)} />
              </div>
              <div className="form-group" style={{display:'flex',flexDirection:'column',justifyContent:'flex-end'}}>
                <label style={{marginBottom:0}}>
                  <input type="checkbox" checked={form.billable} onChange={e => set('billable', e.target.checked)} style={{width:'auto',marginRight:8}} />
                  Billable
                </label>
                {form.billable && form.rate > 0 && (
                  <div style={{fontSize:13,color:'var(--gold)',marginTop:6,fontFamily:'var(--font-mono)'}}>
                    = ${(form.hours * form.rate).toFixed(2)}
                  </div>
                )}
              </div>
            </div>

            {aiError && <div style={{color:'var(--red)',fontSize:13,background:'#fcecea',padding:'8px 12px',borderRadius:'var(--radius)',border:'1px solid #f5c2c7'}}>{aiError}</div>}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <><span className="spinner" />Saving…</> : mode === 'edit' ? 'Update Entry' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
