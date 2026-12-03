import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Calendar,
  ClipboardList,
  Edit3,
  LogIn,
  LogOut,
  Mail,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyFormModal } from '../components/PropertyFormModal';
import { formatBudgetRange, formatPropertyPricing, formatTimestamp } from '../lib/format';
import {
  EnquiryStatus,
  Property,
  RequirementStatus,
  SiteVisitStatus,
} from '../types';

type AgentTab = 'listings' | 'requirements' | 'officeVisitors' | 'visits' | 'enquiries' | 'profile';

export const AgentDashboardPage: React.FC = () => {
  const {
    authReady,
    firebaseUser,
    userProfile,
    isAgent,
    isAdmin,
    properties,
    agents,
    allEnquiries,
    allSiteVisits,
    allRequirements,
    allOfficeVisitors,
    deleteProperty,
    updateEnquiryStatus,
    updateSiteVisitStatus,
    updateClientRequirement,
    updateOfficeVisitorStatus,
    scheduleSiteVisit,
    saveAgentProfile,
  } = useApp();

  const [tab, setTab] = useState<AgentTab>('listings');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);

  // Agent direct site visit scheduler
  const [newVisitPropId, setNewVisitPropId] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [visitorEmail, setVisitorEmail] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [visitSlot, setVisitSlot] = useState('11:00 AM — 12:00 PM');
  const [visitNotes, setVisitNotes] = useState('');
  const [scheduling, setScheduling] = useState(false);

  const myListings = useMemo(() => {
    if (!firebaseUser) return [];
    if (isAdmin) return properties.filter((p) => !p.isLocalOnly);
    return properties.filter((p) => p.ownerUid === firebaseUser.uid && !p.isLocalOnly);
  }, [properties, firebaseUser, isAdmin]);

  const myAgentProfile = useMemo(
    () => agents.find((a) => a.uid === firebaseUser?.uid),
    [agents, firebaseUser]
  );

  const [agentName, setAgentName] = useState(myAgentProfile?.name || userProfile?.name || '');
  const [agentTitle, setAgentTitle] = useState(myAgentProfile?.title || 'Property Advisor');
  const [agentCity, setAgentCity] = useState(myAgentProfile?.city || 'Indore');
  const [agentPhone, setAgentPhone] = useState(myAgentProfile?.publicPhone || '');
  const [agentWhatsapp, setAgentWhatsapp] = useState(myAgentProfile?.whatsapp || '');
  const [agentBio, setAgentBio] = useState(myAgentProfile?.bio || '');

  if (!authReady) {
    return (
      <div className="py-24 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="h-48 bg-white border border-[#E9E7E2] animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || !isAgent) {
    return (
      <main className="py-24 max-w-xl mx-auto px-5 text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.2em] text-[#A6864C]">Restricted Workspace</p>
        <h1 className="font-serif text-4xl font-normal">Agent Advisory Desk</h1>
        <p className="text-sm text-[#525252] leading-relaxed">
          This portal is reserved for approved AURELIA ESTATES property advisors and administrators.
        </p>
        <Link
          to="/account"
          className="inline-block px-6 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
        >
          Return to Account
        </Link>
      </main>
    );
  }

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProp = properties.find((p) => p.id === newVisitPropId);
    if (!targetProp || !visitDate) return;
    setScheduling(true);
    try {
      await scheduleSiteVisit({
        propertyId: targetProp.id,
        propertyTitle: targetProp.title,
        city: targetProp.city,
        agentUid: firebaseUser.uid,
        agentName: userProfile?.name || firebaseUser.displayName || 'Advisor',
        visitorName,
        visitorEmail,
        visitorPhone,
        visitDate,
        visitTimeSlot: visitSlot,
        notes: visitNotes,
      });
      setVisitorName('');
      setVisitorEmail('');
      setVisitorPhone('');
      setVisitDate('');
      setVisitNotes('');
    } finally {
      setScheduling(false);
    }
  };

  const handleSaveAgentProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myAgentProfile) return;
    await saveAgentProfile(
      {
        uid: myAgentProfile.uid,
        name: agentName,
        title: agentTitle,
        city: agentCity,
        specialty: myAgentProfile.specialty || '',
        experienceYears: myAgentProfile.experienceYears || 5,
        publicPhone: agentPhone,
        publicEmail: myAgentProfile.publicEmail || firebaseUser.email || '',
        whatsapp: agentWhatsapp,
        bio: agentBio,
        active: myAgentProfile.active,
      },
      myAgentProfile.id
    );
  };

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717] pb-20">
      <div className="bg-[#171717] text-[#F8F6F1] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B]">
              AURELIA ESTATES · Regional Advisor Desk
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Agent Workspace
            </h1>
            <p className="mt-1 text-xs text-[#F8F6F1]/70">
              Manage property mandates, upload genuine photography, respond to enquiries, and schedule guided site visits.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingProperty(null);
              setModalOpen(true);
            }}
            className="px-5 py-3 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#d5b87e] shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Property Listing
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b border-[#E9E7E2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-wrap gap-1">
          {[
            { id: 'listings' as const, label: `My Listings (${myListings.length})`, icon: Building2 },
            { id: 'requirements' as const, label: `Client Requirements (${allRequirements.length})`, icon: ClipboardList },
            { id: 'officeVisitors' as const, label: `Office Visitors (${allOfficeVisitors.length})`, icon: Users },
            { id: 'visits' as const, label: `Site Visits (${allSiteVisits.length})`, icon: Calendar },
            { id: 'enquiries' as const, label: `Client Leads (${allEnquiries.length})`, icon: Mail },
            { id: 'profile' as const, label: 'Advisor Profile', icon: UserCheck },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-5 py-4 text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2 border-b-2 transition-colors ${
                  tab === item.id
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#5C5C5C] hover:text-[#171717]'
                }`}
              >
                <Icon className="w-4 h-4 text-[#A6864C]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10">
        {tab === 'listings' && (
          <div className="space-y-4">
            {myListings.length === 0 ? (
              <div className="bg-white border border-[#E9E7E2] p-12 text-center">
                <p className="font-serif text-2xl">No live Firestore listings yet</p>
                <p className="mt-2 text-sm text-[#5C5C5C]">
                  Create your first verified property listing with genuine photos and separated Buy/Rent pricing.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                {myListings.map((p) => {
                  const pr = formatPropertyPricing(p);
                  return (
                    <div
                      key={p.id}
                      className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs font-mono text-[#A6864C]">
                          {p.listingType.toUpperCase()} · {p.city} · {p.availability} ·{' '}
                          {p.verificationStatus || 'Pending'}
                        </p>
                        <Link
                          to={`/property/${p.id}`}
                          className="font-serif text-xl hover:text-[#A6864C]"
                        >
                          {p.title}
                        </Link>
                        <p className="text-xs text-[#5C5C5C] mt-0.5">
                          {p.locality} · {pr.primary}
                          {pr.secondary ? ` (${pr.secondary})` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProperty(p);
                            setModalOpen(true);
                          }}
                          className="px-3.5 py-2 border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit / Photos
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteProperty(p.id)}
                          className="px-3 py-2 border border-[#E9E7E2] text-xs text-red-700 hover:border-red-700"
                          aria-label={`Delete ${p.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'requirements' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl">Assigned Client Requirements (Live)</h2>
              <Link
                to="/requirements"
                className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em]"
              >
                + Log New Client Requirement
              </Link>
            </div>
            {allRequirements.length === 0 ? (
              <div className="bg-white border border-[#E9E7E2] p-12 text-center text-sm text-[#5C5C5C]">
                No client requirements assigned yet. Log a walk-in or buyer brief on the Client Desk.
              </div>
            ) : (
              <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                {allRequirements.map((req) => (
                  <div key={req.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-[#A6864C]">
                        {req.referenceCode} · {req.listingType.toUpperCase()} · {req.city} · {req.sourceChannel}
                      </p>
                      <p className="font-serif text-xl">
                        {req.category} — {req.localities}
                      </p>
                      <p className="text-xs text-[#5C5C5C]">
                        Client: {req.clientName} ({req.clientPhone} · {req.clientEmail})
                      </p>
                      <p className="text-xs font-medium text-[#171717]">
                        Budget: {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)} · Timeline: {req.timeline}
                      </p>
                      {req.notes && <p className="text-xs text-[#525252] pt-1">{req.notes}</p>}
                    </div>
                    <select
                      value={req.status}
                      onChange={(e) =>
                        void updateClientRequirement(req.id, {
                          status: e.target.value as RequirementStatus,
                        })
                      }
                      className="self-start px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                    >
                      <option value="New">New</option>
                      <option value="Shortlisting">Shortlisting</option>
                      <option value="Site Visit Planned">Site Visit Planned</option>
                      <option value="Negotiation">Negotiation</option>
                      <option value="Closed">Closed</option>
                      <option value="On Hold">On Hold</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'officeVisitors' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl">Live Office Visitors Desk</h2>
              <Link
                to="/office-visitors"
                className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em]"
              >
                + Check In Walk-In Visitor
              </Link>
            </div>
            {allOfficeVisitors.length === 0 ? (
              <div className="bg-white border border-[#E9E7E2] p-12 text-center text-sm text-[#5C5C5C]">
                No office visitors assigned to you yet.
              </div>
            ) : (
              <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                {allOfficeVisitors.map((vis) => (
                  <div key={vis.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-[#A6864C]">
                        {vis.referenceCode} · {vis.status} · {vis.scheduledDate} {vis.scheduledTime}
                      </p>
                      <p className="font-serif text-xl">{vis.visitorName}</p>
                      <p className="text-xs text-[#5C5C5C]">
                        {vis.visitorPhone} · {vis.visitPurpose} · {vis.officeBranch}
                      </p>
                      <p className="text-xs font-mono text-[#737373]">
                        In: {vis.checkInTime || '—'} · Out: {vis.checkOutTime || '—'}
                      </p>
                      {vis.requirementSummary && (
                        <p className="text-xs text-[#3A3A3A] pt-1">{vis.requirementSummary}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-start gap-2 shrink-0">
                      {vis.status === 'Scheduled' && (
                        <button
                          type="button"
                          onClick={() => void updateOfficeVisitorStatus(vis.id, 'Checked In')}
                          className="px-3 py-1.5 bg-emerald-700 text-white text-xs inline-flex items-center gap-1"
                        >
                          <LogIn className="w-3.5 h-3.5" /> Check In
                        </button>
                      )}
                      {(vis.status === 'Checked In' || vis.status === 'In Meeting') && (
                        <button
                          type="button"
                          onClick={() => void updateOfficeVisitorStatus(vis.id, 'Completed')}
                          className="px-3 py-1.5 border border-[#171717] text-xs inline-flex items-center gap-1"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Check Out
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'visits' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6">
              <h2 className="font-serif text-2xl mb-4">Schedule New Site Visit</h2>
              <form onSubmit={handleScheduleVisit} className="space-y-3.5">
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Property *</label>
                  <select
                    required
                    value={newVisitPropId}
                    onChange={(e) => setNewVisitPropId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  >
                    <option value="">Select property...</option>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.city} — {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Client Name *</label>
                  <input required type="text" value={visitorName} onChange={(e) => setVisitorName(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Client Email *</label>
                    <input required type="email" value={visitorEmail} onChange={(e) => setVisitorEmail(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Phone *</label>
                    <input required type="tel" value={visitorPhone} onChange={(e) => setVisitorPhone(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Visit Date *</label>
                    <input required type="date" value={visitDate} onChange={(e) => setVisitDate(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Slot</label>
                    <select value={visitSlot} onChange={(e) => setVisitSlot(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                      <option>10:00 AM — 11:00 AM</option>
                      <option>11:00 AM — 12:00 PM</option>
                      <option>02:30 PM — 03:30 PM</option>
                      <option>04:30 PM — 05:30 PM</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Tour Notes</label>
                  <textarea rows={2} value={visitNotes} onChange={(e) => setVisitNotes(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <button
                  type="submit"
                  disabled={scheduling}
                  className="w-full py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em]"
                >
                  {scheduling ? 'Booking...' : 'Confirm Site Visit'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-serif text-2xl">Scheduled Site Visits</h2>
              {allSiteVisits.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-10 text-center text-sm text-[#5C5C5C]">
                  No site visits assigned yet.
                </div>
              ) : (
                <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                  {allSiteVisits.map((visit) => (
                    <div key={visit.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                      <div>
                        <p className="font-mono text-xs text-[#A6864C]">
                          {visit.visitDate} · {visit.visitTimeSlot} · {visit.status}
                        </p>
                        <p className="font-serif text-lg mt-1">{visit.propertyTitle}</p>
                        <p className="text-xs text-[#5C5C5C]">
                          Visitor: {visit.visitorName} ({visit.visitorPhone} · {visit.visitorEmail})
                        </p>
                        {visit.notes && <p className="text-xs text-[#525252] mt-1">{visit.notes}</p>}
                      </div>
                      <select
                        value={visit.status}
                        onChange={(e) =>
                          void updateSiteVisitStatus(visit.id, e.target.value as SiteVisitStatus)
                        }
                        className="self-start px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                      >
                        <option value="Requested">Requested</option>
                        <option value="Confirmed">Confirmed</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'enquiries' && (
          <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
            {allEnquiries.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#5C5C5C]">
                No client enquiries assigned yet.
              </div>
            ) : (
              allEnquiries.map((enq) => (
                <div key={enq.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-serif text-xl">{enq.propertyTitle}</p>
                    <p className="text-xs text-[#5C5C5C]">
                      {enq.senderName} · {enq.senderEmail} · {enq.senderPhone} ·{' '}
                      {formatTimestamp(enq.createdAt)}
                    </p>
                    <p className="text-sm text-[#171717] pt-1">{enq.message}</p>
                  </div>
                  <select
                    value={enq.status}
                    onChange={(e) =>
                      void updateEnquiryStatus(enq.id, e.target.value as EnquiryStatus)
                    }
                    className="self-start px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                  >
                    <option value="New">New</option>
                    <option value="In Review">In Review</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="bg-white border border-[#E9E7E2] p-6 max-w-xl">
            <h2 className="font-serif text-2xl mb-4">Public Advisor Profile</h2>
            {!myAgentProfile ? (
              <p className="text-sm text-[#5C5C5C]">
                Your public advisor card will appear here once provisioned by an Administrator.
              </p>
            ) : (
              <form onSubmit={handleSaveAgentProfile} className="space-y-4">
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Display Name</label>
                  <input type="text" value={agentName} onChange={(e) => setAgentName(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Title</label>
                  <input type="text" value={agentTitle} onChange={(e) => setAgentTitle(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Primary City</label>
                    <input type="text" value={agentCity} onChange={(e) => setAgentCity(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Public Phone</label>
                    <input type="tel" value={agentPhone} onChange={(e) => setAgentPhone(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">WhatsApp Number</label>
                  <input type="tel" value={agentWhatsapp} onChange={(e) => setAgentWhatsapp(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Advisory Bio</label>
                  <textarea rows={3} value={agentBio} onChange={(e) => setAgentBio(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <button type="submit" className="px-6 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em]">
                  Update Advisor Profile
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      {modalOpen && (
        <PropertyFormModal
          initialProperty={editingProperty}
          onClose={() => {
            setModalOpen(false);
            setEditingProperty(null);
          }}
        />
      )}
    </main>
  );
};
