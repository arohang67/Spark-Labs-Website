import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useSpark } from '../context/SparkContext';
import type { CalendarEvent } from '../types/spark';
import { formatMonthDayNoYear } from '../lib/rules';
import { LegoBrickDecor } from './PlayfulOrnaments';

const CATEGORY_COLORS: Record<CalendarEvent['category'], string> = {
  Mentoring: '#db2777',
  'PTSA Drive': '#f26419',
  Workshop: '#2563eb',
  'Club Event': '#7c3aed',
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

export function EventCalendarPage() {
  const { auth } = useSpark();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | CalendarEvent['category']>('All');
  const [banner, setBanner] = useState<string | null>(null);

  // Real Monthly Calendar navigation state (starts on January 2027 Cohort 1 launch month)
  const [viewYear, setViewYear] = useState(2027);
  const [viewMonth, setViewMonth] = useState(0); // 0 = Jan
  const [selectedIso, setSelectedIso] = useState<string>('2027-01-23');

  // Developer Add / Edit form
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2027-01-23');
  const [time, setTime] = useState('10:00 AM - 12:00 PM');
  const [location, setLocation] = useState('South Riding Library');
  const [category, setCategory] = useState<CalendarEvent['category']>('Mentoring');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/events');
      if (res.ok) {
        const data = await res.json();
        const list: CalendarEvent[] = data.events || [];
        setEvents(list);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
    if (filter === 'All') return sorted;
    return sorted.filter((ev) => ev.category === filter);
  }, [events, filter]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const ev of filteredEvents) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [filteredEvents]);

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: `${viewYear}-${pad2(viewMonth + 1)}-${pad2(d)}`,
        day: d,
      });
    }
    while (cells.length % 7 !== 0) cells.push({ iso: null, day: null });
    return cells;
  }, [viewYear, viewMonth]);

  const selectedDayEvents = eventsByDate[selectedIso] || [];

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setDate(selectedIso || '2027-01-23');
    setTime('10:00 AM - 12:00 PM');
    setLocation('South Riding Library');
    setCategory('Mentoring');
    setDescription('');
    setShowForm(false);
  };

  const startEdit = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDate(ev.date);
    setTime(ev.time);
    setLocation(ev.location);
    setCategory(ev.category);
    setDescription(ev.description);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.token || !auth.isDeveloper) return;
    setBusy(true);
    setBanner(null);
    try {
      const url = editingId ? `/api/events/${editingId}` : '/api/events';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({ title, date, time, location, category, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner(data.error || 'Could not save event.');
      } else {
        if (editingId) {
          setEvents((prev) => prev.map((ev) => (ev.id === editingId ? data : ev)));
          setBanner('Event updated!');
        } else {
          setEvents((prev) => [...prev, data]);
          setBanner('Event added to calendar!');
        }
        if (date) {
          setSelectedIso(date);
          const [y, m] = date.split('-').map(Number);
          if (y && m) {
            setViewYear(y);
            setViewMonth(m - 1);
          }
        }
        resetForm();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!auth.token || !auth.isDeveloper) return;
    const res = await fetch(`/api/events/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${auth.token}` },
    });
    if (res.ok) {
      setEvents((prev) => prev.filter((ev) => ev.id !== id));
      setBanner('Event deleted.');
    }
  };

  return (
    <div className="relative min-h-[78vh] bg-[#faf7f0] py-12 text-[#111524] transition-colors dark:bg-[#0d111c] dark:text-[#f3f5fc] sm:py-16">
      <LegoBrickDecor
        color="#169c4b"
        className="pointer-events-none hidden lg:block absolute top-14 right-8 h-10 w-16 rotate-6 opacity-85"
      />

      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="text-xs font-extrabold tracking-widest text-[#2563eb] uppercase dark:text-[#60a5fa]">
              Interactive Monthly Schedule
            </div>
            <h1 className="font-display mt-1 text-3xl font-extrabold sm:text-4xl">
              Event Calendar
            </h1>
            <p className="mt-2 text-sm text-[#3c4359] dark:text-[#c7cde0] sm:text-base">
              Browse the monthly calendar by category to inspect library mentoring dates, mentor auditions, PTSA fundraisers, and workshops.
            </p>
          </div>

          {auth.isDeveloper && (
            <button
              type="button"
              onClick={() => {
                if (showForm && !editingId) {
                  resetForm();
                } else {
                  setEditingId(null);
                  setDate(selectedIso || '2027-01-23');
                  setShowForm(true);
                }
              }}
              className="lego-btn lego-btn-blue px-4 py-2 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4" />
              <span>{showForm && !editingId ? 'Close Form' : 'Add Calendar Event'}</span>
            </button>
          )}
        </div>

        {/* Category Filters */}
        <div className="mt-6 flex flex-wrap gap-2">
          {(['All', 'Mentoring', 'PTSA Drive', 'Workshop', 'Club Event'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`rounded-lg border-2 border-[#111524] px-3.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer dark:border-[#3c4666] ${
                filter === cat
                  ? 'bg-[#111524] text-white dark:bg-[#db2777]'
                  : 'bg-white text-[#111524] hover:bg-[#fdf2f8] dark:bg-[#161c2d] dark:text-[#e2e8f0]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {banner && (
          <div
            role="status"
            className="mt-5 rounded-lg border-2 border-[#111524] bg-[#169c4b] px-4 py-2.5 text-xs font-extrabold text-white"
          >
            {banner}
          </div>
        )}

        {/* Developer Add/Edit Form */}
        {showForm && auth.isDeveloper && (
          <form onSubmit={handleSave} className="spark-card mt-6 bg-white p-6 dark:bg-[#161c2d]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold">
                {editingId ? 'Edit Calendar Event' : 'Add New Calendar Event'}
              </h2>
              <button
                type="button"
                onClick={resetForm}
                aria-label="Close event form"
                className="text-[#5d647a] hover:text-[#111524] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold">Event Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Cohort 1 Library Session"
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Date *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Time</label>
                <input
                  type="text"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  placeholder="10:00 AM - 12:00 PM"
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="South Riding Library"
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CalendarEvent['category'])}
                  className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
                >
                  <option value="Mentoring">Mentoring</option>
                  <option value="PTSA Drive">PTSA Drive</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Club Event">Club Event</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-bold">Event Details</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What should students, mentors, or families bring or expect?"
                className="w-full rounded border-2 border-[#111524] bg-[#faf7f0] px-3 py-2 text-sm dark:border-[#3c4666] dark:bg-[#0d111c]"
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={resetForm}
                className="lego-btn lego-btn-cream px-4 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="lego-btn lego-btn-green px-5 py-2 text-xs disabled:opacity-60"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{busy ? 'Saving...' : editingId ? 'Update Event' : 'Save Event'}</span>
              </button>
            </div>
          </form>
        )}

        {/* REAL MONTHLY CALENDAR + SELECTED DAY SPOTLIGHT */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="spark-card bg-white p-5 dark:bg-[#161c2d] lg:col-span-8">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#dcdde4] dark:border-[#2a3352]">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="Previous month"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#111524] bg-[#faf7f0] hover:bg-[#eef2ff] dark:border-[#3c4666] dark:bg-[#0d111c] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="text-center">
                <h2 className="font-display text-xl font-extrabold">
                  {MONTH_NAMES[viewMonth]} {viewYear}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="Next month"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 border-[#111524] bg-[#faf7f0] hover:bg-[#eef2ff] dark:border-[#3c4666] dark:bg-[#0d111c] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-extrabold uppercase text-[#5d647a] dark:text-[#9ca6c2]">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>

            <div className="mt-1 grid grid-cols-7 gap-1.5" role="grid" aria-label="Monthly calendar">
              {calendarCells.map((cell, idx) => {
                if (!cell.iso || cell.day === null) {
                  return <div key={`empty-${idx}`} className="h-20 rounded-lg bg-[#faf7f0]/40 dark:bg-[#0d111c]/30" />;
                }
                const dayEvents = eventsByDate[cell.iso] || [];
                const isSelected = selectedIso === cell.iso;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedIso(cell.iso!)}
                    aria-label={`${MONTH_NAMES[viewMonth]} ${cell.day}, ${dayEvents.length} events`}
                    className={`flex h-20 flex-col items-start justify-between rounded-lg border-2 p-1.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#db2777] bg-[#fdf2f8] shadow-[3px_3px_0px_#db2777] dark:bg-[#2a1527]'
                        : dayEvents.length > 0
                          ? 'border-[#111524] bg-[#faf7f0] hover:bg-[#eef2ff] dark:border-[#3c4666] dark:bg-[#0d111c]'
                          : 'border-[#e2e4ec] bg-white hover:border-[#94a3b8] dark:border-[#232c45] dark:bg-[#111728]'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs font-extrabold">{cell.day}</span>
                    <div className="flex w-full flex-col gap-0.5 overflow-hidden">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <span
                          key={ev.id}
                          className="block truncate rounded px-1 py-0.5 text-[9px] font-extrabold text-white"
                          style={{ backgroundColor: CATEGORY_COLORS[ev.category] || '#2563eb' }}
                        >
                          {ev.title}
                        </span>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[9px] font-extrabold text-[#5d647a] dark:text-[#9ca6c2]">
                          +{dayEvents.length - 2} more
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Details Panel */}
          <aside className="spark-card flex flex-col justify-between bg-white p-5 dark:bg-[#161c2d] lg:col-span-4">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#dcdde4] pb-3 dark:border-[#2a3352]">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2563eb] dark:text-[#60a5fa]">
                    Selected Date
                  </div>
                  <h3 className="font-display text-xl font-extrabold">
                    {formatMonthDayNoYear(selectedIso)}
                  </h3>
                </div>
                {auth.isDeveloper && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setDate(selectedIso);
                      setShowForm(true);
                    }}
                    className="rounded border-2 border-[#111524] bg-[#facc15] px-2.5 py-1 text-[11px] font-extrabold text-[#111524] cursor-pointer"
                  >
                    + Add on Day
                  </button>
                )}
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="mt-6 rounded-lg border border-dashed border-[#cbd5e1] p-5 text-center text-xs text-[#5d647a] dark:border-[#334155] dark:text-[#9ca6c2]">
                  No {filter === 'All' ? '' : `${filter} `}events scheduled on this day. Click any highlighted day on the calendar to inspect its details.
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {selectedDayEvents.map((ev) => {
                    const color = CATEGORY_COLORS[ev.category] || '#2563eb';
                    return (
                      <div
                        key={ev.id}
                        className="rounded-xl border-2 border-[#111524] bg-[#faf7f0] p-4 dark:border-[#3c4666] dark:bg-[#0d111c]"
                      >
                        <span
                          className="inline-block rounded px-2 py-0.5 text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: color }}
                        >
                          {ev.category}
                        </span>
                        <h4 className="font-display mt-2 text-base font-extrabold">{ev.title}</h4>
                        {ev.description && (
                          <p className="mt-1 text-xs leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                            {ev.description}
                          </p>
                        )}
                        <div className="mt-3 space-y-1 text-xs font-semibold text-[#5d647a] dark:text-[#9ca6c2]">
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-[#f26419]" />
                            <span>{ev.time}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[#2563eb]" />
                            <span>{ev.location}</span>
                          </div>
                        </div>
                        {auth.isDeveloper && (
                          <div className="mt-3 flex items-center gap-3 border-t border-[#dcdde4] pt-2 text-[11px] font-bold dark:border-[#2a3352]">
                            <button
                              type="button"
                              onClick={() => startEdit(ev)}
                              className="inline-flex items-center gap-1 text-[#2563eb] hover:underline cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDelete(ev.id)}
                              className="inline-flex items-center gap-1 text-[#db2777] hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Category Color Legend */}
            <div className="mt-6 border-t border-[#dcdde4] pt-4 dark:border-[#2a3352]">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#5d647a] dark:text-[#9ca6c2]">
                Category Legend
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(CATEGORY_COLORS).map(([label, hex]) => (
                  <span key={label} className="inline-flex items-center gap-1.5 text-[11px] font-bold">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: hex }} />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </aside>
        </div>

        {/* Full Filtered Event Schedule Below */}
        <div className="mt-10">
          <h2 className="font-display text-xl font-extrabold">
            All {filter === 'All' ? 'Upcoming' : filter} Events ({filteredEvents.length})
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {loading ? (
              <div className="col-span-full py-10 text-center text-sm font-bold text-[#5d647a]">
                Loading events...
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="spark-card col-span-full bg-white p-8 text-center text-sm text-[#5d647a] dark:bg-[#161c2d] dark:text-[#b7c0d9]">
                No events in this category yet.
              </div>
            ) : (
              filteredEvents.map((ev) => {
                const color = CATEGORY_COLORS[ev.category] || '#2563eb';
                return (
                  <article
                    key={ev.id}
                    className="spark-card-sm spark-card-hover flex flex-col justify-between overflow-hidden bg-white dark:bg-[#161c2d]"
                  >
                    <div>
                      <div className="h-1.5 w-full" style={{ backgroundColor: color }} />
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="rounded px-2 py-0.5 text-[10px] font-extrabold text-white"
                            style={{ backgroundColor: color }}
                          >
                            {ev.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedIso(ev.date);
                              const [y, m] = ev.date.split('-').map(Number);
                              if (y && m) {
                                setViewYear(y);
                                setViewMonth(m - 1);
                              }
                            }}
                            className="inline-flex items-center gap-1 font-mono-tabular text-xs font-extrabold text-[#111524] hover:text-[#2563eb] dark:text-[#f3f5fc] cursor-pointer"
                          >
                            <CalendarDays className="h-3.5 w-3.5" style={{ color }} />
                            {formatMonthDayNoYear(ev.date)}
                          </button>
                        </div>
                        <h3 className="font-display mt-2 text-lg font-extrabold">{ev.title}</h3>
                        {ev.description && (
                          <p className="mt-1 text-xs leading-relaxed text-[#3c4359] dark:text-[#c7cde0]">
                            {ev.description}
                          </p>
                        )}
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-[#5d647a] dark:text-[#9ca6c2]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#f26419]" />
                            {ev.time}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#2563eb]" />
                            {ev.location}
                          </span>
                        </div>
                      </div>
                    </div>

                    {auth.isDeveloper && (
                      <div className="flex items-center justify-end gap-3 border-t border-[#dcdde4] px-4 py-2.5 text-xs font-bold dark:border-[#2a3352]">
                        <button
                          type="button"
                          onClick={() => startEdit(ev)}
                          className="inline-flex items-center gap-1 text-[#2563eb] hover:underline dark:text-[#93c5fd] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(ev.id)}
                          className="inline-flex items-center gap-1 text-[#db2777] hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
