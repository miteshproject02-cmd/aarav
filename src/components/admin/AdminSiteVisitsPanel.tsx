import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, CheckCircle2, Download, List, Send, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getFreshIdToken } from '../../lib/firebase';
import { SiteVisit, SiteVisitStatus } from '../../types';

export const AdminSiteVisitsPanel: React.FC<{
  onExportCsv: (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | undefined>>
  ) => void;
}> = ({ onExportCsv }) => {
  const { allSiteVisits, agents, updateSiteVisitDetails, showToast } = useApp();

  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [statusFilter, setStatusFilter] = useState<'All' | SiteVisitStatus>('All');
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string>(new Date().toISOString().slice(0, 10));
  const [editingVisitId, setEditingVisitId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editSlot, setEditSlot] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editFeedback, setEditFeedback] = useState('');
  const [sendingId, setSendingId] = useState<string | null>(null);

  const filteredVisits = useMemo(() => {
    return allSiteVisits.filter((v) =>
      statusFilter === 'All' ? true : v.status === statusFilter
    );
  }, [allSiteVisits, statusFilter]);

  const calendarDays = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push({ iso: null, dayNum: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ iso: `${year}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  }, [monthCursor]);

  const visitsByDay = useMemo(() => {
    const map = new Map<string, SiteVisit[]>();
    for (const v of filteredVisits) {
      const key = (v.visitDate || '').slice(0, 10);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(v);
      map.set(key, list);
    }
    return map;
  }, [filteredVisits]);

  const startEditing = (v: SiteVisit) => {
    setEditingVisitId(v.id);
    setEditDate(v.visitDate);
    setEditSlot(v.visitTimeSlot);
    setEditLocation(v.meetingLocation || '');
    setEditFeedback(v.customerFeedback || '');
  };

  const handleSaveDetails = async (v: SiteVisit) => {
    await updateSiteVisitDetails(v.id, {
      visitDate: editDate,
      visitTimeSlot: editSlot,
      meetingLocation: editLocation,
      customerFeedback: editFeedback,
    });
    setEditingVisitId(null);
  };

  const handleSendConfirmation = async (v: SiteVisit) => {
    setSendingId(v.id);
    try {
      const token = await getFreshIdToken();
      if (!token) {
        showToast('Sign in with a verified staff session to send visit confirmations.');
        return;
      }
      const res = await fetch('/api/notifications/site-visit-confirmation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          visitId: v.id,
          visitorName: v.visitorName,
          visitorPhone: v.visitorPhone,
          propertyTitle: v.propertyTitle,
          city: v.city,
          visitDate: v.visitDate,
          visitTimeSlot: v.visitTimeSlot,
          meetingLocation: v.meetingLocation || '',
          channel: 'WhatsApp',
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        sentAt?: string;
        whatsappUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Could not generate confirmation.');
        return;
      }
      await updateSiteVisitDetails(v.id, {
        status: v.status === 'Requested' ? 'Confirmed' : v.status,
        confirmationSentAt: data.sentAt || new Date().toISOString(),
        confirmationChannel: 'WhatsApp',
      });
      if (data.whatsappUrl) {
        const a = document.createElement('a');
        a.href = data.whatsappUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
      }
    } finally {
      setSendingId(null);
    }
  };

  const renderVisitCard = (v: SiteVisit) => (
    <div key={v.id} className="p-5 space-y-3 border-b border-[#E9E7E2] last:border-b-0">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="text-[#A6864C] font-semibold">
              {v.visitDate} · {v.visitTimeSlot} · {v.city}
            </span>
            <span
              className={`px-2 py-0.5 border text-[11px] ${
                v.status === 'Confirmed'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : v.status === 'Completed'
                    ? 'bg-[#F8F6F1] text-[#171717] border-[#E9E7E2]'
                    : v.status === 'Cancelled'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {v.status}
            </span>
            {v.confirmationSentAt && (
              <span className="text-[11px] text-emerald-700">
                Confirmed via {v.confirmationChannel || 'WhatsApp'}
              </span>
            )}
          </div>
          <p className="font-serif text-xl text-[#171717]">{v.propertyTitle}</p>
          <p className="text-xs text-[#5C5C5C]">
            Client: {v.visitorName} ({v.visitorPhone} · {v.visitorEmail}) · Advisor: {v.agentName}
          </p>
          {v.meetingLocation && (
            <p className="text-xs text-[#525252]">Meeting Point: {v.meetingLocation}</p>
          )}
          {v.notes && <p className="text-xs text-[#666666]">Client Notes: {v.notes}</p>}
          {v.customerFeedback && (
            <p className="text-xs text-[#171717] bg-[#F8F6F1] px-3 py-1.5 border border-[#E9E7E2]">
              Post-Visit Feedback: {v.customerFeedback}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {v.status === 'Requested' && (
            <>
              <button
                type="button"
                onClick={() => void updateSiteVisitDetails(v.id, { status: 'Confirmed' })}
                className="px-3 py-1.5 bg-emerald-900 text-white text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                type="button"
                onClick={() => void updateSiteVisitDetails(v.id, { status: 'Cancelled' })}
                className="px-3 py-1.5 border border-red-300 text-red-700 text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
            </>
          )}

          <select
            aria-label={`Assign consultant for ${v.visitorName}`}
            value={v.agentUid || ''}
            onChange={(e) => {
              const ag = agents.find((a) => a.uid === e.target.value || a.id === e.target.value);
              void updateSiteVisitDetails(v.id, {
                agentUid: ag?.uid || e.target.value,
                agentName: ag?.name || 'AURELIA Advisory',
              });
            }}
            className="px-2.5 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
          >
            <option value="">Assign Consultant...</option>
            {agents.map((ag) => (
              <option key={ag.id} value={ag.uid}>
                {ag.name} ({ag.city})
              </option>
            ))}
          </select>

          <select
            aria-label={`Status for ${v.visitorName}`}
            value={v.status}
            onChange={(e) =>
              void updateSiteVisitDetails(v.id, { status: e.target.value as SiteVisitStatus })
            }
            className="px-2.5 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
          >
            <option value="Requested">Requested</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            onClick={() => (editingVisitId === v.id ? setEditingVisitId(null) : startEditing(v))}
            className="px-3 py-1.5 border border-[#E9E7E2] text-xs hover:border-[#171717] whitespace-nowrap"
          >
            Reschedule / Feedback
          </button>

          <button
            type="button"
            disabled={sendingId === v.id}
            onClick={() => void handleSendConfirmation(v)}
            className="px-3 py-1.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap disabled:opacity-50"
          >
            <Send className="w-3 h-3 text-[#C6A66B]" />
            {sendingId === v.id ? 'Sending...' : 'Send Confirmation'}
          </button>
        </div>
      </div>

      {editingVisitId === v.id && (
        <div className="p-4 bg-[#F8F6F1] border border-[#C6A66B]/40 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] text-[#525252] mb-1">Reschedule Date</label>
            <input type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-[#E9E7E2] font-mono" />
          </div>
          <div>
            <label className="block text-[11px] text-[#525252] mb-1">Time Slot</label>
            <input type="text" value={editSlot} onChange={(e) => setEditSlot(e.target.value)} className="w-full px-2.5 py-1.5 bg-white border border-[#E9E7E2]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#525252] mb-1">Meeting Location</label>
            <input type="text" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} placeholder="Main Gate / Sales Lounge" className="w-full px-2.5 py-1.5 bg-white border border-[#E9E7E2]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#525252] mb-1">Customer Feedback</label>
            <input type="text" value={editFeedback} onChange={(e) => setEditFeedback(e.target.value)} placeholder="Client liked floor plate..." className="w-full px-2.5 py-1.5 bg-white border border-[#E9E7E2]" />
          </div>
          <div className="sm:col-span-4 flex justify-end gap-2">
            <button type="button" onClick={() => setEditingVisitId(null)} className="px-3 py-1.5 border border-[#E9E7E2] bg-white">
              Cancel
            </button>
            <button type="button" onClick={() => void handleSaveDetails(v)} className="px-4 py-1.5 bg-[#171717] text-white font-medium">
              Save Visit Details
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const selectedDayVisits = visitsByDay.get(selectedDay) || [];
  const monthLabel = monthCursor.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E9E7E2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Site Visit Calendar &amp; Scheduler ({allSiteVisits.length})</h2>
          <p className="text-xs text-[#5C5C5C] mt-1">
            Approve, reject, reschedule, assign consultants, log feedback, and dispatch confirmations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#E9E7E2]">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 ${
                viewMode === 'calendar' ? 'bg-[#171717] text-white' : 'bg-white text-[#525252]'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" /> Calendar
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 ${
                viewMode === 'list' ? 'bg-[#171717] text-white' : 'bg-white text-[#525252]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Full List
            </button>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | SiteVisitStatus)}
            className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
          >
            <option value="All">All Statuses</option>
            <option value="Requested">Requested</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          {allSiteVisits.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onExportCsv(
                  `aurelia_site_visits_${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Date', 'Slot', 'City', 'Property', 'Visitor', 'Phone', 'Email', 'Advisor', 'Meeting Point', 'Status', 'Feedback'],
                  allSiteVisits.map((v) => [
                    v.visitDate,
                    v.visitTimeSlot,
                    v.city,
                    v.propertyTitle,
                    v.visitorName,
                    v.visitorPhone,
                    v.visitorEmail,
                    v.agentName,
                    v.meetingLocation || '',
                    v.status,
                    v.customerFeedback || '',
                  ])
                )
              }
              className="px-3.5 py-2 border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717]"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          )}
        </div>
      </div>

      {viewMode === 'calendar' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#E9E7E2] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                className="px-3 py-1.5 border border-[#E9E7E2] text-xs hover:border-[#171717]"
              >
                ← Prev
              </button>
              <h3 className="font-serif text-xl">{monthLabel}</h3>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                className="px-3 py-1.5 border border-[#E9E7E2] text-xs hover:border-[#171717]"
              >
                Next →
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-mono uppercase tracking-[0.14em] text-[#737373]">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1.5">
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((cell, idx) => {
                if (!cell.iso) {
                  return <div key={idx} className="h-16 bg-[#F8F6F1]/50" />;
                }
                const dayVisits = visitsByDay.get(cell.iso) || [];
                const isSelected = cell.iso === selectedDay;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedDay(cell.iso!)}
                    className={`h-16 p-1.5 border text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#171717] bg-[#171717] text-[#F8F6F1]'
                        : 'border-[#E9E7E2] bg-white hover:border-[#C6A66B]'
                    }`}
                  >
                    <span className="text-xs font-mono">{cell.dayNum}</span>
                    {dayVisits.length > 0 && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.5 self-start ${
                          isSelected
                            ? 'bg-[#C6A66B] text-[#171717] font-semibold'
                            : 'bg-[#F8F6F1] text-[#A6864C] font-semibold'
                        }`}
                      >
                        {dayVisits.length} visit{dayVisits.length === 1 ? '' : 's'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#E9E7E2]">
            <div className="p-4 border-b border-[#E9E7E2] flex items-center justify-between">
              <h3 className="font-serif text-xl">Visits on {selectedDay}</h3>
              <span className="text-xs font-mono text-[#737373]">
                {selectedDayVisits.length} scheduled
              </span>
            </div>
            {selectedDayVisits.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5C5C5C]">
                No site visits scheduled on {selectedDay}. Select another highlighted date or switch to Full List.
              </div>
            ) : (
              <div>{selectedDayVisits.map(renderVisitCard)}</div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E9E7E2]">
          {filteredVisits.length === 0 ? (
            <div className="p-12 text-center text-sm text-[#5C5C5C]">No scheduled site visits match your filter.</div>
          ) : (
            filteredVisits.map(renderVisitCard)
          )}
        </div>
      )}
    </div>
  );
};
