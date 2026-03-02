import React from 'react';
import { format, addMonths, subMonths } from 'date-fns';

export default function StatsPanel({ viewMonth, setViewMonth, monthStats, entries }) {
  const { total = 0, byMatter = [], daily = [] } = monthStats;
  const billable = entries.filter(e => e.billable).reduce((s, e) => s + e.hours, 0);
  const revenue = entries.filter(e => e.billable && e.rate > 0).reduce((s, e) => s + (e.hours * e.rate), 0);
  const maxHours = Math.max(...byMatter.map(m => m.hours), 1);
  const maxDaily = Math.max(...daily.map(d => d.hours), 1);

  return (
    <div className="stats-page fade-in">
      <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:28}}>
        <button className="cal-nav-btn" onClick={() => setViewMonth(subMonths(viewMonth,1))}>‹</button>
        <div className="stats-title">{format(viewMonth,'MMMM yyyy')}</div>
        <button className="cal-nav-btn" onClick={() => setViewMonth(addMonths(viewMonth,1))}>›</button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Hours</div>
          <div className="stat-value gold">{Number(total).toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Billable Hours</div>
          <div className="stat-value">{billable.toFixed(2)}</div>
          {total > 0 && <div style={{fontSize:12,color:'var(--ink-muted)',marginTop:4}}>{((billable/total)*100).toFixed(0)}% billable</div>}
        </div>
        <div className="stat-card">
          <div className="stat-label">Est. Revenue</div>
          <div className="stat-value" style={{fontSize:28}}>${revenue.toLocaleString('en-US',{minimumFractionDigits:0})}</div>
        </div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:20}}>
        <div className="card" style={{padding:'20px 24px'}}>
          <h3 style={{fontSize:13,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'var(--ink-muted)',marginBottom:16}}>Hours by Matter</h3>
          {byMatter.length === 0 && <p style={{color:'var(--ink-muted)',fontSize:13}}>No data this month.</p>}
          <div className="bar-chart">
            {byMatter.map(m => (
              <div key={m.matter_number} className="bar-row">
                <div className="bar-label" title={m.matter_number}>{m.matter_number}</div>
                <div className="bar-track">
                  <div className="bar-fill" style={{width:`${(m.hours/maxHours)*100}%`}} />
                </div>
                <div className="bar-val">{Number(m.hours).toFixed(1)}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{padding:'20px 24px'}}>
          <h3 style={{fontSize:13,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'var(--ink-muted)',marginBottom:16}}>Daily Hours</h3>
          {daily.length === 0 && <p style={{color:'var(--ink-muted)',fontSize:13}}>No data this month.</p>}
          <div className="bar-chart">
            {daily.map(d => (
              <div key={d.date} className="bar-row">
                <div className="bar-label">{format(new Date(d.date+'T12:00:00'),'EEE dd')}</div>
                <div className="bar-track">
                  <div className="bar-fill" style={{width:`${(d.hours/maxDaily)*100}%`,background:'var(--blue)'}} />
                </div>
                <div className="bar-val">{Number(d.hours).toFixed(1)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {byMatter.length > 0 && (
        <div className="card" style={{padding:'20px 24px',marginTop:20}}>
          <h3 style={{fontSize:13,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'var(--ink-muted)',marginBottom:16}}>Matter Detail</h3>
          <table className="matters-table">
            <thead><tr><th>Matter</th><th>Name</th><th>Hours</th><th>% of Total</th></tr></thead>
            <tbody>
              {byMatter.map(m => (
                <tr key={m.matter_number}>
                  <td><span style={{fontFamily:'var(--font-mono)',fontSize:12,background:'var(--gold-pale)',color:'var(--gold)',padding:'2px 7px',borderRadius:2}}>{m.matter_number}</span></td>
                  <td style={{color:'var(--ink-muted)'}}>{m.matter_name || '—'}</td>
                  <td style={{fontFamily:'var(--font-mono)',fontWeight:600}}>{Number(m.hours).toFixed(2)}</td>
                  <td>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <div style={{width:60,height:6,background:'var(--parchment-dark)',borderRadius:3,overflow:'hidden'}}>
                        <div style={{width:`${(m.hours/total)*100}%`,height:'100%',background:'var(--gold)',borderRadius:3}} />
                      </div>
                      <span style={{fontSize:12,color:'var(--ink-muted)'}}>{((m.hours/total)*100).toFixed(0)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
