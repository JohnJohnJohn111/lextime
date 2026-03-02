import React, { useState, useEffect, useCallback, useRef } from 'react';
import './index.css';
import './App.css';
import Calendar from './components/Calendar';
import TimerPanel from './components/TimerPanel';
import EntryModal from './components/EntryModal';
import MattersPanel from './components/MattersPanel';
import StatsPanel from './components/StatsPanel';
import { format } from 'date-fns';

const API = process.env.REACT_APP_API_URL || '';

export function useApi() {
  const get = useCallback(async (path) => {
    const r = await fetch(`${API}/api${path}`);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }, []);
  const post = useCallback(async (path, body) => {
    const r = await fetch(`${API}/api${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }, []);
  const put = useCallback(async (path, body) => {
    const r = await fetch(`${API}/api${path}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }, []);
  const del = useCallback(async (path) => {
    const r = await fetch(`${API}/api${path}`, { method: 'DELETE' });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }, []);
  return { get, post, put, del };
}

function Toast({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map(t => <div key={t.id} className={`toast ${t.type}`}>{t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : 'ℹ'} {t.msg}</div>)}
    </div>
  );
}

export default function App() {
  const api = useApi();
  const [tab, setTab] = useState('calendar');
  const [today] = useState(new Date());
  const [viewMonth, setViewMonth] = useState(today);
  const [selectedDate, setSelectedDate] = useState(format(today, 'yyyy-MM-dd'));
  const [entries, setEntries] = useState([]);
  const [dayEntries, setDayEntries] = useState([]);
  const [matters, setMatters] = useState([]);
  const [monthStats, setMonthStats] = useState({});
  const [modal, setModal] = useState(null); // { mode: 'create'|'edit', entry?, date?, prefill? }
  const [toasts, setToasts] = useState([]);
  const toastId = useRef(0);

  const toast = useCallback((msg, type = 'success') => {
    const id = ++toastId.current;
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3000);
  }, []);

  const loadMonth = useCallback(async () => {
    const y = format(viewMonth, 'yyyy');
    const m = format(viewMonth, 'M');
    const [ents, stats, mats] = await Promise.all([
      api.get(`/entries?year=${y}&month=${m}`),
      api.get(`/stats?year=${y}&month=${m}`),
      api.get('/matters'),
    ]);
    setEntries(ents);
    setMonthStats(stats);
    setMatters(mats);
  }, [api, viewMonth]);

  const loadDay = useCallback(async () => {
    const day = await api.get(`/entries/date/${selectedDate}`);
    setDayEntries(day);
  }, [api, selectedDate]);

  useEffect(() => { loadMonth(); }, [loadMonth]);
  useEffect(() => { loadDay(); }, [loadDay]);

  const handleSave = async (data) => {
    try {
      if (modal.mode === 'edit') {
        await api.put(`/entries/${modal.entry.id}`, data);
        toast('Entry updated');
      } else {
        await api.post('/entries', data);
        toast('Entry saved');
      }
      setModal(null);
      loadMonth();
      loadDay();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    await api.del(`/entries/${id}`);
    toast('Entry deleted');
    loadMonth();
    loadDay();
  };

  const openCreate = (date, prefill) => setModal({ mode: 'create', date: date || selectedDate, prefill });
  const openEdit = (entry) => setModal({ mode: 'edit', entry });

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-brand">
          <span className="brand-mark">⚖</span>
          <span className="brand-name">LexTime</span>
        </div>
        <nav className="header-nav">
          {['calendar', 'timer', 'matters', 'stats'].map(t => (
            <button key={t} className={`nav-btn ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
              {t === 'calendar' ? '📅 Calendar' : t === 'timer' ? '⏱ Timer' : t === 'matters' ? '📁 Matters' : '📊 Stats'}
            </button>
          ))}
        </nav>
        <button className="btn btn-gold btn-sm header-new-btn" onClick={() => openCreate()}>+ New Entry</button>
      </header>

      <main className="app-main">
        {tab === 'calendar' && (
          <Calendar
            viewMonth={viewMonth}
            setViewMonth={setViewMonth}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            entries={entries}
            dayEntries={dayEntries}
            onNewEntry={openCreate}
            onEditEntry={openEdit}
            onDeleteEntry={handleDelete}
            matters={matters}
          />
        )}
        {tab === 'timer' && (
          <TimerPanel
            matters={matters}
            onSave={(prefill) => { setTab('calendar'); openCreate(format(today, 'yyyy-MM-dd'), prefill); }}
            toast={toast}
          />
        )}
        {tab === 'matters' && (
          <MattersPanel matters={matters} api={api} onRefresh={loadMonth} toast={toast} />
        )}
        {tab === 'stats' && (
          <StatsPanel viewMonth={viewMonth} setViewMonth={setViewMonth} monthStats={monthStats} entries={entries} />
        )}
      </main>

      {modal && (
        <EntryModal
          mode={modal.mode}
          entry={modal.entry}
          date={modal.date}
          prefill={modal.prefill}
          matters={matters}
          api={api}
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
      <Toast toasts={toasts} />
    </div>
  );
}
