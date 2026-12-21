import React, { useMemo, useState } from 'react';
import { MessageSquare, Phone, Plus, Search, Trash2, Edit3 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../lib/format';
import { CrmLead, CrmStage, ListingType } from '../../types';

const CRM_STAGES: CrmStage[] = [
  'New Lead',
  'Contacted',
  'Interested',
  'Site Visit',
  'Negotiation',
  'Deal Closed',
];

const PAGE_SIZE = 10;

export const AdminCrmPanel: React.FC = () => {
  const {
    crmLeads,
    properties,
    cities,
    staffMembers,
    isSuperAdmin,
    saveCrmLead,
    updateCrmLeadStage,
    deleteCrmLead,
  } = useApp();

  const [stageFilter, setStageFilter] = useState<'All' | CrmStage>('All');
  const [followUpFilter, setFollowUpFilter] = useState<'all' | 'today' | 'overdue'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<CrmLead | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [preferredCity, setPreferredCity] = useState('Indore');
  const [interestedPropertyId, setInterestedPropertyId] = useState('');
  const [propertyCategory, setPropertyCategory] = useState('Corporate Offices');
  const [budgetInr, setBudgetInr] = useState('');
  const [requirementType, setRequirementType] = useState<ListingType>('buy');
  const [followUpDate, setFollowUpDate] = useState('');
  const [stage, setStage] = useState<CrmStage>('New Lead');
  const [notes, setNotes] = useState('');
  const [assignedStaffUid, setAssignedStaffUid] = useState('');
  const [saving, setSaving] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);

  const stageCounts = useMemo(
    () =>
      CRM_STAGES.map((st) => ({
        stage: st,
        count: crmLeads.filter((l) => l.stage === st).length,
      })),
    [crmLeads]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crmLeads.filter((lead) => {
      if (stageFilter !== 'All' && lead.stage !== stageFilter) return false;
      if (followUpFilter === 'today' && lead.followUpDate !== todayIso) return false;
      if (
        followUpFilter === 'overdue' &&
        (!lead.followUpDate || lead.followUpDate >= todayIso || lead.stage === 'Deal Closed')
      ) {
        return false;
      }
      if (q) {
        const hay = [
          lead.customerName,
          lead.phone,
          lead.email,
          lead.preferredCity,
          lead.interestedPropertyTitle,
          lead.assignedStaffName,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [crmLeads, stageFilter, followUpFilter, search, todayIso]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openNewForm = () => {
    setEditingLead(null);
    setCustomerName('');
    setPhone('');
    setEmail('');
    setPreferredCity('Indore');
    setInterestedPropertyId('');
    setPropertyCategory('Corporate Offices');
    setBudgetInr('');
    setRequirementType('buy');
    setFollowUpDate(todayIso);
    setStage('New Lead');
    setNotes('');
    setAssignedStaffUid('');
    setFormOpen(true);
  };

  const openEditForm = (lead: CrmLead) => {
    setEditingLead(lead);
    setCustomerName(lead.customerName);
    setPhone(lead.phone);
    setEmail(lead.email);
    setPreferredCity(lead.preferredCity || 'Indore');
    setInterestedPropertyId(lead.interestedPropertyId || '');
    setPropertyCategory(lead.propertyCategory || '');
    setBudgetInr(lead.budgetInr ? String(lead.budgetInr) : '');
    setRequirementType(lead.requirementType);
    setFollowUpDate(lead.followUpDate || '');
    setStage(lead.stage);
    setNotes(lead.notes || '');
    setAssignedStaffUid(lead.assignedStaffUid || '');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) return;
    setSaving(true);
    try {
      const matchedProp = properties.find((p) => p.id === interestedPropertyId);
      const matchedStaff = staffMembers.find((s) => s.uid === assignedStaffUid);

      await saveCrmLead(
        {
          customerName: customerName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          preferredCity,
          interestedPropertyId,
          interestedPropertyTitle:
            matchedProp?.title || editingLead?.interestedPropertyTitle || 'General Portfolio Advisory',
          propertyCategory: matchedProp?.category || propertyCategory,
          budgetInr: Number(budgetInr) || 0,
          requirementType,
          enquiryDate: editingLead?.enquiryDate || todayIso,
          followUpDate,
          stage,
          notes: notes.trim(),
          assignedStaffUid: matchedStaff?.uid || editingLead?.assignedStaffUid || '',
          assignedStaffName:
            matchedStaff?.name || editingLead?.assignedStaffName || 'Arun Khandelwal',
          sourceEnquiryId: editingLead?.sourceEnquiryId || '',
        },
        editingLead?.id
      );
      setFormOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Pipeline Summary */}
      <div className="bg-white border border-[#E9E7E2] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Customer &amp; Lead CRM ({crmLeads.length})</h2>
          <p className="text-xs text-[#5C5C5C] mt-1">
            Track buyer &amp; tenant journeys from New Lead through Site Visit, Negotiation, and Deal Closed.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 text-[#C6A66B]" />
          Add CRM Lead
        </button>
      </div>

      {/* Stage Pipeline Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stageCounts.map((item) => (
          <button
            key={item.stage}
            type="button"
            onClick={() => {
              setStageFilter(stageFilter === item.stage ? 'All' : item.stage);
              setPage(1);
            }}
            className={`p-4 border text-left transition-colors ${
              stageFilter === item.stage
                ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                : 'bg-white text-[#171717] border-[#E9E7E2] hover:border-[#171717]'
            }`}
          >
            <p className="text-[10px] font-mono uppercase tracking-[0.14em] opacity-75">
              {item.stage}
            </p>
            <p className="mt-1 font-serif text-2xl tabular-nums">{item.count}</p>
          </button>
        ))}
      </div>

      {/* Add / Edit Lead Form */}
      {formOpen && (
        <form onSubmit={handleSave} className="bg-white border border-[#C6A66B] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#E9E7E2] pb-3">
            <h3 className="font-serif text-xl">
              {editingLead ? `Edit Lead: ${editingLead.customerName}` : 'Add New CRM Lead'}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs text-[#666666] hover:text-[#171717]"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <label className="block text-xs text-[#525252] mb-1">Customer Name *</label>
              <input required type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Phone Number *</label>
              <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Preferred City</label>
              <select value={preferredCity} onChange={(e) => setPreferredCity(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                {cities.map((c) => (
                  <option key={c.slug} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Interested Property (Optional)</label>
              <select value={interestedPropertyId} onChange={(e) => setInterestedPropertyId(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                <option value="">General Advisory / Unlinked</option>
                {properties.slice(0, 80).map((p) => (
                  <option key={p.id} value={p.id}>{p.title} ({p.city})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Budget (INR ₹)</label>
              <input type="number" min={0} value={budgetInr} onChange={(e) => setBudgetInr(e.target.value)} placeholder="e.g. 25000000" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Requirement Type</label>
              <select value={requirementType} onChange={(e) => setRequirementType(e.target.value as ListingType)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                <option value="buy">Buy</option>
                <option value="rent">Rent / Lease</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Next Follow-Up Date</label>
              <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Pipeline Stage</label>
              <select value={stage} onChange={(e) => setStage(e.target.value as CrmStage)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                {CRM_STAGES.map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            </div>
            {staffMembers.length > 0 && (
              <div>
                <label className="block text-xs text-[#525252] mb-1">Assigned Staff Member</label>
                <select value={assignedStaffUid} onChange={(e) => setAssignedStaffUid(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]">
                  <option value="">Director / Self</option>
                  {staffMembers.filter((s) => s.active).map((s) => (
                    <option key={s.uid} value={s.uid}>{s.name} ({s.staffRole})</option>
                  ))}
                </select>
              </div>
            )}
            <div className="sm:col-span-3">
              <label className="block text-xs text-[#525252] mb-1">Notes &amp; Conversation Summary</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setFormOpen(false)} className="px-4 py-2 border border-[#E9E7E2] text-xs">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em]">
              {saving ? 'Saving...' : 'Save CRM Lead'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white border border-[#E9E7E2] p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#737373] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search client name, phone, city, property..."
            className="w-full pl-9 pr-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
          />
        </div>
        <select
          value={followUpFilter}
          onChange={(e) => {
            setFollowUpFilter(e.target.value as 'all' | 'today' | 'overdue');
            setPage(1);
          }}
          className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
        >
          <option value="all">All Follow-ups</option>
          <option value="today">Due Today</option>
          <option value="overdue">Overdue Follow-ups</option>
        </select>
        {stageFilter !== 'All' && (
          <button
            type="button"
            onClick={() => setStageFilter('All')}
            className="px-3 py-2 border border-[#E9E7E2] text-xs"
          >
            Clear Stage: {stageFilter}
          </button>
        )}
      </div>

      {/* Leads List */}
      <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
        {paged.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#5C5C5C]">
            No CRM leads match the current filters. Add a lead directly or promote any customer enquiry to track it here.
          </div>
        ) : (
          paged.map((lead) => {
            const cleanDigits = lead.phone.replace(/\D/g, '');
            const waDigits = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
            const isOverdue =
              lead.followUpDate &&
              lead.followUpDate < todayIso &&
              lead.stage !== 'Deal Closed';

            return (
              <div key={lead.id} className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="text-[#A6864C] font-semibold">
                      {lead.requirementType.toUpperCase()} · {lead.preferredCity}
                    </span>
                    <span className="text-[#5C5C5C]">
                      Budget: {lead.budgetInr > 0 ? formatINR(lead.budgetInr) : 'On Discussion'}
                    </span>
                    {lead.followUpDate && (
                      <span
                        className={`px-2 py-0.5 ${
                          isOverdue
                            ? 'bg-red-50 text-red-700 border border-red-200 font-semibold'
                            : 'bg-[#F8F6F1] text-[#525252] border border-[#E9E7E2]'
                        }`}
                      >
                        Follow-up: {lead.followUpDate}
                      </span>
                    )}
                    <span className="text-[#737373]">Owner: {lead.assignedStaffName}</span>
                  </div>
                  <p className="font-serif text-xl text-[#171717]">
                    {lead.customerName} · {lead.interestedPropertyTitle || lead.propertyCategory || 'General Mandate'}
                  </p>
                  <p className="text-xs text-[#5C5C5C]">
                    {lead.phone} {lead.email ? `· ${lead.email}` : ''} · Enquired: {lead.enquiryDate}
                  </p>
                  {lead.notes && <p className="text-xs text-[#525252] pt-0.5">{lead.notes}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {cleanDigits && (
                    <a
                      href={`tel:${lead.phone}`}
                      className="px-3 py-2 border border-[#E9E7E2] hover:border-[#171717] text-xs inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#A6864C]" /> Call
                    </a>
                  )}
                  {waDigits.length >= 10 && (
                    <a
                      href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                        `Hello ${lead.customerName}, following up from AURELIA ESTATES regarding ${lead.interestedPropertyTitle || lead.preferredCity}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 border border-[#E9E7E2] hover:border-[#171717] text-xs inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-700" /> WhatsApp
                    </a>
                  )}
                  <select
                    aria-label={`Stage for ${lead.customerName}`}
                    value={lead.stage}
                    onChange={(e) =>
                      void updateCrmLeadStage(lead.id, e.target.value as CrmStage)
                    }
                    className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-medium"
                  >
                    {CRM_STAGES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => openEditForm(lead)}
                    className="px-3 py-2 border border-[#E9E7E2] text-xs inline-flex items-center gap-1 hover:border-[#171717]"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => void deleteCrmLead(lead.id)}
                      className="p-2 text-red-700 border border-[#E9E7E2] hover:bg-red-50"
                      aria-label={`Delete lead ${lead.customerName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-[#525252]">
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} leads
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 bg-white border border-[#E9E7E2] disabled:opacity-40"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 bg-white border border-[#E9E7E2] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
