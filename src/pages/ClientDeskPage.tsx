import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  Plus,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NationwideDirectorStrip } from '../components/NationwideDirectorStrip';
import {
  ALL_PROPERTY_CATEGORIES,
  PROPERTY_CATEGORY_GROUPS,
} from '../data/sampleData';
import {
  formatBudgetRange,
  formatINR,
  formatPropertyPricing,
  formatTimestamp,
  OFFICE_BRANCHES,
  RENT_BUDGET_STEPS,
  SALE_BUDGET_STEPS,
  scorePropertiesForRequirement,
} from '../lib/format';
import {
  CategoryGroup,
  ClientRequirement,
  ListingType,
  OfficeVisitor,
  OfficeVisitorStatus,
  RequirementStatus,
} from '../types';

const VISITOR_TYPES = [
  'Walk-In Client',
  'Scheduled Appointment',
  'Property Owner',
  'Broker / Channel Partner',
  'Corporate / NRI Investor',
  'Legal / Vendor',
];

const VISIT_PURPOSES = [
  'Buying Consultation',
  'Rental / Office Lease',
  'Sell / List Property',
  'Document Verification',
  'Negotiation / Closing',
  'General Advisory',
];

const TIMELINES = [
  'Immediate (0–15 Days)',
  'Within 30 Days',
  '1–3 Months',
  '3–6 Months',
  'Investment / Flexible',
];

const FINANCING_MODES = [
  'Self-Funded',
  'Home Loan Pre-Approved',
  'Home Loan Required',
  'Corporate Lease Approval',
  'NRI / Institutional Mandate',
];

const SOURCE_CHANNELS = [
  'Website',
  'Office Walk-In',
  'Phone Call',
  'WhatsApp',
  'Channel Partner',
];

interface ClientDeskPageProps {
  defaultTab?: 'requirements' | 'visitors';
}

export const ClientDeskPage: React.FC<ClientDeskPageProps> = ({
  defaultTab = 'requirements',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    firebaseUser,
    userProfile,
    isAdmin,
    isAgent,
    publicProperties: properties,
    cities,
    agents,
    publicRequirements,
    officeDeskFeed,
    userRequirements,
    userOfficeVisits,
    allRequirements,
    allOfficeVisitors,
    signInWithGoogle,
    submitClientRequirement,
    updateClientRequirement,
    logOfficeVisitor,
    updateOfficeVisitorStatus,
  } = useApp();

  const initialTabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'requirements' | 'visitors'>(
    initialTabParam === 'visitors' || defaultTab === 'visitors' ? 'visitors' : 'requirements'
  );

  // Requirement filters & view mode
  const [reqCityFilter, setReqCityFilter] = useState('');
  const [reqModeFilter, setReqModeFilter] = useState<'all' | 'buy' | 'rent'>('all');
  const [reqSearch, setReqSearch] = useState('');
  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [staffViewPrivateReqs, setStaffViewPrivateReqs] = useState(true);

  // Post Requirement Form state
  const [reqListingType, setReqListingType] = useState<ListingType>('buy');
  const [reqCity, setReqCity] = useState('Indore');
  const [reqLocalities, setReqLocalities] = useState('');
  const [reqCategoryGroup, setReqCategoryGroup] = useState<CategoryGroup>('Residential');
  const [reqCategory, setReqCategory] = useState('3 BHK Apartments');
  const [reqMinBudget, setReqMinBudget] = useState('5000000');
  const [reqMaxBudget, setReqMaxBudget] = useState('25000000');
  const [reqMinArea, setReqMinArea] = useState('');
  const [reqBedrooms, setReqBedrooms] = useState('3');
  const [reqTimeline, setReqTimeline] = useState('Within 30 Days');
  const [reqFinancing, setReqFinancing] = useState('Home Loan Pre-Approved');
  const [reqSource, setReqSource] = useState('Website');
  const [reqClientName, setReqClientName] = useState('');
  const [reqClientPhone, setReqClientPhone] = useState('');
  const [reqClientEmail, setReqClientEmail] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [reqPublish, setReqPublish] = useState(true);
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);
  const [reqSuccessCode, setReqSuccessCode] = useState<string | null>(null);

  // Office Visitor Form state
  const [visBranch, setVisBranch] = useState<string>(OFFICE_BRANCHES[0]);
  const [visName, setVisName] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visEmail, setVisEmail] = useState('');
  const [visCompany, setVisCompany] = useState('');
  const [visType, setVisType] = useState('Walk-In Client');
  const [visPurpose, setVisPurpose] = useState('Buying Consultation');
  const [visPrefCity, setVisPrefCity] = useState('Indore');
  const [visBudget, setVisBudget] = useState('');
  const [visSummary, setVisSummary] = useState('');
  const [visHostId, setVisHostId] = useState('');
  const [visDate, setVisDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [visTime, setVisTime] = useState('11:30 AM');
  const [visInitialStatus, setVisInitialStatus] = useState<OfficeVisitorStatus>('Checked In');
  const [submittingVis, setSubmittingVis] = useState(false);
  const [visError, setVisError] = useState<string | null>(null);
  const [visSuccessCode, setVisSuccessCode] = useState<string | null>(null);

  // Visitor Desk Filters
  const [visBranchFilter, setVisBranchFilter] = useState('');
  const [visStatusFilter, setVisStatusFilter] = useState('');
  const [convertingVisitorId, setConvertingVisitorId] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setReqClientName((prev) => prev || userProfile.name || '');
      setReqClientEmail((prev) => prev || userProfile.email || '');
      setReqClientPhone((prev) => prev || userProfile.phone || '');
      setVisName((prev) => prev || userProfile.name || '');
      setVisEmail((prev) => prev || userProfile.email || '');
      setVisPhone((prev) => prev || userProfile.phone || '');
    } else if (firebaseUser) {
      setReqClientName((prev) => prev || firebaseUser.displayName || '');
      setReqClientEmail((prev) => prev || firebaseUser.email || '');
      setVisName((prev) => prev || firebaseUser.displayName || '');
      setVisEmail((prev) => prev || firebaseUser.email || '');
    }
  }, [userProfile, firebaseUser]);

  const budgetSteps = reqListingType === 'rent' ? RENT_BUDGET_STEPS : SALE_BUDGET_STEPS;

  const liveFormMatches = useMemo(() => {
    const isPlot = reqCategory.toLowerCase().includes('plot') || reqCategory.toLowerCase().includes('land');
    return scorePropertiesForRequirement(
      {
        listingType: reqListingType,
        city: reqCity,
        localities: reqLocalities,
        categoryGroup: reqCategoryGroup,
        category: reqCategory,
        minBudgetInr: Number(reqMinBudget) || 0,
        maxBudgetInr: Number(reqMaxBudget) || 0,
        minAreaSqFt: Number(reqMinArea) || 0,
        bedrooms: reqCategoryGroup === 'Residential' && !isPlot ? Number(reqBedrooms) || 0 : 0,
      },
      properties
    );
  }, [
    reqListingType,
    reqCity,
    reqLocalities,
    reqCategoryGroup,
    reqCategory,
    reqMinBudget,
    reqMaxBudget,
    reqMinArea,
    reqBedrooms,
    properties,
  ]);

  const agentsById = useMemo(() => {
    const map = new Map<string, (typeof agents)[number]>();
    for (const a of agents) {
      map.set(a.id, a);
    }
    return map;
  }, [agents]);

  const handleReqModeSwitch = (mode: ListingType) => {
    setReqListingType(mode);
    if (mode === 'rent') {
      setReqMinBudget('25000');
      setReqMaxBudget('500000');
    } else {
      setReqMinBudget('5000000');
      setReqMaxBudget('25000000');
    }
  };

  const syncBedroomsForCategory = (cat: string) => {
    const m = cat.match(/^(\d)\s*BHK/i);
    if (m) {
      setReqBedrooms(m[1]);
    } else if (cat.toLowerCase().includes('plot') || cat.toLowerCase().includes('land')) {
      setReqBedrooms('0');
    } else if (cat.toLowerCase().includes('villa') || cat.toLowerCase().includes('bungalow')) {
      setReqBedrooms('4');
    }
  };

  const handleCategoryGroupChange = (group: CategoryGroup) => {
    setReqCategoryGroup(group);
    const list = PROPERTY_CATEGORY_GROUPS[group];
    if (list && list.length > 0) {
      setReqCategory(list[0]);
      syncBedroomsForCategory(list[0]);
    }
    if (group !== 'Residential') {
      setReqBedrooms('0');
    }
  };

  const handleCategoryChange = (cat: string) => {
    setReqCategory(cat);
    syncBedroomsForCategory(cat);
  };

  const handleSubmitRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    setReqSuccessCode(null);
    if (!firebaseUser) {
      setReqError('Please sign in with Google above to publish your live requirement.');
      return;
    }
    const isPlot = reqCategory.toLowerCase().includes('plot') || reqCategory.toLowerCase().includes('land');
    setSubmittingReq(true);
    try {
      const created = await submitClientRequirement({
        clientName: reqClientName.trim(),
        clientPhone: reqClientPhone.trim(),
        clientEmail: reqClientEmail.trim(),
        listingType: reqListingType,
        city: reqCity,
        localities: reqLocalities.trim() || `${reqCity} Prime Corridors`,
        categoryGroup: reqCategoryGroup,
        category: reqCategory,
        minBudgetInr: Number(reqMinBudget) || 0,
        maxBudgetInr: Number(reqMaxBudget) || 0,
        minAreaSqFt: Number(reqMinArea) || 0,
        bedrooms: reqCategoryGroup === 'Residential' && !isPlot ? Number(reqBedrooms) || 0 : 0,
        timeline: reqTimeline,
        financingMode: reqFinancing,
        sourceChannel: isAgent || isAdmin ? reqSource : 'Website',
        notes: reqNotes.trim(),
        publishToBoard: reqPublish,
      });
      setReqSuccessCode(created.referenceCode);
      setExpandedMatchId(created.id);
      setReqNotes('');
    } catch (err) {
      setReqError(err instanceof Error ? err.message : 'Unable to submit requirement.');
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleSubmitVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    setVisError(null);
    setVisSuccessCode(null);
    if (!firebaseUser) {
      setVisError('Please sign in with Google above to register an office visit.');
      return;
    }
    setSubmittingVis(true);
    try {
      const chosenAgent = agents.find((a) => a.id === visHostId);
      const created = await logOfficeVisitor({
        officeBranch: visBranch,
        visitorName: visName.trim(),
        visitorPhone: visPhone.trim(),
        visitorEmail: visEmail.trim(),
        companyName: visCompany.trim(),
        visitorType: visType,
        visitPurpose: visPurpose,
        preferredCity: visPrefCity,
        budgetSummary: visBudget.trim() || 'To be discussed at desk',
        requirementSummary: visSummary.trim(),
        hostAgentUid: chosenAgent?.uid || '',
        hostAgentName: chosenAgent?.name || 'AURELIA Reception Desk',
        scheduledDate: visDate,
        scheduledTime: visTime,
        status: isAdmin || isAgent ? visInitialStatus : 'Scheduled',
      });
      setVisSuccessCode(created.referenceCode);
      setVisCompany('');
      setVisBudget('');
      setVisSummary('');
      if (isAdmin || isAgent) {
        setVisName('');
        setVisPhone('');
        setVisEmail('');
      }
    } catch (err) {
      setVisError(err instanceof Error ? err.message : 'Unable to register office visit.');
    } finally {
      setSubmittingVis(false);
    }
  };

  const handleConvertVisitorToRequirement = async (visitor: OfficeVisitor) => {
    setConvertingVisitorId(visitor.id);
    try {
      const isRent = visitor.visitPurpose.toLowerCase().includes('rent') || visitor.visitPurpose.toLowerCase().includes('lease');
      const created = await submitClientRequirement({
        clientName: visitor.visitorName,
        clientPhone: visitor.visitorPhone,
        clientEmail: visitor.visitorEmail || 'walkin@aureliaestates.in',
        listingType: isRent ? 'rent' : 'buy',
        city: visitor.preferredCity || 'Indore',
        localities: visitor.officeBranch.split('—')[1]?.trim() || 'Prime Corridor',
        categoryGroup: isRent ? 'Commercial' : 'Residential',
        category: isRent ? 'Office Spaces' : '3 BHK Apartments',
        minBudgetInr: isRent ? 50000 : 7500000,
        maxBudgetInr: isRent ? 250000 : 30000000,
        minAreaSqFt: 1500,
        bedrooms: isRent ? 0 : 3,
        timeline: 'Within 30 Days',
        financingMode: 'To be confirmed',
        sourceChannel: 'Office Walk-In',
        notes: `Converted from Office Visitor ${visitor.referenceCode} (${visitor.officeBranch}). Budget note: ${visitor.budgetSummary}. ${visitor.requirementSummary}`,
        publishToBoard: true,
        assignedAgentUid: visitor.hostAgentUid,
        assignedAgentName: visitor.hostAgentName,
      });
      await updateOfficeVisitorStatus(visitor.id, visitor.status, {
        linkedRequirementId: created.id,
      });
    } finally {
      setConvertingVisitorId(null);
    }
  };

  // Filtered lists
  const visibleStaffRequirements = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    return allRequirements.filter((r) => {
      if (reqModeFilter !== 'all' && r.listingType !== reqModeFilter) return false;
      if (reqCityFilter && r.city.toLowerCase() !== reqCityFilter.toLowerCase()) return false;
      if (q) {
        const hay = `${r.referenceCode} ${r.clientName} ${r.city} ${r.localities} ${r.category} ${r.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRequirements, reqModeFilter, reqCityFilter, reqSearch]);

  const visiblePublicRequirements = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    return publicRequirements.filter((r) => {
      if (reqModeFilter !== 'all' && r.listingType !== reqModeFilter) return false;
      if (reqCityFilter && r.city.toLowerCase() !== reqCityFilter.toLowerCase()) return false;
      if (q) {
        const hay = `${r.referenceCode} ${r.city} ${r.localities} ${r.category} ${r.summary}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [publicRequirements, reqModeFilter, reqCityFilter, reqSearch]);

  const activeInOfficeCount = useMemo(() => {
    const list = isAdmin || isAgent ? allOfficeVisitors : officeDeskFeed;
    return list.filter((v) => v.status === 'Checked In' || v.status === 'In Meeting').length;
  }, [isAdmin, isAgent, allOfficeVisitors, officeDeskFeed]);

  const scheduledOfficeCount = useMemo(() => {
    const list = isAdmin || isAgent ? allOfficeVisitors : officeDeskFeed;
    return list.filter((v) => v.status === 'Scheduled').length;
  }, [isAdmin, isAgent, allOfficeVisitors, officeDeskFeed]);

  const filteredStaffVisitors = useMemo(() => {
    return allOfficeVisitors.filter((v) => {
      if (visBranchFilter && v.officeBranch !== visBranchFilter) return false;
      if (visStatusFilter && v.status !== visStatusFilter) return false;
      return true;
    });
  }, [allOfficeVisitors, visBranchFilter, visStatusFilter]);

  const filteredPublicDesk = useMemo(() => {
    return officeDeskFeed.filter((v) => {
      if (visBranchFilter && v.officeBranch !== visBranchFilter) return false;
      if (visStatusFilter && v.status !== visStatusFilter) return false;
      return true;
    });
  }, [officeDeskFeed, visBranchFilter, visStatusFilter]);

  const switchTab = (tab: 'requirements' | 'visitors') => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const renderRequirementStatusBadge = (status: RequirementStatus) => {
    const tone =
      status === 'Closed'
        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
        : status === 'Negotiation' || status === 'Site Visit Planned'
          ? 'bg-amber-50 text-amber-900 border-amber-200'
          : status === 'On Hold'
            ? 'bg-neutral-100 text-neutral-600 border-neutral-200'
            : 'bg-[#F8F6F1] text-[#171717] border-[#C6A66B]/60';
    return (
      <span className={`px-2.5 py-1 text-[11px] font-mono uppercase tracking-[0.1em] border ${tone}`}>
        {status}
      </span>
    );
  };

  const renderVisitorStatusBadge = (status: OfficeVisitorStatus) => {
    const tone =
      status === 'Checked In'
        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
        : status === 'In Meeting'
          ? 'bg-amber-50 text-amber-900 border-amber-300'
          : status === 'Completed'
            ? 'bg-neutral-100 text-neutral-700 border-neutral-300'
            : status === 'Cancelled' || status === 'No Show'
              ? 'bg-red-50 text-red-700 border-red-200'
              : 'bg-[#F8F6F1] text-[#171717] border-[#C6A66B]/60';
    return (
      <span className={`px-2.5 py-1 text-[11px] font-mono uppercase tracking-[0.1em] border ${tone}`}>
        {status}
      </span>
    );
  };

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717] pb-20">
      {/* Dark Architectural Operations Header */}
      <section className="bg-[#171717] text-[#F8F6F1] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#C6A66B]">
                AURELIA ESTATES · Live Client & Reception Operations
              </p>
              <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-normal leading-tight">
                Real-Time Client Requirements & Office Visitors Desk
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#F8F6F1]/75 leading-relaxed">
                Every buyer requirement and office visitor shown below is synced live from Firestore in real time—with zero synthetic filler records, automatic property matching, and privacy-safe public display.
              </p>
            </div>

            {/* Live KPI Strip */}
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="border border-white/15 bg-white/5 px-4 py-3">
                <p className="font-mono text-2xl text-[#C6A66B] tabular-nums">
                  {isAdmin || isAgent ? allRequirements.length : publicRequirements.length}
                </p>
                <p className="text-[11px] text-[#F8F6F1]/70 mt-0.5">Live Requirements</p>
              </div>
              <div className="border border-white/15 bg-white/5 px-4 py-3">
                <p className="font-mono text-2xl text-emerald-400 tabular-nums">
                  {activeInOfficeCount}
                </p>
                <p className="text-[11px] text-[#F8F6F1]/70 mt-0.5">In Office Now</p>
              </div>
              <div className="border border-white/15 bg-white/5 px-4 py-3">
                <p className="font-mono text-2xl text-[#F8F6F1] tabular-nums">
                  {scheduledOfficeCount}
                </p>
                <p className="text-[11px] text-[#F8F6F1]/70 mt-0.5">Scheduled Visits</p>
              </div>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="mt-8 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => switchTab('requirements')}
              className={`px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 border transition-colors ${
                activeTab === 'requirements'
                  ? 'bg-[#C6A66B] text-[#171717] border-[#C6A66B]'
                  : 'bg-transparent text-[#F8F6F1] border-white/20 hover:border-[#C6A66B]'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>
                Client Requirements ({isAdmin || isAgent ? allRequirements.length : publicRequirements.length})
              </span>
            </button>
            <button
              type="button"
              onClick={() => switchTab('visitors')}
              className={`px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 border transition-colors ${
                activeTab === 'visitors'
                  ? 'bg-[#C6A66B] text-[#171717] border-[#C6A66B]'
                  : 'bg-transparent text-[#F8F6F1] border-white/20 hover:border-[#C6A66B]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>
                Office Visitors Desk ({isAdmin || isAgent ? allOfficeVisitors.length : officeDeskFeed.length})
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10 space-y-8">
        <NationwideDirectorStrip
          contextLabel="Client Requirements, Enquiries & Office Desk"
          compact
        />
        {activeTab === 'requirements' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: POST LIVE CLIENT REQUIREMENT FORM */}
            <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                  {isAdmin || isAgent ? 'Advisor / Desk Intake' : 'Buyer & Tenant Brief'}
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-normal">
                  {isAdmin || isAgent ? 'Log Client Requirement' : 'Post Your Property Requirement'}
                </h2>
                <p className="mt-1 text-xs text-[#5C5C5C]">
                  Saves directly to Firestore in real time and matches against verified properties across 12 Indian cities.
                </p>
              </div>

              {!firebaseUser && (
                <div className="p-4 bg-[#F8F6F1] border border-[#C6A66B]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#3A3A3A]">
                    Sign in to publish and track your real-time requirement.
                  </p>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium whitespace-nowrap"
                  >
                    Continue with Google
                  </button>
                </div>
              )}

              {reqSuccessCode && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                  <span>
                    Requirement <strong className="font-mono">{reqSuccessCode}</strong> is now live in the database.
                  </span>
                </div>
              )}

              {reqError && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
                  {reqError}
                </div>
              )}

              <form onSubmit={handleSubmitRequirement} className="space-y-4">
                <div className="inline-flex border border-[#171717] w-full">
                  <button
                    type="button"
                    onClick={() => handleReqModeSwitch('buy')}
                    className={`flex-1 py-2 text-xs font-semibold uppercase tracking-[0.14em] ${
                      reqListingType === 'buy'
                        ? 'bg-[#171717] text-[#F8F6F1]'
                        : 'bg-white text-[#171717]'
                    }`}
                  >
                    Want to Buy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReqModeSwitch('rent')}
                    className={`flex-1 py-2 text-xs font-semibold uppercase tracking-[0.14em] ${
                      reqListingType === 'rent'
                        ? 'bg-[#171717] text-[#F8F6F1]'
                        : 'bg-white text-[#171717]'
                    }`}
                  >
                    Want to Rent / Lease
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">City *</label>
                    <select
                      value={reqCity}
                      onChange={(e) => setReqCity(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {cities.map((c) => (
                        <option key={c.slug} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Preferred Localities *
                    </label>
                    <input
                      required
                      type="text"
                      value={reqLocalities}
                      onChange={(e) => setReqLocalities(e.target.value)}
                      placeholder="e.g. Vijay Nagar, Super Corridor, BKC..."
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">Segment</label>
                    <select
                      value={reqCategoryGroup}
                      onChange={(e) => handleCategoryGroupChange(e.target.value as CategoryGroup)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      <option value="Residential">Residential</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Investment">Investment</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Property Type *
                    </label>
                    <select
                      value={reqCategory}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {(PROPERTY_CATEGORY_GROUPS[reqCategoryGroup] || ALL_PROPERTY_CATEGORIES).map(
                        (cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      {reqListingType === 'rent' ? 'Min Rent / Mo' : 'Min Budget'}
                    </label>
                    <select
                      value={reqMinBudget}
                      onChange={(e) => setReqMinBudget(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                    >
                      <option value="0">Any</option>
                      {budgetSteps.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      {reqListingType === 'rent' ? 'Max Rent / Mo' : 'Max Budget'}
                    </label>
                    <select
                      value={reqMaxBudget}
                      onChange={(e) => setReqMaxBudget(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                    >
                      <option value="0">Any / Flexible</option>
                      {budgetSteps.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Min Area (sq. ft.)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={reqMinArea}
                      onChange={(e) => setReqMinArea(e.target.value)}
                      placeholder="Flexible"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                    />
                  </div>
                  {reqCategoryGroup === 'Residential' ? (
                    <div>
                      <label className="block text-xs font-medium text-[#525252] mb-1">
                        Bedrooms (BHK)
                      </label>
                      <select
                        value={reqBedrooms}
                        onChange={(e) => setReqBedrooms(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      >
                        <option value="0">Any Configuration</option>
                        <option value="1">1+ BHK</option>
                        <option value="2">2+ BHK</option>
                        <option value="3">3+ BHK</option>
                        <option value="4">4+ BHK</option>
                        <option value="5">5+ BHK</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-medium text-[#525252] mb-1">
                        Move-In Timeline
                      </label>
                      <select
                        value={reqTimeline}
                        onChange={(e) => setReqTimeline(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      >
                        {TIMELINES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">Timeline</label>
                    <select
                      value={reqTimeline}
                      onChange={(e) => setReqTimeline(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {TIMELINES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Funding / Lease Mode
                    </label>
                    <select
                      value={reqFinancing}
                      onChange={(e) => setReqFinancing(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {FINANCING_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(isAdmin || isAgent) && (
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Lead Source Channel
                    </label>
                    <select
                      value={reqSource}
                      onChange={(e) => setReqSource(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {SOURCE_CHANNELS.map((ch) => (
                        <option key={ch} value={ch}>
                          {ch}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="pt-2 border-t border-[#E9E7E2] space-y-3">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#A6864C]">
                    Contact Details (Private — Visible Only to You & Assigned Advisor)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      required
                      type="text"
                      value={reqClientName}
                      onChange={(e) => setReqClientName(e.target.value)}
                      placeholder="Client Full Name *"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                    <input
                      required
                      type="tel"
                      value={reqClientPhone}
                      onChange={(e) => setReqClientPhone(e.target.value)}
                      placeholder="Phone / WhatsApp *"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <input
                    required
                    type="email"
                    value={reqClientEmail}
                    onChange={(e) => setReqClientEmail(e.target.value)}
                    placeholder="Email Address *"
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    Specific Preferences (Vastu, Facing, Furnishing, Parking, etc.)
                  </label>
                  <textarea
                    rows={3}
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    placeholder="e.g. East-facing, minimum 2 covered car parks, Grade-A IT park near Metro..."
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#525252] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reqPublish}
                    onChange={(e) => setReqPublish(e.target.checked)}
                    className="mt-0.5 accent-[#171717]"
                  />
                  <span>
                    Show anonymized requirement on the Live Client Demand Board (your name, phone, and email are never shown publicly).
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submittingReq || !firebaseUser}
                  className="w-full py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#2b2b2b] disabled:opacity-45 inline-flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4 text-[#C6A66B]" />
                  {submittingReq ? 'Publishing Live...' : 'Publish Client Requirement'}
                </button>
              </form>
            </div>

            {/* RIGHT: INSTANT MATCHED PROPERTIES + LIVE CLIENT REQUIREMENTS FEED */}
            <div className="lg:col-span-7 space-y-5">
              {/* LIVE INSTANT PROPERTY FINDER FOR THE ACTIVE REQUIREMENT */}
              <section className="bg-[#171717] text-[#F8F6F1] border border-[#C6A66B]/40 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#C6A66B] inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      {reqSuccessCode
                        ? `Matched Inventory for Requirement ${reqSuccessCode}`
                        : 'Live Property Matcher'}
                    </p>
                    <h2 className="mt-1 font-serif text-2xl font-normal">
                      {liveFormMatches.length}{' '}
                      {liveFormMatches.length === 1 ? 'Property' : 'Properties'} Found for{' '}
                      {reqCategory} in {reqCity}
                    </h2>
                    <p className="mt-0.5 text-xs text-[#F8F6F1]/70">
                      Automatically ranked by city, buy/rent mode, category, locality, budget, and area as you enter your requirement.
                    </p>
                  </div>
                  <Link
                    to={`/${reqListingType}?city=${encodeURIComponent(reqCity)}&categoryGroup=${encodeURIComponent(reqCategoryGroup)}`}
                    className="px-3.5 py-2 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#d6b87e] inline-flex items-center gap-1.5 shrink-0"
                  >
                    Open Marketplace
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {liveFormMatches.length === 0 ? (
                  <div className="p-4 border border-white/15 bg-white/5 text-xs text-[#F8F6F1]/80">
                    No properties match this exact combination yet. Publish your requirement on the left and our regional brokers will source off-market options.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {liveFormMatches.slice(0, 5).map(({ property: p, matchTier, reasons }) => {
                      const pr = formatPropertyPricing(p);
                      const broker = agentsById.get(p.agentId);
                      return (
                        <Link
                          key={p.id}
                          to={`/property/${p.id}`}
                          className="block p-3.5 bg-white/5 border border-white/15 hover:border-[#C6A66B] transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span
                                  className={`px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] ${
                                    matchTier === 'Exact Match'
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                                      : matchTier === 'Close Match'
                                        ? 'bg-[#C6A66B]/20 text-[#C6A66B] border border-[#C6A66B]/40'
                                        : 'bg-white/10 text-[#F8F6F1]/75 border border-white/15'
                                  }`}
                                >
                                  {matchTier}
                                </span>
                                {reasons.map((r) => (
                                  <span
                                    key={r}
                                    className="px-1.5 py-0.5 bg-white/10 text-[10px] text-[#F8F6F1]/80"
                                  >
                                    {r}
                                  </span>
                                ))}
                              </div>
                              <p className="font-serif text-lg text-[#F8F6F1] leading-snug">
                                {p.title}
                              </p>
                              <p className="text-xs text-[#F8F6F1]/70 mt-0.5">
                                {p.locality}, {p.city} · {p.category}
                                {broker ? ` · Broker: ${broker.brokerageFirm || broker.name}` : ''}
                              </p>
                            </div>
                            <div className="text-left sm:text-right shrink-0">
                              <p className="font-mono text-sm font-semibold text-[#C6A66B] tabular-nums">
                                {pr.primary}
                              </p>
                              {p.originalPriceInr && p.originalPriceInr > 0 && (
                                <p className="font-mono text-[10px] text-[#F8F6F1]/60 tabular-nums">
                                  Orig: {formatINR(p.originalPriceInr, p.listingType)}
                                </p>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Filter Bar */}
              <div className="bg-white border border-[#E9E7E2] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={reqSearch}
                    onChange={(e) => setReqSearch(e.target.value)}
                    placeholder="Search reference code, locality, category..."
                    className="w-full pl-8 pr-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={reqCityFilter}
                    onChange={(e) => setReqCityFilter(e.target.value)}
                    className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                  >
                    <option value="">All {cities.length} Cities</option>
                    {cities.map((c) => (
                      <option key={c.slug} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={reqModeFilter}
                    onChange={(e) => setReqModeFilter(e.target.value as 'all' | 'buy' | 'rent')}
                    className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                  >
                    <option value="all">Buy & Rent</option>
                    <option value="buy">Buy Only</option>
                    <option value="rent">Rent Only</option>
                  </select>
                  {(isAdmin || isAgent) && (
                    <button
                      type="button"
                      onClick={() => setStaffViewPrivateReqs((v) => !v)}
                      className="px-3 py-2 border border-[#171717] text-xs font-medium bg-[#171717] text-[#F8F6F1]"
                    >
                      {staffViewPrivateReqs ? 'Showing Full Staff View' : 'Showing Public Board'}
                    </button>
                  )}
                </div>
              </div>

              {/* Signed-In Client's Own Requirements (with instant matched properties) */}
              {firebaseUser && !isAdmin && !isAgent && userRequirements.length > 0 && (
                <div className="bg-white border border-[#C6A66B]/60 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C] font-semibold">
                      Your Submitted Requirements ({userRequirements.length})
                    </p>
                    <Link to="/account" className="text-xs text-[#171717] underline">
                      Manage in Account
                    </Link>
                  </div>
                  <div className="divide-y divide-[#E9E7E2]">
                    {userRequirements.map((req) => {
                      const scored = scorePropertiesForRequirement(req, properties);
                      const isExpanded = expandedMatchId === req.id;
                      return (
                        <div key={req.id} className="py-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="font-mono text-xs text-[#A6864C]">
                                {req.referenceCode} · {req.listingType.toUpperCase()} · {req.city}
                              </p>
                              <p className="font-serif text-lg">
                                {req.category} — {req.localities}
                              </p>
                              <p className="text-xs text-[#5C5C5C]">
                                Budget: {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)} · Advisor: {req.assignedAgentName}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setExpandedMatchId(isExpanded ? null : req.id)}
                                className="px-3 py-1.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium inline-flex items-center gap-1"
                              >
                                <Sparkles className="w-3 h-3 text-[#C6A66B]" />
                                {isExpanded ? 'Hide Matches' : `${scored.length} Matches`}
                              </button>
                              {renderRequirementStatusBadge(req.status)}
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="space-y-2 pt-2 border-t border-[#E9E7E2]">
                              {scored.slice(0, 5).map(({ property: p, matchTier, reasons }) => {
                                const pr = formatPropertyPricing(p);
                                return (
                                  <Link
                                    key={p.id}
                                    to={`/property/${p.id}`}
                                    className="p-3 bg-[#F8F6F1] border border-[#E9E7E2] hover:border-[#171717] flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div>
                                      <p className="font-mono text-[10px] text-[#A6864C] uppercase">
                                        {matchTier} · {reasons.join(' · ')}
                                      </p>
                                      <p className="font-medium text-[#171717] mt-0.5">{p.title}</p>
                                      <p className="text-[#5C5C5C]">
                                        {p.locality}, {p.city} · {p.category}
                                      </p>
                                    </div>
                                    <span className="font-mono font-semibold text-[#171717] shrink-0">
                                      {pr.primary}
                                    </span>
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Live Requirements List (Full Staff View OR Zero-PII Public Demand Board) */}
              {(isAdmin || isAgent) && staffViewPrivateReqs ? (
                <div className="space-y-4">
                  {visibleStaffRequirements.length === 0 ? (
                    <div className="bg-white border border-[#E9E7E2] p-12 text-center space-y-2">
                      <ClipboardList className="w-8 h-8 text-[#C6A66B] mx-auto" />
                      <p className="font-serif text-2xl">No client requirements recorded yet</p>
                      <p className="text-sm text-[#5C5C5C] max-w-md mx-auto">
                        Log a walk-in, phone, or website requirement using the form on the left and it will appear here in real time with automatic property matching.
                      </p>
                    </div>
                  ) : (
                    visibleStaffRequirements.map((req: ClientRequirement) => {
                      const matches = scorePropertiesForRequirement(req, properties);
                      const isExpanded = expandedMatchId === req.id;
                      return (
                        <article
                          key={req.id}
                          className="bg-white border border-[#E9E7E2] p-5 sm:p-6 space-y-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-mono text-xs text-[#A6864C]">
                                {req.referenceCode} · {req.listingType === 'buy' ? 'BUY' : 'RENT'} ·{' '}
                                {req.sourceChannel} · {formatTimestamp(req.createdAt)}
                              </p>
                              <h3 className="mt-1 font-serif text-2xl font-normal">
                                {req.category} in {req.localities}, {req.city}
                              </h3>
                              <p className="mt-1 text-xs text-[#525252] flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="font-semibold text-[#171717]">{req.clientName}</span>
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="w-3 h-3 text-[#A6864C]" />
                                  {req.clientPhone || 'No phone'}
                                </span>
                                <span>{req.clientEmail}</span>
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <select
                                value={req.status}
                                onChange={(e) =>
                                  void updateClientRequirement(req.id, {
                                    status: e.target.value as RequirementStatus,
                                  })
                                }
                                className="px-3 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-medium"
                              >
                                <option value="New">New</option>
                                <option value="Shortlisting">Shortlisting</option>
                                <option value="Site Visit Planned">Site Visit Planned</option>
                                <option value="Negotiation">Negotiation</option>
                                <option value="Closed">Closed</option>
                                <option value="On Hold">On Hold</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E9E7E2] text-xs">
                            <div>
                              <p className="text-[#737373]">Budget Range</p>
                              <p className="font-semibold mt-0.5 tabular-nums">
                                {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[#737373]">Min Area / Config</p>
                              <p className="font-semibold mt-0.5 tabular-nums">
                                {req.bedrooms > 0 ? `${req.bedrooms} BHK · ` : ''}
                                {req.minAreaSqFt > 0 ? `${req.minAreaSqFt.toLocaleString('en-IN')} sq.ft` : 'Flexible'}
                              </p>
                            </div>
                            <div>
                              <p className="text-[#737373]">Timeline</p>
                              <p className="font-semibold mt-0.5">{req.timeline}</p>
                            </div>
                            <div>
                              <p className="text-[#737373]">Financing</p>
                              <p className="font-semibold mt-0.5">{req.financingMode}</p>
                            </div>
                          </div>

                          {req.notes && (
                            <p className="text-xs text-[#3A3A3A] bg-[#F8F6F1] p-3 border border-[#E9E7E2]">
                              {req.notes}
                            </p>
                          )}

                          <div className="pt-3 border-t border-[#E9E7E2] flex flex-wrap items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => setExpandedMatchId(isExpanded ? null : req.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A6864C] hover:underline"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              {isExpanded
                                ? 'Hide Matched Properties'
                                : `View ${matches.length} Matching Properties in Catalog`}
                            </button>
                            <span className="text-[11px] font-mono text-[#737373]">
                              {req.publishToBoard ? 'Listed on Demand Board' : 'Private Desk Only'}
                            </span>
                          </div>

                          {isExpanded && (
                            <div className="pt-3 border-t border-[#E9E7E2] space-y-2">
                              {matches.length === 0 ? (
                                <p className="text-xs text-[#5C5C5C]">
                                  No exact catalog matches in {req.city} yet — consider sourcing off-market inventory or importing listings.
                                </p>
                              ) : (
                                matches.slice(0, 6).map(({ property: p, matchTier, reasons }) => {
                                  const pr = formatPropertyPricing(p);
                                  return (
                                    <Link
                                      key={p.id}
                                      to={`/property/${p.id}`}
                                      className="p-3 bg-[#F8F6F1] border border-[#E9E7E2] hover:border-[#171717] flex items-center justify-between gap-3 text-xs"
                                    >
                                      <div>
                                        <p className="font-mono text-[10px] uppercase text-[#A6864C]">
                                          {matchTier} · {reasons.join(' · ')}
                                        </p>
                                        <p className="font-medium text-[#171717] mt-0.5">{p.title}</p>
                                        <p className="text-[#5C5C5C]">
                                          {p.locality}, {p.city} · {p.category}
                                        </p>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <span className="font-mono font-semibold text-[#171717]">
                                          {pr.primary}
                                        </span>
                                        {p.originalPriceInr && p.originalPriceInr > 0 && (
                                          <p className="font-mono text-[10px] text-[#737373]">
                                            Orig: {formatINR(p.originalPriceInr, p.listingType)}
                                          </p>
                                        )}
                                      </div>
                                    </Link>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {visiblePublicRequirements.length === 0 ? (
                    <div className="bg-white border border-[#E9E7E2] p-12 text-center space-y-2">
                      <ClipboardList className="w-8 h-8 text-[#C6A66B] mx-auto" />
                      <p className="font-serif text-2xl">No live client requirements posted yet</p>
                      <p className="text-sm text-[#5C5C5C] max-w-md mx-auto">
                        Submit a real requirement using the form on the left. Once submitted, it appears here immediately with live property matching.
                      </p>
                    </div>
                  ) : (
                    visiblePublicRequirements.map((req) => {
                      const matches = scorePropertiesForRequirement(req, properties);
                      const isExpanded = expandedMatchId === req.id;
                      return (
                        <article
                          key={req.id}
                          className="bg-white border border-[#E9E7E2] p-5 sm:p-6 space-y-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <p className="font-mono text-xs text-[#A6864C]">
                                {req.referenceCode} · {req.listingType === 'buy' ? 'BUYER' : 'TENANT'} ·{' '}
                                {req.city} · {formatTimestamp(req.createdAt)}
                              </p>
                              <h3 className="mt-1 font-serif text-2xl font-normal">
                                {req.category} — {req.localities}
                              </h3>
                              <p className="mt-1 text-xs text-[#5C5C5C]">{req.summary}</p>
                            </div>
                            {renderRequirementStatusBadge(req.status)}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#E9E7E2] text-xs">
                            <div>
                              <p className="text-[#737373]">Budget</p>
                              <p className="font-semibold mt-0.5 tabular-nums">
                                {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[#737373]">Min Area</p>
                              <p className="font-semibold mt-0.5 tabular-nums">
                                {req.minAreaSqFt > 0 ? `${req.minAreaSqFt.toLocaleString('en-IN')} sq.ft` : 'Flexible'}
                              </p>
                            </div>
                            <div>
                              <p className="text-[#737373]">Timeline</p>
                              <p className="font-semibold mt-0.5">{req.timeline}</p>
                            </div>
                            <div>
                              <p className="text-[#737373]">Channel</p>
                              <p className="font-semibold mt-0.5">{req.sourceChannel}</p>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-[#E9E7E2] flex flex-wrap items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => setExpandedMatchId(isExpanded ? null : req.id)}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A6864C] hover:underline"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              {isExpanded
                                ? 'Hide Matches'
                                : `${matches.length} Matching Properties in Catalog`}
                            </button>
                            <Link
                              to="/sell"
                              className="text-xs font-medium text-[#171717] hover:text-[#A6864C] inline-flex items-center gap-1"
                            >
                              Have a matching property? Pitch to Advisory <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>

                          {isExpanded && (
                            <div className="pt-3 border-t border-[#E9E7E2] space-y-2">
                              {matches.length === 0 ? (
                                <p className="text-xs text-[#5C5C5C]">
                                  Related options are sourced through our advisory desk — submit a property via Sell Property to connect with this requirement.
                                </p>
                              ) : (
                                matches.slice(0, 6).map(({ property: p, matchTier, reasons }) => {
                                  const pr = formatPropertyPricing(p);
                                  return (
                                    <Link
                                      key={p.id}
                                      to={`/property/${p.id}`}
                                      className="p-3 bg-[#F8F6F1] border border-[#E9E7E2] hover:border-[#171717] flex items-center justify-between gap-3 text-xs"
                                    >
                                      <div>
                                        <p className="font-mono text-[10px] uppercase text-[#A6864C]">
                                          {matchTier} · {reasons.join(' · ')}
                                        </p>
                                        <p className="font-medium text-[#171717] mt-0.5">{p.title}</p>
                                        <p className="text-[#5C5C5C]">
                                          {p.locality}, {p.city} · {p.category}
                                        </p>
                                      </div>
                                      <div className="text-right shrink-0">
                                        <span className="font-mono font-semibold">{pr.primary}</span>
                                        {p.originalPriceInr && p.originalPriceInr > 0 && (
                                          <p className="font-mono text-[10px] text-[#737373]">
                                            Orig: {formatINR(p.originalPriceInr, p.listingType)}
                                          </p>
                                        )}
                                      </div>
                                    </Link>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: REAL-TIME OFFICE VISITORS DESK */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: WALK-IN CHECK-IN / BOOK OFFICE VISIT FORM */}
            <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6 sm:p-7 space-y-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                  {isAdmin || isAgent ? 'Live Reception Register' : 'Regional Office Consultation'}
                </p>
                <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-normal">
                  {isAdmin || isAgent ? 'Check In Office Visitor' : 'Schedule an Office Visit'}
                </h2>
                <p className="mt-1 text-xs text-[#5C5C5C]">
                  {isAdmin || isAgent
                    ? 'Register walk-in clients, brokers, or property owners at any AURELIA ESTATES branch in real time.'
                    : 'Book an in-person consultation at our Indore Head Office or regional advisory desks.'}
                </p>
              </div>

              {!firebaseUser && (
                <div className="p-4 bg-[#F8F6F1] border border-[#C6A66B]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[#3A3A3A]">
                    Sign in to schedule or check in an office visit.
                  </p>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium whitespace-nowrap"
                  >
                    Continue with Google
                  </button>
                </div>
              )}

              {visSuccessCode && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                  <span>
                    Visitor Pass <strong className="font-mono">{visSuccessCode}</strong> logged live at reception.
                  </span>
                </div>
              )}

              {visError && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
                  {visError}
                </div>
              )}

              <form onSubmit={handleSubmitVisitor} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    Office Branch *
                  </label>
                  <select
                    value={visBranch}
                    onChange={(e) => setVisBranch(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  >
                    {OFFICE_BRANCHES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Visitor Full Name *
                    </label>
                    <input
                      required
                      type="text"
                      value={visName}
                      onChange={(e) => setVisName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Mobile / WhatsApp *
                    </label>
                    <input
                      required
                      type="tel"
                      value={visPhone}
                      onChange={(e) => setVisPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">Email</label>
                    <input
                      type="email"
                      value={visEmail}
                      onChange={(e) => setVisEmail(e.target.value)}
                      placeholder="visitor@company.com"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Company / Organization
                    </label>
                    <input
                      type="text"
                      value={visCompany}
                      onChange={(e) => setVisCompany(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Visitor Category
                    </label>
                    <select
                      value={visType}
                      onChange={(e) => setVisType(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {VISITOR_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Purpose of Visit
                    </label>
                    <select
                      value={visPurpose}
                      onChange={(e) => setVisPurpose(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {VISIT_PURPOSES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Target Property City
                    </label>
                    <select
                      value={visPrefCity}
                      onChange={(e) => setVisPrefCity(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      {cities.map((c) => (
                        <option key={c.slug} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Estimated Budget
                    </label>
                    <input
                      type="text"
                      value={visBudget}
                      onChange={(e) => setVisBudget(e.target.value)}
                      placeholder="e.g. ₹1.5 Cr or ₹80,000/mo"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">Visit Date *</label>
                    <input
                      required
                      type="date"
                      value={visDate}
                      onChange={(e) => setVisDate(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">Time Slot</label>
                    <select
                      value={visTime}
                      onChange={(e) => setVisTime(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      <option>10:00 AM</option>
                      <option>11:30 AM</option>
                      <option>01:00 PM</option>
                      <option>03:00 PM</option>
                      <option>04:30 PM</option>
                      <option>06:00 PM</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Host Advisor
                    </label>
                    <select
                      value={visHostId}
                      onChange={(e) => setVisHostId(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    >
                      <option value="">AURELIA Reception Desk</option>
                      {agents.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name} ({a.city})
                        </option>
                      ))}
                    </select>
                  </div>
                  {(isAdmin || isAgent) && (
                    <div>
                      <label className="block text-xs font-medium text-[#525252] mb-1">
                        Reception Status
                      </label>
                      <select
                        value={visInitialStatus}
                        onChange={(e) => setVisInitialStatus(e.target.value as OfficeVisitorStatus)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      >
                        <option value="Checked In">Checked In Now (Walk-In)</option>
                        <option value="In Meeting">In Meeting Now</option>
                        <option value="Scheduled">Scheduled Appointment</option>
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    Property Requirement / Discussion Brief
                  </label>
                  <textarea
                    rows={3}
                    value={visSummary}
                    onChange={(e) => setVisSummary(e.target.value)}
                    placeholder="Briefly describe what properties or advisory services you are visiting our office to discuss..."
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingVis || !firebaseUser}
                  className="w-full py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#2b2b2b] disabled:opacity-45 inline-flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4 text-[#C6A66B]" />
                  {submittingVis
                    ? 'Saving Live...'
                    : isAdmin || isAgent
                      ? 'Log Visitor at Desk'
                      : 'Book Office Consultation'}
                </button>
              </form>
            </div>

            {/* RIGHT: LIVE OFFICE VISITOR REGISTER */}
            <div className="lg:col-span-7 space-y-5">
              {/* Filter Bar */}
              <div className="bg-white border border-[#E9E7E2] p-4 flex flex-wrap items-center justify-between gap-3">
                <select
                  value={visBranchFilter}
                  onChange={(e) => setVisBranchFilter(e.target.value)}
                  className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs max-w-xs"
                >
                  <option value="">All Office Branches</option>
                  {OFFICE_BRANCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1.5">
                  {(['', 'Checked In', 'In Meeting', 'Scheduled', 'Completed'] as const).map(
                    (st) => (
                      <button
                        key={st || 'all'}
                        type="button"
                        onClick={() => setVisStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs border transition-colors ${
                          visStatusFilter === st
                            ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                            : 'bg-[#F8F6F1] text-[#525252] border-[#E9E7E2] hover:border-[#171717]'
                        }`}
                      >
                        {st || 'All'}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Client's Own Office Visits */}
              {firebaseUser && !isAdmin && !isAgent && userOfficeVisits.length > 0 && (
                <div className="bg-white border border-[#C6A66B]/60 p-5 space-y-3">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C] font-semibold">
                    Your Office Appointments ({userOfficeVisits.length})
                  </p>
                  <div className="divide-y divide-[#E9E7E2]">
                    {userOfficeVisits.map((v) => (
                      <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs text-[#A6864C]">
                            {v.referenceCode} · {v.scheduledDate} · {v.scheduledTime}
                          </p>
                          <p className="font-serif text-lg">{v.officeBranch}</p>
                          <p className="text-xs text-[#5C5C5C]">
                            {v.visitPurpose} · Host: {v.hostAgentName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {renderVisitorStatusBadge(v.status)}
                          {v.status === 'Scheduled' && (
                            <button
                              type="button"
                              onClick={() => void updateOfficeVisitorStatus(v.id, 'Cancelled')}
                              className="px-2.5 py-1 border border-red-200 text-xs text-red-700 hover:bg-red-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* FULL LIVE STAFF VISITOR REGISTER OR SANITIZED PUBLIC RECEPTION FEED */}
              {isAdmin || isAgent ? (
                <div className="space-y-4">
                  {filteredStaffVisitors.length === 0 ? (
                    <div className="bg-white border border-[#E9E7E2] p-12 text-center space-y-2">
                      <Building2 className="w-8 h-8 text-[#C6A66B] mx-auto" />
                      <p className="font-serif text-2xl">No office visitors logged yet</p>
                      <p className="text-sm text-[#5C5C5C] max-w-md mx-auto">
                        Check in a walk-in visitor or scheduled client on the left to track live office footfall, advisor meetings, and check-out times.
                      </p>
                    </div>
                  ) : (
                    filteredStaffVisitors.map((visitor) => (
                      <article
                        key={visitor.id}
                        className="bg-white border border-[#E9E7E2] p-5 sm:p-6 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-xs text-[#A6864C]">
                              {visitor.referenceCode} · {visitor.visitorType} · {visitor.scheduledDate} ({visitor.scheduledTime})
                            </p>
                            <h3 className="mt-1 font-serif text-2xl font-normal">
                              {visitor.visitorName}
                              {visitor.companyName ? (
                                <span className="text-sm font-sans text-[#5C5C5C] ml-2">
                                  ({visitor.companyName})
                                </span>
                              ) : null}
                            </h3>
                            <p className="text-xs text-[#525252] mt-1 flex flex-wrap gap-x-3 gap-y-1">
                              <span>{visitor.visitorPhone}</span>
                              {visitor.visitorEmail && <span>{visitor.visitorEmail}</span>}
                            </p>
                          </div>
                          {renderVisitorStatusBadge(visitor.status)}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#E9E7E2] text-xs">
                          <div>
                            <p className="text-[#737373]">Branch & Host</p>
                            <p className="font-medium mt-0.5">{visitor.officeBranch}</p>
                            <p className="text-[#5C5C5C]">Host: {visitor.hostAgentName}</p>
                          </div>
                          <div>
                            <p className="text-[#737373]">Purpose & Target</p>
                            <p className="font-medium mt-0.5">{visitor.visitPurpose}</p>
                            <p className="text-[#5C5C5C]">
                              {visitor.preferredCity} · {visitor.budgetSummary}
                            </p>
                          </div>
                          <div>
                            <p className="text-[#737373]">Live Reception Timestamps</p>
                            <p className="font-mono mt-0.5 text-[#171717]">
                              In: {visitor.checkInTime || '—'} · Out: {visitor.checkOutTime || '—'}
                            </p>
                          </div>
                        </div>

                        {visitor.requirementSummary && (
                          <p className="text-xs text-[#3A3A3A] bg-[#F8F6F1] p-3 border border-[#E9E7E2]">
                            {visitor.requirementSummary}
                          </p>
                        )}

                        {/* Live Reception Workflow Actions */}
                        <div className="pt-3 border-t border-[#E9E7E2] flex flex-wrap items-center gap-2">
                          {visitor.status === 'Scheduled' && (
                            <button
                              type="button"
                              onClick={() => void updateOfficeVisitorStatus(visitor.id, 'Checked In')}
                              className="px-3.5 py-2 bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-emerald-800"
                            >
                              <LogIn className="w-3.5 h-3.5" />
                              Check In Now
                            </button>
                          )}
                          {visitor.status === 'Checked In' && (
                            <button
                              type="button"
                              onClick={() => void updateOfficeVisitorStatus(visitor.id, 'In Meeting')}
                              className="px-3.5 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium inline-flex items-center gap-1.5"
                            >
                              <Clock className="w-3.5 h-3.5 text-[#C6A66B]" />
                              Start Advisor Meeting
                            </button>
                          )}
                          {(visitor.status === 'Checked In' || visitor.status === 'In Meeting') && (
                            <button
                              type="button"
                              onClick={() => void updateOfficeVisitorStatus(visitor.id, 'Completed')}
                              className="px-3.5 py-2 border border-[#171717] text-[#171717] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#171717] hover:text-[#F8F6F1]"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              Check Out (Complete)
                            </button>
                          )}
                          {!visitor.linkedRequirementId ? (
                            <button
                              type="button"
                              disabled={convertingVisitorId === visitor.id}
                              onClick={() => void handleConvertVisitorToRequirement(visitor)}
                              className="px-3.5 py-2 border border-[#C6A66B] bg-[#C6A66B]/15 text-[#171717] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#C6A66B]/30 ml-auto"
                            >
                              <ClipboardList className="w-3.5 h-3.5" />
                              {convertingVisitorId === visitor.id
                                ? 'Converting...'
                                : 'Convert to Client Requirement'}
                            </button>
                          ) : (
                            <span className="text-[11px] font-mono text-emerald-700 ml-auto">
                              Linked to Client Requirement ✓
                            </span>
                          )}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-white border border-[#E9E7E2] p-4 text-xs text-[#525252] flex items-center justify-between gap-3">
                    <span>
                      Live anonymized Office Reception Queue across AURELIA ESTATES branches. Personal visitor details are protected and visible only to Advisors & Admins.
                    </span>
                    <Calendar className="w-4 h-4 text-[#A6864C] shrink-0" />
                  </div>
                  {filteredPublicDesk.length === 0 ? (
                    <div className="bg-white border border-[#E9E7E2] p-12 text-center space-y-2">
                      <Building2 className="w-8 h-8 text-[#C6A66B] mx-auto" />
                      <p className="font-serif text-2xl">No office visits in queue right now</p>
                      <p className="text-sm text-[#5C5C5C] max-w-md mx-auto">
                        Book an office consultation using the form on the left and your live reception token will appear here immediately.
                      </p>
                    </div>
                  ) : (
                    <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                      {filteredPublicDesk.map((entry) => (
                        <div
                          key={entry.id}
                          className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-mono text-xs text-[#A6864C]">
                              {entry.referenceCode} · {entry.scheduledDate} · {entry.scheduledTime}
                            </p>
                            <p className="font-serif text-xl mt-0.5">
                              {entry.visitPurpose} — {entry.preferredCity}
                            </p>
                            <p className="text-xs text-[#5C5C5C] mt-0.5 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#A6864C]" />
                              {entry.officeBranch} · Host: {entry.hostAgentName}
                            </p>
                          </div>
                          {renderVisitorStatusBadge(entry.status)}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </main>
  );
};
