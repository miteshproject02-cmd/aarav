import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Database,
  Edit3,
  FileSpreadsheet,
  Globe,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyFormModal } from '../components/PropertyFormModal';
import { BulkPropertyImporter } from '../components/BulkPropertyImporter';
import { CITY_MARKETS } from '../data/sampleData';
import {
  formatBudgetRange,
  formatINR,
  formatPropertyPricing,
  formatTimestamp,
  matchPropertiesForRequirement,
  slugifyCity,
} from '../lib/format';
import {
  DirectoryEntityType,
  EnquiryStatus,
  OfficeVisitorStatus,
  Property,
  RequirementStatus,
  SellerSubmissionStatus,
  SiteVisitStatus,
  UserRole,
  VerificationStatus,
} from '../types';

type AdminTab =
  | 'overview'
  | 'requirements'
  | 'visitors'
  | 'verification'
  | 'properties'
  | 'directory'
  | 'visits'
  | 'leads'
  | 'users'
  | 'settings';

export const AdminDashboardPage: React.FC = () => {
  const {
    authReady,
    firebaseUser,
    isAdmin,
    properties,
    agents,
    directoryEntities,
    allUsers,
    allEnquiries,
    allSubmissions,
    allSiteVisits,
    allRequirements,
    allOfficeVisitors,
    verificationRecords,
    siteContent,
    deleteProperty,
    updatePropertyVerificationStatus,
    removeExpiredListings,
    saveDirectoryEntity,
    deleteDirectoryEntity,
    updateEnquiryStatus,
    deleteEnquiry,
    updateSellerSubmissionStatus,
    updateSiteVisitStatus,
    updateClientRequirement,
    deleteClientRequirement,
    updateOfficeVisitorStatus,
    deleteOfficeVisitor,
    updateUserRole,
    updateSiteContent,
    saveAgentProfile,
    deleteAgentProfile,
    seedSampleCatalogToFirestore,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [importerOpen, setImporterOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [cleaningExpired, setCleaningExpired] = useState(false);

  // Verification audit notes keyed by property id
  const [auditNotes, setAuditNotes] = useState<Record<string, string>>({});
  const [verFilter, setVerFilter] = useState<string>('All');

  // Directory entity form (Cities / Buildings / Projects / Developers)
  const [entType, setEntType] = useState<DirectoryEntityType>('building');
  const [entName, setEntName] = useState('');
  const [entCity, setEntCity] = useState('Indore');
  const [entLocality, setEntLocality] = useState('');
  const [entAddress, setEntAddress] = useState('');
  const [entPin, setEntPin] = useState('');
  const [entDev, setEntDev] = useState('');
  const [entSummary, setEntSummary] = useState('');
  const [entSourceUrl, setEntSourceUrl] = useState('');

  // Add New Real Broker form state
  const [brName, setBrName] = useState('');
  const [brFirm, setBrFirm] = useState('');
  const [brType, setBrType] = useState('RERA Channel Partner');
  const [brTitle, setBrTitle] = useState('');
  const [brCity, setBrCity] = useState('Indore');
  const [brCitiesCovered, setBrCitiesCovered] = useState('Indore, Bhopal');
  const [brRera, setBrRera] = useState('');
  const [brExp, setBrExp] = useState('8');
  const [brDeals, setBrDeals] = useState('120');
  const [brAddress, setBrAddress] = useState('');
  const [brWebsite, setBrWebsite] = useState('');
  const [brPhone, setBrPhone] = useState('');
  const [brEmail, setBrEmail] = useState('');
  const [brWhatsapp, setBrWhatsapp] = useState('');
  const [brSpecialty, setBrSpecialty] = useState('');
  const [brBio, setBrBio] = useState('');
  const [savingBroker, setSavingBroker] = useState(false);

  // Website content editor
  const [heroHeading, setHeroHeading] = useState(siteContent.heroHeading);
  const [heroSubheading, setHeroSubheading] = useState(siteContent.heroSubheading);
  const [tagline, setTagline] = useState(siteContent.tagline);
  const [contactEmail, setContactEmail] = useState(siteContent.contactEmail);
  const [contactPhone, setContactPhone] = useState(siteContent.contactPhone);
  const [whatsappNumber, setWhatsappNumber] = useState(siteContent.whatsappNumber);
  const [officeAddress, setOfficeAddress] = useState(siteContent.officeAddress);

  useEffect(() => {
    setHeroHeading(siteContent.heroHeading);
    setHeroSubheading(siteContent.heroSubheading);
    setTagline(siteContent.tagline);
    setContactEmail(siteContent.contactEmail);
    setContactPhone(siteContent.contactPhone);
    setWhatsappNumber(siteContent.whatsappNumber);
    setOfficeAddress(siteContent.officeAddress);
  }, [siteContent]);

  const stats = useMemo(() => {
    const verified = properties.filter((p) => p.verificationStatus === 'Verified').length;
    const pending = properties.filter(
      (p) => !p.verificationStatus || p.verificationStatus === 'Pending'
    ).length;
    const recheck = properties.filter(
      (p) => p.verificationStatus === 'Needs Rechecking'
    ).length;
    const expired = properties.filter((p) => p.verificationStatus === 'Expired').length;
    const cityBreakdown = CITY_MARKETS.map((c) => ({
      city: c.name,
      count: properties.filter(
        (p) => p.city.toLowerCase() === c.name.toLowerCase()
      ).length,
    }));
    return { verified, pending, recheck, expired, cityBreakdown };
  }, [properties]);

  const verificationQueue = useMemo(() => {
    if (verFilter === 'All') return properties;
    return properties.filter((p) => (p.verificationStatus || 'Pending') === verFilter);
  }, [properties, verFilter]);

  if (!authReady) {
    return (
      <div className="py-24 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="h-48 bg-white border border-[#E9E7E2] animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <main className="py-24 max-w-xl mx-auto px-5 text-center space-y-5">
        <p className="text-xs uppercase tracking-[0.2em] text-[#A6864C]">Administrator Only</p>
        <h1 className="font-serif text-4xl font-normal">AURELIA ESTATES Admin Console</h1>
        <p className="text-sm text-[#525252]">
          Sign in with an authorized administrator account to verify listings, bulk import inventory, and manage cities and developers.
        </p>
        <Link
          to="/login"
          className="inline-block px-6 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
        >
          Sign In
        </Link>
      </main>
    );
  }

  const handleSeed = async () => {
    setSyncing(true);
    try {
      await seedSampleCatalogToFirestore();
    } finally {
      setSyncing(false);
    }
  };

  const handleRemoveExpired = async () => {
    setCleaningExpired(true);
    try {
      await removeExpiredListings();
    } finally {
      setCleaningExpired(false);
    }
  };

  const handleAddDirectoryEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!entName.trim()) return;
    await saveDirectoryEntity({
      entityType: entType,
      name: entName.trim(),
      city: entCity,
      citySlug: slugifyCity(entCity),
      locality: entLocality.trim(),
      address: entAddress.trim(),
      pinCode: entPin.trim(),
      developerName: entDev.trim(),
      category: entType === 'building' ? 'Commercial' : 'Residential',
      summary: entSummary.trim(),
      status: 'Active',
      sourceUrl: entSourceUrl.trim(),
    });
    setEntName('');
    setEntLocality('');
    setEntAddress('');
    setEntPin('');
    setEntDev('');
    setEntSummary('');
    setEntSourceUrl('');
  };

  const handleAddBroker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brName.trim() || !brFirm.trim()) return;
    setSavingBroker(true);
    try {
      const coveredList = brCitiesCovered
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      await saveAgentProfile({
        uid: firebaseUser?.uid || 'admin_broker',
        name: brName.trim(),
        brokerageFirm: brFirm.trim(),
        brokerType: brType,
        title: brTitle.trim() || 'Authorized RERA Brokerage Desk',
        city: brCity,
        citiesCovered: coveredList.length > 0 ? coveredList : [brCity],
        reraNumber: brRera.trim(),
        officeAddress: brAddress.trim(),
        website: brWebsite.trim(),
        specialty: brSpecialty.trim() || 'Residential, Commercial & Investment Real Estate',
        experienceYears: Math.max(0, Number(brExp) || 0),
        dealsClosed: Math.max(0, Number(brDeals) || 0),
        rating: 4.8,
        languages: ['English', 'Hindi'],
        publicPhone: brPhone.trim(),
        publicEmail: brEmail.trim(),
        whatsapp: brWhatsapp.trim() || brPhone.trim(),
        bio:
          brBio.trim() ||
          `${brFirm.trim()} is a verified Indian real estate brokerage assisting buyers, tenants, and corporate investors across ${coveredList.join(', ') || brCity}.`,
        active: true,
      });
      setBrName('');
      setBrFirm('');
      setBrTitle('');
      setBrRera('');
      setBrAddress('');
      setBrWebsite('');
      setBrPhone('');
      setBrEmail('');
      setBrWhatsapp('');
      setBrSpecialty('');
      setBrBio('');
    } finally {
      setSavingBroker(false);
    }
  };

  const handleSaveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSiteContent({
      heroHeading,
      heroSubheading,
      tagline,
      contactEmail,
      contactPhone,
      whatsappNumber,
      officeAddress,
      officeLat: siteContent.officeLat,
      officeLng: siteContent.officeLng,
      categories: siteContent.categories,
    });
  };

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717] pb-20">
      {/* Header */}
      <div className="bg-[#171717] text-[#F8F6F1] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B]">
              AURELIA ESTATES · Enterprise Control Center
            </p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Admin Dashboard & Verification Engine
            </h1>
            <p className="mt-1 text-xs text-[#F8F6F1]/70">
              Audit listing accuracy, bulk import CSV/JSON records, manage 12 Indian cities, buildings, projects, and advisors.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setImporterOpen(true)}
              className="px-4 py-2.5 border border-[#C6A66B] text-[#C6A66B] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-[#C6A66B] hover:text-[#171717] transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              CSV / JSON Bulk Import
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProperty(null);
                setModalOpen(true);
              }}
              className="px-4 py-2.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-[#d5b87e]"
            >
              <Plus className="w-4 h-4" />
              Add Property
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-[#E9E7E2] overflow-x-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex gap-1 min-w-max">
          {[
            { id: 'overview' as const, label: 'Analytics', icon: BarChart3 },
            { id: 'requirements' as const, label: `Client Requirements (${allRequirements.length})`, icon: ClipboardList },
            { id: 'visitors' as const, label: `Office Visitors (${allOfficeVisitors.length})`, icon: UserCheck },
            { id: 'verification' as const, label: `Verification (${stats.pending + stats.recheck})`, icon: ShieldCheck },
            { id: 'properties' as const, label: `Properties (${properties.length})`, icon: Building2 },
            { id: 'directory' as const, label: `Cities & Buildings (${directoryEntities.length})`, icon: Globe },
            { id: 'visits' as const, label: `Site Visits (${allSiteVisits.length})`, icon: Calendar },
            { id: 'leads' as const, label: `Enquiries & Sellers (${allEnquiries.length + allSubmissions.length})`, icon: Mail },
            { id: 'users' as const, label: `Users & Brokers (${agents.length})`, icon: Users },
            { id: 'settings' as const, label: 'Site Settings', icon: Database },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-4 py-4 text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'border-[#171717] text-[#171717]'
                    : 'border-transparent text-[#5C5C5C] hover:text-[#171717]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-[#A6864C]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 space-y-8">
        {/* TAB 1: ANALYTICS OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: 'Total Catalog', value: properties.length },
                { label: 'Verified Live', value: stats.verified },
                { label: 'Pending / Recheck', value: stats.pending + stats.recheck },
                { label: 'Client Requirements', value: allRequirements.length },
                {
                  label: 'In-Office Visitors Now',
                  value: allOfficeVisitors.filter(
                    (v) => v.status === 'Checked In' || v.status === 'In Meeting'
                  ).length,
                },
                { label: 'Scheduled Site Visits', value: allSiteVisits.length },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#E9E7E2] p-5">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">{kpi.label}</p>
                  <p className="mt-2 font-serif text-3xl tabular-nums">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[#E9E7E2] p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl">Database Maintenance & Sync</h2>
                <p className="text-xs text-[#5C5C5C] mt-1">
                  Sync the grounded 12-city reference catalog into Firestore for live verification tracking, or purge expired records.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={() => void handleSeed()}
                  className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium disabled:opacity-50"
                >
                  {syncing ? 'Syncing...' : 'Sync Pan-India Catalog to Firestore'}
                </button>
                <button
                  type="button"
                  disabled={cleaningExpired}
                  onClick={() => void handleRemoveExpired()}
                  className="px-4 py-2.5 border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 disabled:opacity-50"
                >
                  {cleaningExpired ? 'Removing...' : `Remove Expired (${stats.expired})`}
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E9E7E2] p-6">
              <h2 className="font-serif text-2xl mb-5">12-City Portfolio Distribution</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {stats.cityBreakdown.map((item) => (
                  <div key={item.city} className="p-4 bg-[#F8F6F1] border border-[#E9E7E2]">
                    <p className="text-xs text-[#5C5C5C]">{item.city}</p>
                    <p className="mt-1 font-mono text-2xl tabular-nums text-[#171717]">
                      {item.count}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 1B: LIVE CLIENT REQUIREMENTS */}
        {tab === 'requirements' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E9E7E2] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl">Real-Time Client Requirements ({allRequirements.length})</h2>
                <p className="text-xs text-[#5C5C5C] mt-1">
                  Live Firestore buyer, tenant, and corporate lease mandates with automatic catalog matching and advisor assignment.
                </p>
              </div>
              <Link
                to="/requirements"
                className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Log New Requirement
              </Link>
            </div>

            <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
              {allRequirements.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#5C5C5C]">
                  No client requirements logged in Firestore yet. Clients and staff can post mandates on the Live Client Desk.
                </div>
              ) : (
                allRequirements.map((req) => {
                  const matched = matchPropertiesForRequirement(req, properties);
                  return (
                    <div key={req.id} className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                          <span className="text-[#A6864C] font-semibold">{req.referenceCode}</span>
                          <span className="px-2 py-0.5 bg-[#F8F6F1] border border-[#E9E7E2] text-[#171717]">
                            {req.listingType === 'buy' ? 'BUY' : 'RENT'} · {req.category}
                          </span>
                          <span className="text-[#5C5C5C]">{req.city}{req.localities ? ` · ${req.localities}` : ''}</span>
                          <span className="text-emerald-800 font-semibold">{matched.length} Matching Properties</span>
                        </div>
                        <p className="font-serif text-xl text-[#171717]">
                          {req.clientName} · {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)}
                        </p>
                        <p className="text-xs text-[#5C5C5C]">
                          Phone: {req.clientPhone} · Email: {req.clientEmail || '—'} · Source: {req.sourceChannel} · Timeline: {req.timeline}
                        </p>
                        {req.notes && <p className="text-xs text-[#525252] pt-0.5">{req.notes}</p>}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          aria-label={`Assign advisor for ${req.referenceCode}`}
                          value={req.assignedAgentUid || ''}
                          onChange={(e) => {
                            const selectedAgent = agents.find((a) => a.uid === e.target.value);
                            void updateClientRequirement(req.id, {
                              assignedAgentUid: selectedAgent?.uid || '',
                              assignedAgentName: selectedAgent?.name || '',
                            });
                          }}
                          className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                        >
                          <option value="">Unassigned Advisor</option>
                          {agents.map((ag) => (
                            <option key={ag.id} value={ag.uid}>
                              {ag.name} ({ag.city})
                            </option>
                          ))}
                        </select>

                        <select
                          aria-label={`Status for ${req.referenceCode}`}
                          value={req.status}
                          onChange={(e) =>
                            void updateClientRequirement(req.id, {
                              status: e.target.value as RequirementStatus,
                            })
                          }
                          className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-medium"
                        >
                          <option value="New">New</option>
                          <option value="Matching">Matching</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Site Visit Planned">Site Visit Planned</option>
                          <option value="Closed">Closed</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => void deleteClientRequirement(req.id)}
                          className="p-2 text-red-700 border border-[#E9E7E2] hover:border-red-700 hover:bg-red-50"
                          aria-label={`Delete requirement ${req.referenceCode}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 1C: REAL-TIME OFFICE VISITORS DESK */}
        {tab === 'visitors' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E9E7E2] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl">Real-Time Office Visitors & Reception Log ({allOfficeVisitors.length})</h2>
                <p className="text-xs text-[#5C5C5C] mt-1">
                  Live walk-in check-ins, scheduled office consultations, and reception status across all AURELIA ESTATES branches.
                </p>
              </div>
              <Link
                to="/office-visitors"
                className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Walk-In Check-In
              </Link>
            </div>

            <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
              {allOfficeVisitors.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#5C5C5C]">
                  No office visitors checked in yet. Use the Office Visitors Desk to check in walk-in clients or book branch consultations.
                </div>
              ) : (
                allOfficeVisitors.map((v) => (
                  <div key={v.id} className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-[#A6864C] font-semibold">{v.referenceCode}</span>
                        <span
                          className={`px-2 py-0.5 font-semibold ${
                            v.status === 'Checked In' || v.status === 'In Meeting'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : v.status === 'Completed'
                                ? 'bg-[#F8F6F1] text-[#5C5C5C] border border-[#E9E7E2]'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {v.status}
                        </span>
                        <span className="text-[#5C5C5C]">{v.officeBranch}</span>
                        <span className="text-[#737373]">
                          {v.scheduledDate} · {v.scheduledTime}
                        </span>
                      </div>
                      <p className="font-serif text-xl text-[#171717]">
                        {v.visitorName}
                        {v.companyName ? ` (${v.companyName})` : ''} · {v.visitPurpose}
                      </p>
                      <p className="text-xs text-[#5C5C5C]">
                        {v.visitorPhone} · {v.visitorEmail || '—'} · Type: {v.visitorType} · Preferred City: {v.preferredCity}
                        {v.budgetSummary ? ` · Budget: ${v.budgetSummary}` : ''}
                      </p>
                      {(v.checkInTime || v.checkOutTime) && (
                        <p className="text-[11px] font-mono text-[#737373]">
                          {v.checkInTime ? `Checked In: ${formatTimestamp(v.checkInTime)}` : ''}
                          {v.checkInTime && v.checkOutTime ? ' · ' : ''}
                          {v.checkOutTime ? `Checked Out: ${formatTimestamp(v.checkOutTime)}` : ''}
                        </p>
                      )}
                      {v.requirementSummary && (
                        <p className="text-xs text-[#525252] pt-0.5">{v.requirementSummary}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {v.status === 'Scheduled' && (
                        <button
                          type="button"
                          onClick={() => void updateOfficeVisitorStatus(v.id, 'Checked In')}
                          className="px-3 py-2 bg-emerald-900 text-white text-xs font-medium"
                        >
                          Check In
                        </button>
                      )}
                      {v.status === 'Checked In' && (
                        <button
                          type="button"
                          onClick={() => void updateOfficeVisitorStatus(v.id, 'In Meeting')}
                          className="px-3 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
                        >
                          Start Meeting
                        </button>
                      )}
                      {(v.status === 'Checked In' || v.status === 'In Meeting') && (
                        <button
                          type="button"
                          onClick={() => void updateOfficeVisitorStatus(v.id, 'Completed')}
                          className="px-3 py-2 border border-[#171717] text-[#171717] text-xs font-medium hover:bg-[#F8F6F1]"
                        >
                          Check Out
                        </button>
                      )}
                      <select
                        aria-label={`Visitor status for ${v.referenceCode}`}
                        value={v.status}
                        onChange={(e) =>
                          void updateOfficeVisitorStatus(v.id, e.target.value as OfficeVisitorStatus)
                        }
                        className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                      >
                        <option value="Scheduled">Scheduled</option>
                        <option value="Checked In">Checked In</option>
                        <option value="In Meeting">In Meeting</option>
                        <option value="Completed">Completed</option>
                        <option value="No Show">No Show</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => void deleteOfficeVisitor(v.id)}
                        className="p-2 text-red-700 border border-[#E9E7E2] hover:border-red-700 hover:bg-red-50"
                        aria-label={`Delete visitor ${v.referenceCode}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: VERIFICATION WORKFLOW & AUDIT TRAIL */}
        {tab === 'verification' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(['All', 'Pending', 'Needs Rechecking', 'Verified', 'Expired'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setVerFilter(st)}
                    className={`px-3.5 py-2 text-xs font-medium border ${
                      verFilter === st
                        ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                        : 'bg-white text-[#525252] border-[#E9E7E2]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={cleaningExpired}
                onClick={() => void handleRemoveExpired()}
                className="px-4 py-2 border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50"
              >
                Purge Expired Firestore Records
              </button>
            </div>

            <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
              {verificationQueue.map((p) => (
                <div key={p.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1 flex-1">
                    <p className="font-mono text-xs text-[#A6864C]">
                      {p.verificationStatus || 'Pending'} · Last Checked: {p.lastCheckedDate || '2026-12-01'} · Source: {p.sourceName || 'Reference'}
                    </p>
                    <Link to={`/property/${p.id}`} className="font-serif text-xl hover:text-[#A6864C]">
                      {p.title}
                    </Link>
                    <p className="text-xs text-[#5C5C5C]">
                      {p.city} · {p.locality} · {formatPropertyPricing(p).primary}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:w-[460px]">
                    <input
                      type="text"
                      value={auditNotes[p.id] || ''}
                      onChange={(e) =>
                        setAuditNotes((prev) => ({ ...prev, [p.id]: e.target.value }))
                      }
                      placeholder="Verification audit note..."
                      className="flex-1 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                    />
                    <div className="flex gap-1.5 shrink-0">
                      {(['Verified', 'Needs Rechecking', 'Expired'] as VerificationStatus[]).map(
                        (nextSt) => (
                          <button
                            key={nextSt}
                            type="button"
                            onClick={() =>
                              void updatePropertyVerificationStatus(
                                p,
                                nextSt,
                                auditNotes[p.id] || `Marked ${nextSt} via Admin Queue`
                              )
                            }
                            className={`px-2.5 py-2 text-[11px] font-medium border ${
                              nextSt === 'Verified'
                                ? 'bg-emerald-900 text-white border-emerald-900'
                                : nextSt === 'Expired'
                                  ? 'border-red-300 text-red-700 hover:bg-red-50'
                                  : 'border-[#C6A66B] text-[#171717] hover:bg-[#F8F6F1]'
                            }`}
                          >
                            {nextSt === 'Needs Rechecking' ? 'Recheck' : nextSt}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Audit Trail */}
            <div className="bg-white border border-[#E9E7E2] p-6">
              <h2 className="font-serif text-2xl mb-4 inline-flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#A6864C]" />
                Immutable Verification Audit Log ({verificationRecords.length})
              </h2>
              {verificationRecords.length === 0 ? (
                <p className="text-xs text-[#5C5C5C]">
                  Verification transitions logged by Admins appear here automatically.
                </p>
              ) : (
                <div className="divide-y divide-[#E9E7E2] text-xs">
                  {verificationRecords.slice(0, 20).map((rec) => (
                    <div key={rec.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#171717]">{rec.propertyTitle}</span>
                        <span className="text-[#5C5C5C]">
                          {' '}
                          · {rec.previousStatus} → <strong className="text-[#A6864C]">{rec.newStatus}</strong>
                        </span>
                        <p className="text-[#737373] mt-0.5">{rec.notes}</p>
                      </div>
                      <span className="font-mono text-[#737373]">
                        {rec.verifiedByEmail} · {formatTimestamp(rec.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PROPERTIES MANAGEMENT */}
        {tab === 'properties' && (
          <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
            {properties.map((p) => {
              const pr = formatPropertyPricing(p);
              return (
                <div key={p.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-[#A6864C]">
                      {p.listingType.toUpperCase()} · {p.city} · {p.category} · {p.verificationStatus || 'Pending'}
                      {p.isLocalOnly ? ' · Seed Reference' : ' · Firestore Live'}
                    </p>
                    <Link to={`/property/${p.id}`} className="font-serif text-xl hover:text-[#A6864C]">
                      {p.title}
                    </Link>
                    <p className="text-xs text-[#5C5C5C] mt-0.5">
                      {p.buildingName || p.locality} · {pr.primary}
                      {pr.secondary ? ` (${pr.secondary})` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
                    {!p.isLocalOnly && (
                      <button
                        type="button"
                        onClick={() => void deleteProperty(p.id)}
                        className="px-3 py-2 border border-[#E9E7E2] text-xs text-red-700 hover:border-red-700"
                        aria-label={`Delete ${p.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: CITIES, BUILDINGS, PROJECTS & DEVELOPERS DIRECTORY */}
        {tab === 'directory' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6">
              <h2 className="font-serif text-2xl mb-4">Register Building, Project or Developer</h2>
              <form onSubmit={handleAddDirectoryEntity} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Entity Type</label>
                    <select value={entType} onChange={(e) => setEntType(e.target.value as DirectoryEntityType)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                      <option value="building">Commercial Building</option>
                      <option value="project">Landmark Project</option>
                      <option value="developer">Developer / Builder</option>
                      <option value="city">City Hub Note</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">City</label>
                    <select value={entCity} onChange={(e) => setEntCity(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                      {CITY_MARKETS.map((c) => (
                        <option key={c.slug} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Name *</label>
                  <input required type="text" value={entName} onChange={(e) => setEntName(e.target.value)} placeholder="e.g. Emerald World Park" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Locality</label>
                    <input type="text" value={entLocality} onChange={(e) => setEntLocality(e.target.value)} placeholder="Ring Road" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">PIN Code</label>
                    <input type="text" value={entPin} onChange={(e) => setEntPin(e.target.value)} placeholder="452010" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Developer</label>
                  <input type="text" value={entDev} onChange={(e) => setEntDev(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Verified Public Address</label>
                  <input type="text" value={entAddress} onChange={(e) => setEntAddress(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Reference URL</label>
                  <input type="url" value={entSourceUrl} onChange={(e) => setEntSourceUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Summary</label>
                  <textarea rows={2} value={entSummary} onChange={(e) => setEntSummary(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <button type="submit" className="w-full py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em]">
                  Add to Public Directory
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-4">
              <h2 className="font-serif text-2xl">Admin-Registered Directory Records</h2>
              {directoryEntities.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-10 text-center text-sm text-[#5C5C5C]">
                  No custom buildings, projects, or developers registered yet. All 12 core Indian cities are already live.
                </div>
              ) : (
                <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                  {directoryEntities.map((ent) => (
                    <div key={ent.id} className="p-5 flex items-start justify-between gap-4">
                      <div>
                        <p className="font-mono text-[11px] uppercase text-[#A6864C]">
                          {ent.entityType} · {ent.city} {ent.pinCode ? `(${ent.pinCode})` : ''}
                        </p>
                        <p className="font-serif text-xl mt-0.5">{ent.name}</p>
                        <p className="text-xs text-[#5C5C5C]">{ent.address || ent.locality}</p>
                        {ent.summary && <p className="text-xs text-[#525252] mt-1">{ent.summary}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteDirectoryEntity(ent.id)}
                        className="p-2 text-red-700 hover:bg-red-50"
                        aria-label={`Delete ${ent.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: SITE VISITS */}
        {tab === 'visits' && (
          <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
            {allSiteVisits.length === 0 ? (
              <div className="p-12 text-center text-sm text-[#5C5C5C]">No scheduled site visits yet.</div>
            ) : (
              allSiteVisits.map((v) => (
                <div key={v.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[#A6864C]">
                      {v.visitDate} · {v.visitTimeSlot} · {v.city}
                    </p>
                    <p className="font-serif text-xl mt-0.5">{v.propertyTitle}</p>
                    <p className="text-xs text-[#5C5C5C]">
                      Visitor: {v.visitorName} ({v.visitorEmail} · {v.visitorPhone}) · Advisor: {v.agentName}
                    </p>
                  </div>
                  <select
                    value={v.status}
                    onChange={(e) => void updateSiteVisitStatus(v.id, e.target.value as SiteVisitStatus)}
                    className="self-start px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                  >
                    <option value="Requested">Requested</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 6: ENQUIRIES & SELLER SUBMISSIONS */}
        {tab === 'leads' && (
          <div className="space-y-8">
            <div className="bg-white border border-[#E9E7E2]">
              <div className="p-5 border-b border-[#E9E7E2]">
                <h2 className="font-serif text-2xl">Buyer & Tenant Enquiries ({allEnquiries.length})</h2>
              </div>
              <div className="divide-y divide-[#E9E7E2]">
                {allEnquiries.length === 0 ? (
                  <p className="p-8 text-sm text-[#5C5C5C]">No enquiries submitted yet.</p>
                ) : (
                  allEnquiries.map((enq) => (
                    <div key={enq.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                      <div>
                        <p className="font-serif text-lg">{enq.propertyTitle}</p>
                        <p className="text-xs text-[#5C5C5C]">
                          {enq.senderName} · {enq.senderEmail} · {enq.senderPhone}
                        </p>
                        <p className="text-sm mt-1">{enq.message}</p>
                      </div>
                      <div className="flex items-center gap-2 self-start">
                        <select
                          value={enq.status}
                          onChange={(e) => void updateEnquiryStatus(enq.id, e.target.value as EnquiryStatus)}
                          className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                        >
                          <option value="New">New</option>
                          <option value="In Review">In Review</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Closed">Closed</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void deleteEnquiry(enq.id)}
                          className="p-2 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-[#E9E7E2]">
              <div className="p-5 border-b border-[#E9E7E2]">
                <h2 className="font-serif text-2xl">Owner Sell Submissions ({allSubmissions.length})</h2>
              </div>
              <div className="divide-y divide-[#E9E7E2]">
                {allSubmissions.length === 0 ? (
                  <p className="p-8 text-sm text-[#5C5C5C]">No owner submissions yet.</p>
                ) : (
                  allSubmissions.map((sub) => (
                    <div key={sub.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                      <div>
                        <p className="text-xs font-mono text-[#A6864C]">
                          {sub.city} · {sub.propertyType} · Expected: {formatINR(sub.expectedPriceInr)}
                        </p>
                        <p className="font-serif text-lg mt-0.5">{sub.location}</p>
                        <p className="text-xs text-[#5C5C5C]">
                          {sub.ownerName} · {sub.phone} · {sub.email}
                        </p>
                        <p className="text-sm mt-1">{sub.description}</p>
                      </div>
                      <select
                        value={sub.status}
                        onChange={(e) =>
                          void updateSellerSubmissionStatus(sub.id, e.target.value as SellerSubmissionStatus)
                        }
                        className="self-start px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                      >
                        <option value="Pending Review">Pending Review</option>
                        <option value="Approved">Approved</option>
                        <option value="Listed">Listed</option>
                        <option value="Declined">Declined</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: USERS & REAL ESTATE BROKERS */}
        {tab === 'users' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Add New Real Broker Form */}
              <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#A6864C]">
                  Live Firestore Directory
                </p>
                <h2 className="mt-1 font-serif text-2xl mb-4">Add New Real Broker / Brokerage</h2>
                <form onSubmit={handleAddBroker} className="space-y-3">
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Brokerage Firm Name *</label>
                    <input
                      required
                      type="text"
                      value={brFirm}
                      onChange={(e) => setBrFirm(e.target.value)}
                      placeholder="e.g. Colliers India, Savills India, PropTiger..."
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Desk / Broker Name *</label>
                      <input
                        required
                        type="text"
                        value={brName}
                        onChange={(e) => setBrName(e.target.value)}
                        placeholder="e.g. Colliers India — Mumbai Desk"
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Broker Type</label>
                      <select
                        value={brType}
                        onChange={(e) => setBrType(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      >
                        <option value="Institutional IPC">Institutional IPC</option>
                        <option value="RERA Channel Partner">RERA Channel Partner</option>
                        <option value="Ultra-Luxury Specialist">Ultra-Luxury Specialist</option>
                        <option value="Commercial Leasing Specialist">Commercial Leasing Specialist</option>
                        <option value="Residential Brokerage">Residential Brokerage</option>
                        <option value="Advisory Desk">Advisory Desk</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Primary City</label>
                      <select
                        value={brCity}
                        onChange={(e) => setBrCity(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      >
                        {CITY_MARKETS.map((c) => (
                          <option key={c.slug} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Role / Desk Title</label>
                      <input
                        type="text"
                        value={brTitle}
                        onChange={(e) => setBrTitle(e.target.value)}
                        placeholder="e.g. Commercial & Office Advisory"
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">
                      Cities Covered (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={brCitiesCovered}
                      onChange={(e) => setBrCitiesCovered(e.target.value)}
                      placeholder="Indore, Mumbai, Pune, Bengaluru"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">RERA Registration Number</label>
                    <input
                      type="text"
                      value={brRera}
                      onChange={(e) => setBrRera(e.target.value)}
                      placeholder="e.g. MahaRERA A51900000xxx / MP-RERA"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Years Experience</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={brExp}
                        onChange={(e) => setBrExp(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Deals Closed</label>
                      <input
                        type="number"
                        min={0}
                        value={brDeals}
                        onChange={(e) => setBrDeals(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Public Phone</label>
                      <input
                        type="tel"
                        value={brPhone}
                        onChange={(e) => setBrPhone(e.target.value)}
                        placeholder="+91 22 ..."
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">WhatsApp</label>
                      <input
                        type="tel"
                        value={brWhatsapp}
                        onChange={(e) => setBrWhatsapp(e.target.value)}
                        placeholder="+91 98..."
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Public Email</label>
                      <input
                        type="email"
                        value={brEmail}
                        onChange={(e) => setBrEmail(e.target.value)}
                        placeholder="desk@brokerage.in"
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Official Website</label>
                      <input
                        type="url"
                        value={brWebsite}
                        onChange={(e) => setBrWebsite(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Office HQ Address</label>
                    <input
                      type="text"
                      value={brAddress}
                      onChange={(e) => setBrAddress(e.target.value)}
                      placeholder="Tower, Micro-market, City, PIN"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Specialty</label>
                    <input
                      type="text"
                      value={brSpecialty}
                      onChange={(e) => setBrSpecialty(e.target.value)}
                      placeholder="Grade-A Offices, Luxury Villas, Pre-Leased Retail..."
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Broker Overview Bio</label>
                    <textarea
                      rows={2}
                      value={brBio}
                      onChange={(e) => setBrBio(e.target.value)}
                      placeholder="Short factual overview of the brokerage and regional presence..."
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingBroker}
                    className="w-full py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#2a2a2a] disabled:opacity-50"
                  >
                    {savingBroker ? 'Publishing Broker...' : 'Publish Real Broker to Directory'}
                  </button>
                </form>
              </div>

              {/* Active Real Estate Brokers Directory */}
              <div className="lg:col-span-7 bg-white border border-[#E9E7E2]">
                <div className="p-5 border-b border-[#E9E7E2] flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl">
                      Real Estate Brokers Overview ({agents.length})
                    </h2>
                    <p className="text-xs text-[#5C5C5C] mt-0.5">
                      Live on /brokers and assignable on every property listing.
                    </p>
                  </div>
                  <Link
                    to="/brokers"
                    className="text-xs font-medium text-[#A6864C] hover:underline shrink-0"
                  >
                    Open Public Directory →
                  </Link>
                </div>
                <div className="divide-y divide-[#E9E7E2]">
                  {agents.map((ag) => (
                    <div key={ag.id} className="p-4 flex items-start justify-between gap-4">
                      <div className="space-y-0.5">
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#A6864C]">
                          {ag.brokerType || 'RERA Advisory'} · {ag.city} · {ag.experienceYears} yrs
                        </p>
                        <p className="text-sm font-semibold text-[#171717]">
                          {ag.brokerageFirm || ag.name}
                        </p>
                        <p className="text-xs text-[#525252]">{ag.title}</p>
                        {ag.reraNumber && (
                          <p className="text-[11px] font-mono text-emerald-700">{ag.reraNumber}</p>
                        )}
                        <p className="text-xs text-[#5C5C5C]">
                          {ag.publicPhone || '—'} · {ag.publicEmail || '—'}
                        </p>
                      </div>
                      {!ag.id.startsWith('broker_') && (
                        <button
                          type="button"
                          onClick={() => void deleteAgentProfile(ag.id)}
                          className="p-2 text-red-700 hover:bg-red-50 shrink-0"
                          aria-label={`Delete broker ${ag.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Registered Platform Users */}
            <div className="bg-white border border-[#E9E7E2]">
              <div className="p-5 border-b border-[#E9E7E2]">
                <h2 className="font-serif text-2xl">Registered Users ({allUsers.length})</h2>
              </div>
              <div className="divide-y divide-[#E9E7E2]">
                {allUsers.map((u) => (
                  <div key={u.uid} className="p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{u.name}</p>
                      <p className="text-xs text-[#5C5C5C]">{u.email}</p>
                    </div>
                    <select
                      value={u.role}
                      onChange={(e) => void updateUserRole(u.uid, e.target.value as UserRole)}
                      className="px-3 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                    >
                      <option value="buyer">Buyer</option>
                      <option value="agent">Agent</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: WEBSITE SETTINGS */}
        {tab === 'settings' && (
          <div className="bg-white border border-[#E9E7E2] p-6 sm:p-8 max-w-2xl">
            <h2 className="font-serif text-2xl mb-5">Platform Content & Contact Details</h2>
            <form onSubmit={handleSaveSiteSettings} className="space-y-4">
              <div>
                <label className="block text-xs text-[#525252] mb-1">Hero Headline</label>
                <input type="text" value={heroHeading} onChange={(e) => setHeroHeading(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#525252] mb-1">Hero Subtitle</label>
                <textarea rows={2} value={heroSubheading} onChange={(e) => setHeroSubheading(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#525252] mb-1">Brand Tagline</label>
                <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Advisory Email</label>
                  <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#525252] mb-1">Telephone</label>
                  <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#525252] mb-1">WhatsApp Number</label>
                <input type="tel" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs text-[#525252] mb-1">Office Address</label>
                <input type="text" value={officeAddress} onChange={(e) => setOfficeAddress(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <button type="submit" className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em]">
                Save Website Content
              </button>
            </form>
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

      {importerOpen && <BulkPropertyImporter onClose={() => setImporterOpen(false)} />}
    </main>
  );
};
