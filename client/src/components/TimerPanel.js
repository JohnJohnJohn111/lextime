import React, { useState, useEffect, useRef } from 'react';
import { format } from 'date-fns';

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function secondsToHours(s) {
  return Math.round((s / 3600) * 4) / 4;
}

export default function TimerPanel({ matters, onSave, toast }) {
  const [matterInput, setMatterInput] = useState('');
  const [matterName, setMatterName] = useState('');
  const [timers, setTimers] = useState([]); // { id, matter_number, matter_name, seconds, running, startedAt }
  const [activeId, setActiveId] = useState(null);
  const intervalRef = useRef(null);

  // Restore from sessionStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem('lextime_timers') || '[]');
      if (saved.length) { setTimers(saved); }
    } catch(_) {}
  }, []);

  useEffect(() => {
    sessionStorage.setItem('lextime_timers', JSON.stringify(timers));
  }, [timers]);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setTimers(prev => prev.map(t => t.running ? { ...t, seconds: t.seconds + 1 } : t));
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const startTimer = () => {
    if (!matterInput.trim()) { toast('Enter a matter number', 'error'); return; }
    const existing = timers.find(t => t.matter_number === matterInput.trim());
    if (existing) {
      // Resume it
      setTimers(prev => prev.map(t => t.id === existing.id ? { ...t, running: true } : { ...t, running: false }));
      setActiveId(existing.id);
      return;
    }
    const id = Date.now();
    const matched = matters.find(m => m.matter_number.toLowerCase() === matterInput.trim().toLowerCase());
    setTimers(prev => [
      ...prev.map(t => ({ ...t, running: false })),
      { id, matter_number: matterInput.trim(), matter_name: matched?.matter_name || matterName, seconds: 0, running: true }
    ]);
    setActiveId(id);
  };

  const pauseTimer = (id) => setTimers(prev => prev.map(t => t.id === id ? { ...t, running: false } : t));
  const resumeTimer = (id) => setTimers(prev => prev.map(t => t.id === id ? { ...t, running: true } : { ...t, running: false }));
  const stopTimer = (id) => {
    const t = timers.find(x => x.id === id);
    if (!t) return;
    const hours = secondsToHours(t.seconds);
    onSave({ matter_number: t.matter_number, matter_name: t.matter_name, hours, description: '' });
    setTimers(prev => prev.filter(x => x.id !== id));
  };
  const deleteTimer = (id) => { if(window.confirm('Discard this timer?')) setTimers(prev => prev.filter(x => x.id !== id)); };

  const handleMatterChange = (val) => {
    setMatterInput(val);
    const matched = matters.find(m => m.matter_number.toLowerCase() === val.toLowerCase());
    if (matched) setMatterName(matched.matter_name);
  };

  const currentTimer = timers.find(t => t.running) || timers[timers.length - 1];

  return (
    <div className="timer-page fade-in">
      <div className="timer-title">⏱ Timer</div>
      <p className="timer-subtitle">Track time against matters in real-time. Timers persist while you navigate.</p>

      <div className="timer-card">
        <div className="timer-card-body">
          <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:20}}>
            <div>
              <label>Matter Number *</label>
              <input
                list="matters-list"
                value={matterInput}
                onChange={e => handleMatterChange(e.target.value)}
                placeholder="e.g. Test 001"
              />
              <datalist id="matters-list">
                {matters.map(m => <option key={m.id} value={m.matter_number}>{m.matter_name}</option>)}
              </datalist>
            </div>
            <div>
              <label>Matter Name (optional)</label>
              <input
                value={matterName}
                onChange={e => setMatterName(e.target.value)}
                placeholder="Client / Project name"
              />
            </div>
          </div>

          {currentTimer ? (
            <>
              <div className={`timer-display ${currentTimer.running ? 'running' : 'paused'}`}>
                {formatTime(currentTimer.seconds)}
              </div>
              <div className="timer-elapsed">
                {secondsToHours(currentTimer.seconds).toFixed(2)} billable hours ({currentTimer.matter_number})
                {!currentTimer.running && <span style={{color:'var(--gold)',marginLeft:8}}>● Paused</span>}
                {currentTimer.running && <span style={{color:'var(--green)',marginLeft:8}}>● Running</span>}
              </div>
              <div className="timer-controls">
                {currentTimer.running
                  ? <button className="timer-btn-big timer-btn-pause" onClick={() => pauseTimer(currentTimer.id)}>⏸ Pause</button>
                  : <button className="timer-btn-big timer-btn-start" onClick={() => resumeTimer(currentTimer.id)}>▶ Resume</button>
                }
                <button className="timer-btn-big timer-btn-stop" onClick={() => stopTimer(currentTimer.id)}>⏹ Save Entry</button>
                <button className="btn btn-ghost" onClick={() => deleteTimer(currentTimer.id)}>Discard</button>
              </div>
            </>
          ) : (
            <>
              <div className="timer-display">00:00:00</div>
              <div className="timer-controls">
                <button className="timer-btn-big timer-btn-start" onClick={startTimer}>▶ Start Timer</button>
              </div>
            </>
          )}

          {!currentTimer && (
            <div style={{textAlign:'center',marginTop:12}}>
              <button className="btn btn-ghost btn-sm" onClick={startTimer}>Start new timer for "{matterInput || 'matter'}"</button>
            </div>
          )}
        </div>
      </div>

      {timers.length > 0 && (
        <div className="active-timers" style={{marginTop:24}}>
          <h3>Active Timers ({timers.length})</h3>
          <div style={{display:'flex',flexDirection:'column',gap:10}}>
            {timers.map(t => (
              <div key={t.id} className="timer-entry">
                <div className="timer-entry-info">
                  <div className="timer-entry-matter">{t.matter_number}</div>
                  {t.matter_name && <div className="timer-entry-name">{t.matter_name}</div>}
                </div>
                <div className={`timer-entry-time ${t.running ? 'running' : ''}`}>{formatTime(t.seconds)}</div>
                <div style={{display:'flex',gap:6}}>
                  {t.running
                    ? <button className="btn btn-ghost btn-sm" onClick={() => pauseTimer(t.id)}>⏸</button>
                    : <button className="btn btn-ghost btn-sm" onClick={() => resumeTimer(t.id)}>▶</button>
                  }
                  <button className="btn btn-gold btn-sm" onClick={() => stopTimer(t.id)}>Save</button>
                  <button className="btn-icon" style={{color:'var(--red)'}} onClick={() => deleteTimer(t.id)}>✕</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{marginTop:24,background:'var(--white)',border:'1px solid var(--parchment-darker)',borderRadius:'var(--radius-md)',padding:'16px 20px'}}>
        <h3 style={{fontSize:13,fontWeight:600,textTransform:'uppercase',letterSpacing:'0.06em',color:'var(--ink-muted)',marginBottom:10}}>💡 Tips</h3>
        <ul style={{fontSize:13,color:'var(--ink-light)',lineHeight:1.7,paddingLeft:16}}>
          <li>You can run multiple timers simultaneously for different matters</li>
          <li>Timers persist while you navigate between tabs</li>
          <li>"Save Entry" will carry your time to a new entry form with AI improvement</li>
          <li>Time is automatically rounded to the nearest 0.25h increment</li>
        </ul>
      </div>
    </div>
  );
}
