import React from 'react';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, addMonths, subMonths, isSameMonth, isToday, parseISO } from 'date-fns';

export default function Calendar({ viewMonth, setViewMonth, selectedDate, setSelectedDate, entries, dayEntries, onNewEntry, onEditEntry, onDeleteEntry, matters }) {
  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days = [];
  let d = calStart;
  while (d <= calEnd) { days.push(d); d = addDays(d, 1); }

  // Group entries by date
  const entryMap = {};
  entries.forEach(e => {
    if (!entryMap[e.date]) entryMap[e.date] = { hours: 0, count: 0 };
    entryMap[e.date].hours += e.hours;
    entryMap[e.date].count++;
  });

  const totalDay = dayEntries.reduce((s, e) => s + e.hours, 0);

  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="calendar-layout">
      <div className="calendar-panel">
        <div className="calendar-nav">
          <button className="cal-nav-btn" onClick={() => setViewMonth(subMonths(viewMonth, 1))}>‹</button>
          <span className="cal-month-label">{format(viewMonth, 'MMMM yyyy')}</span>
          <button className="cal-nav-btn" onClick={() => setViewMonth(addMonths(viewMonth, 1))}>›</button>
          <button className="cal-nav-btn today-btn" onClick={() => { setViewMonth(new Date()); setSelectedDate(format(new Date(), 'yyyy-MM-dd')); }}>Today</button>
        </div>
        <div className="cal-grid">
          <div className="cal-weekdays">
            {weekdays.map(w => <div key={w} className="cal-weekday">{w}</div>)}
          </div>
          <div className="cal-days">
            {days.map(day => {
              const key = format(day, 'yyyy-MM-dd');
              const data = entryMap[key];
              const isSelected = key === selectedDate;
              const isOther = !isSameMonth(day, viewMonth);
              const isWknd = [0, 6].includes(day.getDay());
              return (
                <div key={key} className={`cal-day ${isOther ? 'other-month' : ''} ${isToday(day) ? 'today' : ''} ${isSelected ? 'selected' : ''} ${isWknd ? 'weekend' : ''}`}
                  onClick={() => setSelectedDate(key)}>
                  <span className="day-num">{format(day, 'd')}</span>
                  {data && <span className="day-hours">{data.hours.toFixed(2)}h</span>}
                  {data && <div className="day-dots">{Array.from({ length: Math.min(data.count, 6) }).map((_, i) => <div key={i} className="day-dot" />)}</div>}
                  <button className="day-add" onClick={e => { e.stopPropagation(); setSelectedDate(key); onNewEntry(key); }} title="Add entry">+</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="day-panel">
        <div className="day-panel-header">
          <div className="day-panel-date">{format(parseISO(selectedDate), 'EEEE, d MMMM')}</div>
          {totalDay > 0 && <div className="day-panel-total">{totalDay.toFixed(2)} hours recorded</div>}
        </div>
        <div className="day-entries">
          {dayEntries.length === 0 && <div className="day-empty"><p>No entries for this day.</p><p style={{marginTop:6,fontSize:12}}>Click + to add one.</p></div>}
          {dayEntries.map(entry => (
            <div key={entry.id} className="entry-card fade-in">
              <div className="entry-card-top">
                <span className="entry-matter">{entry.matter_number}</span>
                <div style={{display:'flex',alignItems:'center',gap:8}}>
                  <span className="entry-hours">{entry.hours.toFixed(2)}h</span>
                  <div className="entry-actions">
                    <button className="btn-icon" title="Edit" onClick={() => onEditEntry(entry)}>✎</button>
                    <button className="btn-icon" title="Delete" style={{color:'var(--red)'}} onClick={() => { if(window.confirm('Delete this entry?')) onDeleteEntry(entry.id); }}>✕</button>
                  </div>
                </div>
              </div>
              {entry.matter_name && <div style={{fontSize:11,color:'var(--ink-muted)',marginBottom:4}}>{entry.matter_name}</div>}
              <div className="entry-desc">{entry.description}</div>
              <div className="entry-billable"><span className={`badge ${entry.billable ? 'badge-green' : 'badge-gray'}`}>{entry.billable ? 'Billable' : 'Non-billable'}</span></div>
            </div>
          ))}
        </div>
        <div className="day-new-btn">
          <button className="btn btn-gold" style={{width:'100%'}} onClick={() => onNewEntry(selectedDate)}>+ Add Entry for {format(parseISO(selectedDate), 'MMM d')}</button>
        </div>
      </div>
    </div>
  );
}
