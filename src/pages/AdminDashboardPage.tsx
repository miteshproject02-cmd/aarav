import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  FileText,
  Globe,
  IndianRupee,
  Lock,
  LogOut,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { AdminTabKey, useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { PropertyFormModal } from '../components/PropertyFormModal';
import { BulkPropertyImporter } from '../components/BulkPropertyImporter';
import { AdminOverviewCharts } from '../components/admin/AdminOverviewCharts';
import { AdminCrmPanel } from '../components/admin/AdminCrmPanel';
import { AdminSiteVisitsPanel } from '../components/admin/AdminSiteVisitsPanel';
import { AdminFinancialPanel } from '../components/admin/AdminFinancialPanel';
import { AdminContentCmsPanel } from '../components/admin/AdminContentCmsPanel';
import { AdminStaffTab, AdminSecurityTab } from '../components/admin/AdminStaffSecurityPanel';
import { ALL_PROPERTY_CATEGORIES } from '../data/sampleData';
import {
  ADMIN_PROPERTY_STATUSES,
  citiesMatchStrictly,
  formatBudgetRange,
  formatINR,
  formatPropertyPricing,
  formatTimestamp,
  getDisplayPropertyId,
  hasVerificationEvidence,
  isClosedOrUnavailableStatus,
  isPubliclyHiddenStatus,
  isVerifiedBadgeEligible,
  matchPropertiesForRequirement,
  normalizeVerificationStatus,
  sanitizeUrl,
  slugifyCity,
} from '../lib/format';
import {
  CategoryGroup,
  DirectoryEntityType,
  EnquiryStatus,
  OfficeVisitorStatus,
  Property,
  RequirementStatus,
  SellerSubmissionStatus,
  UserRole,
  VerificationStatus,
} from '../types';

const PROPS_PER_PAGE = 15;

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    authReady,
    firebaseUser,
    userProfile,
    currentStaffRole,
    isSuperAdmin,
    isAdmin,
    canAccessTab,
    sessionExpiringSoon,
    properties,
    cities,
    agents,
    directoryEntities,
    allUsers,
    allEnquiries,
    allSubmissions,
    allSiteVisits,
    allRequirements,
    allOfficeVisitors,
    verificationRecords,
    crmLeads,
    staffMembers,
    signOutUser,
    saveProperty,
    bulkUpdateProperties,
    deleteProperty,
    updatePropertyVerificationStatus,
    removeExpiredListings,
    saveDirectoryEntity,
    deleteDirectoryEntity,
    updateEnquiryStatus,
    deleteEnquiry,
    promoteEnquiryToCrm,
    updateSellerSubmissionStatus,
    updateClientRequirement,
    deleteClientRequirement,
    updateOfficeVisitorStatus,
    deleteOfficeVisitor,
    updateUserRole,
    saveAgentProfile,
    deleteAgentProfile,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<AdminTabKey>('overview');
  const [modalOpen, setModalOpen] = useState(false);
  const [importerOpen, setImporterOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [prefillDraft, setPrefillDraft] = useState<Partial<Property> | null>(null);
  const [cleaningExpired, setCleaningExpired] = useState(false);

  // Properties manager filters, pagination & bulk controls
  const [propCityFilter, setPropCityFilter] = useState<string>('All');
  const [propStatusFilter, setPropStatusFilter] = useState<string>('All');
  const [propSearch, setPropSearch] = useState<string>('');
  const [propPage, setPropPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatusTarget, setBulkStatusTarget] = useState<VerificationStatus>('Draft');
  const [bulkPricePct, setBulkPricePct] = useState('');
  const [bulkPriceFlat, setBulkPriceFlat] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [inlinePrices, setInlinePrices] = useState<Record<string, string>>({});
  const [savingInlineId, setSavingInlineId] = useState<string | null>(null);

  // Verification audit notes & queue filter
  const [auditNotes, setAuditNotes] = useState<Record<string, string>>({});
  const [verFilter, setVerFilter] = useState<string>('All');

  // Google Search Grounding Property Research Assistant state
  const [researchQuery, setResearchQuery] = useState('');
  const [researchCity, setResearchCity] = useState('Indore');
  const [researchCat, setResearchCat] = useState('');
  const [researchBusy, setResearchBusy] = useState(false);
  const [researchError, setResearchError] = useState<string | null>(null);
  const [researchResult, setResearchResult] = useState<{
    query: string;
    summary: string;
    sources: Array<{ url: string; title?: string }>;
    suggestedFields: Record<string, string>;
    checkedAt: string;
  } | null>(null);

  // Cities, Localities & Directory entity form
  const [entType, setEntType] = useState<DirectoryEntityType>('locality');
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
  const [promotingId, setPromotingId] = useState<string | null>(null);

  // Ensure active tab is always permitted for the signed-in staff role
  useEffect(() => {
    if (isAdmin && !canAccessTab(tab)) {
      setTab('overview');
    }
  }, [isAdmin, canAccessTab, tab]);

  const stats = useMemo(() => {
    const verified = properties.filter((p) => isVerifiedBadgeEligible(p.verificationStatus)).length;
    const pending = properties.filter(
      (p) => normalizeVerificationStatus(p.verificationStatus) === 'Verification Pending'
    ).length;
    const draft = properties.filter(
      (p) => normalizeVerificationStatus(p.verificationStatus) === 'Draft'
    ).length;
    const archived = properties.filter(
      (p) => normalizeVerificationStatus(p.verificationStatus) === 'Archived'
    ).length;
    const closed = properties.filter((p) => isClosedOrUnavailableStatus(p.verificationStatus)).length;
    return { verified, pending, draft, archived, closed };
  }, [properties]);

  const verificationQueue = useMemo(() => {
    if (verFilter === 'All') return properties;
    return properties.filter(
      (p) => normalizeVerificationStatus(p.verificationStatus) === verFilter
    );
  }, [properties, verFilter]);

  const filteredProperties = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    return properties.filter((p) => {
      if (propCityFilter !== 'All' && !citiesMatchStrictly(p.city, propCityFilter)) {
        return false;
      }
      if (
        propStatusFilter !== 'All' &&
        normalizeVerificationStatus(p.verificationStatus) !== propStatusFilter
      ) {
        return false;
      }
      if (q) {
        const hay = [
          p.title,
          p.city,
          p.state || '',
          p.locality,
          p.buildingName || '',
          p.projectName || '',
          p.category,
          p.developerName || '',
          getDisplayPropertyId(p),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, propCityFilter, propStatusFilter, propSearch]);

  const totalPropPages = Math.max(1, Math.ceil(filteredProperties.length / PROPS_PER_PAGE));
  const safePropPage = Math.min(propPage, totalPropPages);
  const pagedProperties = useMemo(() => {
    const start = (safePropPage - 1) * PROPS_PER_PAGE;
    return filteredProperties.slice(start, start + PROPS_PER_PAGE);
  }, [filteredProperties, safePropPage]);

  useEffect(() => {
    setPropPage(1);
    setSelectedIds([]);
  }, [propCityFilter, propStatusFilter, propSearch]);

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
        <p className="text-xs uppercase tracking-[0.2em] text-[#A6864C]">
          Restricted Administrative Access
        </p>
        <h1 className="font-serif text-4xl font-normal">
          AURELIA ESTATES Admin Control Center
        </h1>
        <p className="text-sm text-[#525252] leading-relaxed">
          Sign in on the dedicated administrative portal using an authorized Super Admin or invited staff account to manage properties, CRM leads, finances, and content.
        </p>
        {firebaseUser && (
          <p className="text-xs bg-white border border-[#E9E7E2] px-4 py-2.5 text-[#525252]">
            Currently signed in as <strong>{firebaseUser.email}</strong>
            {firebaseUser.emailVerified
              ? ' (no admin role assigned to this account).'
              : ' (email verification pending).'}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/admin/login"
            className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5 text-[#C6A66B]" />
            Go to Admin Login
          </Link>
          <Link
            to="/"
            className="px-6 py-3 border border-[#E9E7E2] bg-white text-[#171717] text-xs font-medium whitespace-nowrap hover:border-[#171717]"
          >
            Return to Website
          </Link>
        </div>
      </main>
    );
  }

  const downloadCsv = (
    filename: string,
    headers: string[],
    rows: Array<Array<string | number | undefined>>
  ) => {
    const escapeCell = (val: string | number | undefined) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const csv = [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const downloadJson = (filename: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportPropertiesCsv = (list: Property[]) => {
    downloadCsv(
      `aurelia_properties_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Property ID',
        'Title',
        'Listing Type',
        'Category',
        'City',
        'State',
        'Locality',
        'Address',
        'Developer',
        'Price INR',
        'Monthly Rent INR',
        'Area SqFt',
        'Status',
        'Availability',
        'RERA Number',
        'Source Name',
      ],
      list.map((p) => [
        getDisplayPropertyId(p),
        p.title,
        p.listingType,
        p.category,
        p.city,
        p.state || '',
        p.locality,
        p.address,
        p.developerName || '',
        p.priceInr || 0,
        p.monthlyRentInr || 0,
        p.areaSqFt,
        normalizeVerificationStatus(p.verificationStatus),
        p.availability,
        p.reraNumber || '',
        p.sourceName || '',
      ])
    );
  };

  const handleStatusChange = async (
    property: Property,
    nextStatus: VerificationStatus,
    note: string
  ) => {
    try {
      await updatePropertyVerificationStatus(property, nextStatus, note);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.');
    }
  };

  const toggleSelectProperty = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectPage = () => {
    const pageIds = pagedProperties.map((p) => p.id);
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleBulkStatusApply = async (targetStatus: VerificationStatus) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const count = await bulkUpdateProperties(selectedIds, {
        verificationStatus: targetStatus,
      });
      if (count > 0) setSelectedIds([]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk status update failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleBulkPriceAdjust = async (mode: 'pct' | 'flat') => {
    if (selectedIds.length === 0) return;
    const val = mode === 'pct' ? Number(bulkPricePct) : Number(bulkPriceFlat);
    if (!Number.isFinite(val) || val === 0) {
      showToast('Enter a non-zero percentage or rupee adjustment.');
      return;
    }
    setBulkBusy(true);
    try {
      const count = await bulkUpdateProperties(
        selectedIds,
        mode === 'pct' ? { priceAdjustmentPct: val } : { priceAdjustmentFlat: val }
      );
      if (count > 0) {
        setBulkPricePct('');
        setBulkPriceFlat('');
        setSelectedIds([]);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk price adjustment failed.');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleInlinePriceSave = async (p: Property) => {
    const raw = inlinePrices[p.id];
    if (raw === undefined) return;
    setSavingInlineId(p.id);
    try {
      const numeric = Math.max(0, Number(raw.replace(/[^\d.]/g, '')) || 0);
      const {
        id: _id,
        isLocalOnly: _local,
        createdAt: _ca,
        updatedAt: _ua,
        ownerUid: _ou,
        ...rest
      } = p;
      await saveProperty(
        {
          ...rest,
          priceInr: p.listingType === 'buy' ? numeric : p.priceInr,
          monthlyRentInr: p.listingType === 'rent' ? numeric : p.monthlyRentInr,
          priceDisplayOverride: numeric > 0 ? '' : 'Price on Request',
          lastCheckedDate: new Date().toISOString().slice(0, 10),
        },
        p.isLocalOnly ? undefined : p.id
      );
      setInlinePrices((prev) => {
        const next = { ...prev };
        delete next[p.id];
        return next;
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save inline price.');
    } finally {
      setSavingInlineId(null);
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
      category:
        entType === 'building'
          ? 'Commercial'
          : entType === 'locality'
            ? 'Micro-Market Locality'
            : 'Residential',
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

  const handleRunResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!researchQuery.trim()) return;
    setResearchBusy(true);
    setResearchError(null);
    try {
      const res = await fetch('/api/research/property', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: researchQuery.trim(),
          city: researchCity,
          category: researchCat,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setResearchError(data.error || 'Research lookup failed.');
        setResearchResult(null);
      } else {
        setResearchResult(data);
      }
    } catch {
      setResearchError('Network error reaching research grounding endpoint.');
    } finally {
      setResearchBusy(false);
    }
  };

  const handleCreateDraftFromResearch = () => {
    if (!researchResult) return;
    const sf = researchResult.suggestedFields || {};
    const resolvedCat = ALL_PROPERTY_CATEGORIES.includes(sf.category || '')
      ? sf.category!
      : researchCat || ALL_PROPERTY_CATEGORIES[0];
    const resolvedGroup: CategoryGroup =
      /office|commercial|warehouse|industrial|showroom|retail|mall|hotel/i.test(resolvedCat)
        ? 'Commercial'
        : /pre-leased|investment|rental income|resale/i.test(resolvedCat)
          ? 'Investment'
          : 'Residential';

    setEditingProperty(null);
    setPrefillDraft({
      title: sf.projectName || researchResult.query,
      projectName: sf.projectName || '',
      buildingName: sf.projectName || '',
      developerName: sf.developerName || '',
      city: sf.city || researchCity || 'Indore',
      locality: sf.locality || '',
      address: sf.address || '',
      category: resolvedCat,
      categoryGroup: resolvedGroup,
      reraNumber: sf.reraNumber || 'Not disclosed',
      priceDisplayOverride: sf.priceNote || 'Price on Request',
      verificationStatus: 'Draft',
      availability: 'Verification Pending',
      sourceName: 'Google Search Grounding',
      sourceUrl: researchResult.sources[0]?.url || '',
      verificationEvidence: researchResult.sources[0]?.url || 'Google Search Grounding Brief',
      lastCheckedDate: researchResult.checkedAt,
      description: researchResult.summary,
    });
    setModalOpen(true);
  };

  const handlePromoteEnquiry = async (enquiry: (typeof allEnquiries)[number]) => {
    setPromotingId(enquiry.id);
    try {
      await promoteEnquiryToCrm(enquiry);
      if (canAccessTab('crm')) setTab('crm');
    } finally {
      setPromotingId(null);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    navigate('/admin/login');
  };

  const navTabs: Array<{ id: AdminTabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Analytics & KPIs', icon: BarChart3 },
    { id: 'properties', label: `Properties (${properties.length})`, icon: Building2 },
    {
      id: 'verification',
      label: `Verification (${stats.pending + stats.draft})`,
      icon: ShieldCheck,
    },
    { id: 'crm', label: `CRM Pipeline (${crmLeads.length})`, icon: Briefcase },
    { id: 'visits', label: `Site Visits (${allSiteVisits.length})`, icon: Calendar },
    { id: 'finance', label: 'Financials & Reports', icon: IndianRupee },
    { id: 'content', label: 'Content & CMS', icon: FileText },
    { id: 'cities', label: `Cities & Localities (${cities.length})`, icon: Globe },
    { id: 'bulk', label: 'Bulk Import / Export', icon: FileSpreadsheet },
    { id: 'requirements', label: `Requirements (${allRequirements.length})`, icon: ClipboardList },
    { id: 'visitors', label: `Office Desk (${allOfficeVisitors.length})`, icon: UserCheck },
    { id: 'enquiries', label: `Enquiries (${allEnquiries.length})`, icon: Mail },
    { id: 'sellers', label: `Sell Leads (${allSubmissions.length})`, icon: Tag },
    { id: 'brokers', label: `Brokers & Users (${agents.length})`, icon: Users },
    { id: 'staff', label: `Team & Roles (${staffMembers.length})`, icon: Users },
    { id: 'security', label: 'Security & Audit', icon: Lock },
  ];

  const visibleTabs = navTabs.filter((item) => canAccessTab(item.id));

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717] pb-20">
      {/* Header */}
      <div className="bg-[#171717] text-[#F8F6F1] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] uppercase tracking-[0.18em] text-[#C6A66B]">
              <span>{OFFICIAL_DIRECTOR.company} · Administration</span>
              <span>·</span>
              <span>
                {isSuperAdmin
                  ? `${OFFICIAL_DIRECTOR.name} (${OFFICIAL_DIRECTOR.designation} · Super Admin)`
                  : `${userProfile?.name || firebaseUser.email} (${currentStaffRole || 'Admin'})`}
              </span>
            </div>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Enterprise Control Center
            </h1>
            <p className="mt-1 text-xs text-[#F8F6F1]/70">
              Database-backed real estate operations across {cities.length} Indian markets · Official Helpline: {OFFICIAL_DIRECTOR.phoneDisplay}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {canAccessTab('bulk') && (
              <button
                type="button"
                onClick={() => setImporterOpen(true)}
                className="px-4 py-2.5 border border-[#C6A66B] text-[#C6A66B] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-[#C6A66B] hover:text-[#171717] transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4" />
                Excel / CSV / JSON Import
              </button>
            )}
            {canAccessTab('properties') && (
              <button
                type="button"
                onClick={() => {
                  setEditingProperty(null);
                  setPrefillDraft(null);
                  setModalOpen(true);
                }}
                className="px-4 py-2.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-[#d5b87e] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Property
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-3.5 py-2.5 border border-white/25 text-[#F8F6F1] text-xs font-medium inline-flex items-center gap-1.5 hover:border-white whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {sessionExpiringSoon && (
        <div className="bg-amber-900 text-amber-50 text-xs px-4 py-2.5 text-center font-medium">
          Your admin session will automatically lock in under 2 minutes due to inactivity. Move your pointer or click anywhere to stay signed in.
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-[#E9E7E2] overflow-x-auto">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex gap-1 min-w-max">
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-3.5 text-xs font-semibold uppercase tracking-[0.1em] inline-flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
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

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 space-y-8">
        {/* TAB: OVERVIEW */}
        {tab === 'overview' && (
          <AdminOverviewCharts
            onSelectCityProperties={(cityName) => {
              setPropCityFilter(cityName);
              if (canAccessTab('properties')) {
                setTab('properties');
              }
            }}
          />
        )}

        {/* TAB: PROPERTIES MANAGEMENT */}
        {tab === 'properties' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#E9E7E2] p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <input
                type="text"
                value={propSearch}
                onChange={(e) => setPropSearch(e.target.value)}
                placeholder="Filter by title, Property ID, developer, locality, project..."
                className="md:col-span-4 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
              />
              <select
                value={propCityFilter}
                onChange={(e) => setPropCityFilter(e.target.value)}
                className="md:col-span-3 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
              >
                <option value="All">All {cities.length} Cities</option>
                {cities.map((c) => (
                  <option key={c.slug} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <select
                value={propStatusFilter}
                onChange={(e) => setPropStatusFilter(e.target.value)}
                className="md:col-span-3 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
              >
                <option value="All">All Statuses</option>
                {ADMIN_PROPERTY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <div className="md:col-span-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPropSearch('');
                    setPropCityFilter('All');
                    setPropStatusFilter('All');
                  }}
                  className="flex-1 px-2.5 py-2 border border-[#E9E7E2] text-xs hover:border-[#171717] whitespace-nowrap"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => exportPropertiesCsv(filteredProperties)}
                  className="px-2.5 py-2 border border-[#E9E7E2] text-xs inline-flex items-center gap-1 hover:border-[#171717] whitespace-nowrap"
                  title="Export filtered listings CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              </div>
            </div>

            {/* Bulk Selection & Action Toolbar */}
            <div className="bg-white border border-[#E9E7E2] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={
                      pagedProperties.length > 0 &&
                      pagedProperties.every((p) => selectedIds.includes(p.id))
                    }
                    onChange={toggleSelectPage}
                  />
                  <span>Select Page ({pagedProperties.length})</span>
                </label>
                {selectedIds.length > 0 && (
                  <span className="font-mono text-[#A6864C] font-semibold">
                    {selectedIds.length} selected
                  </span>
                )}
              </div>

              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={bulkStatusTarget}
                    onChange={(e) => setBulkStatusTarget(e.target.value as VerificationStatus)}
                    className="px-2.5 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                  >
                    {ADMIN_PROPERTY_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void handleBulkStatusApply(bulkStatusTarget)}
                    className="px-3 py-1.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                  >
                    Apply Status
                  </button>
                  <button
                    type="button"
                    disabled={bulkBusy}
                    onClick={() => void handleBulkStatusApply('Archived')}
                    className="px-3 py-1.5 border border-[#E9E7E2] text-xs hover:border-[#171717] whitespace-nowrap"
                  >
                    Archive Selected
                  </button>
                  <div className="flex items-center gap-1 border-l border-[#E9E7E2] pl-2">
                    <input
                      type="number"
                      step="0.5"
                      value={bulkPricePct}
                      onChange={(e) => setBulkPricePct(e.target.value)}
                      placeholder="% +/-"
                      className="w-16 px-2 py-1 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono"
                    />
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void handleBulkPriceAdjust('pct')}
                      className="px-2.5 py-1 border border-[#E9E7E2] text-xs hover:border-[#171717] whitespace-nowrap"
                    >
                      Adj %
                    </button>
                    <input
                      type="number"
                      value={bulkPriceFlat}
                      onChange={(e) => setBulkPriceFlat(e.target.value)}
                      placeholder="₹ +/-"
                      className="w-24 px-2 py-1 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono"
                    />
                    <button
                      type="button"
                      disabled={bulkBusy}
                      onClick={() => void handleBulkPriceAdjust('flat')}
                      className="px-2.5 py-1 border border-[#E9E7E2] text-xs hover:border-[#171717] whitespace-nowrap"
                    >
                      Adj ₹
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
              {pagedProperties.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#5C5C5C]">
                  No properties match the active filter criteria.
                </div>
              ) : (
                pagedProperties.map((p) => {
                  const pr = formatPropertyPricing(p);
                  const normStatus = normalizeVerificationStatus(p.verificationStatus);
                  const hiddenPublic = isPubliclyHiddenStatus({
                    verificationStatus: normStatus,
                    availability: p.availability,
                  });
                  const hasEvidence = hasVerificationEvidence(p);
                  const currentNumPrice =
                    p.listingType === 'rent' ? p.monthlyRentInr || 0 : p.priceInr || 0;
                  const draftPrice =
                    inlinePrices[p.id] !== undefined
                      ? inlinePrices[p.id]
                      : currentNumPrice > 0
                        ? String(currentNumPrice)
                        : '';
                  return (
                    <div
                      key={p.id}
                      className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={() => toggleSelectProperty(p.id)}
                          className="mt-1.5"
                          aria-label={`Select ${p.title}`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                            <span className="text-[#A6864C]">{getDisplayPropertyId(p)}</span>
                            <span className="text-[#5C5C5C]">
                              · {p.listingType.toUpperCase()} · {p.city}
                              {p.state ? `, ${p.state}` : ''} · {p.category}
                            </span>
                            <span
                              className={`px-2 py-0.5 text-[10px] font-semibold border ${
                                hiddenPublic
                                  ? 'bg-neutral-100 text-neutral-700 border-neutral-300'
                                  : isVerifiedBadgeEligible(normStatus)
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {normStatus}
                              {hiddenPublic ? ' (Hidden Publicly)' : ''}
                            </span>
                            {!hasEvidence && (
                              <span className="text-[10px] text-amber-700 font-sans inline-flex items-center gap-0.5">
                                <AlertTriangle className="w-3 h-3" /> Missing RERA/Source Evidence
                              </span>
                            )}
                          </div>
                          <Link
                            to={`/property/${p.id}`}
                            className="font-serif text-xl hover:text-[#A6864C] block mt-0.5"
                          >
                            {p.title}
                          </Link>
                          <p className="text-xs text-[#5C5C5C] mt-0.5">
                            {p.buildingName || p.locality} · {pr.primary}
                            {pr.secondary ? ` (${pr.secondary})` : ''}
                            {p.isLocalOnly ? ' · Catalog Seed' : ' · Firestore Live'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <input
                          type="text"
                          value={draftPrice}
                          onChange={(e) =>
                            setInlinePrices((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          placeholder={
                            p.listingType === 'rent' ? 'Rent INR/mo (0=POR)' : 'Price INR (0=POR)'
                          }
                          className="w-36 px-2.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono"
                        />
                        {inlinePrices[p.id] !== undefined && (
                          <button
                            type="button"
                            disabled={savingInlineId === p.id}
                            onClick={() => void handleInlinePriceSave(p)}
                            className="px-2.5 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                          >
                            {savingInlineId === p.id ? 'Saving...' : 'Save Price'}
                          </button>
                        )}
                        <select
                          aria-label={`Status for ${p.title}`}
                          value={normStatus}
                          onChange={(e) =>
                            void handleStatusChange(
                              p,
                              e.target.value as VerificationStatus,
                              `Status changed to ${e.target.value} in Properties manager`
                            )
                          }
                          className="px-2.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                        >
                          {ADMIN_PROPERTY_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        {normStatus !== 'Archived' ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handleStatusChange(
                                p,
                                'Archived',
                                'Archived via Properties Manager'
                              )
                            }
                            className="px-2.5 py-2 border border-[#E9E7E2] text-xs inline-flex items-center gap-1 hover:border-[#171717] whitespace-nowrap"
                            title="Hide from public pages while keeping record"
                          >
                            <Archive className="w-3.5 h-3.5" />
                            Archive
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              void handleStatusChange(
                                p,
                                'Published',
                                'Restored and Published via Properties Manager'
                              )
                            }
                            className="px-2.5 py-2 bg-emerald-900 text-white text-xs whitespace-nowrap"
                          >
                            Publish
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProperty(p);
                            setPrefillDraft(null);
                            setModalOpen(true);
                          }}
                          className="px-3 py-2 border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717] whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {!p.isLocalOnly && isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => void deleteProperty(p.id)}
                            className="px-2.5 py-2 border border-[#E9E7E2] text-xs text-red-700 hover:border-red-700"
                            aria-label={`Delete ${p.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {totalPropPages > 1 && (
              <div className="flex items-center justify-between text-xs text-[#525252]">
                <span className="tabular-nums">
                  Page {safePropPage} of {totalPropPages} · {filteredProperties.length} properties
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={safePropPage <= 1}
                    onClick={() => setPropPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 bg-white border border-[#E9E7E2] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={safePropPage >= totalPropPages}
                    onClick={() => setPropPage((p) => Math.min(totalPropPages, p + 1))}
                    className="px-3 py-1.5 bg-white border border-[#E9E7E2] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: VERIFICATION & RESEARCH */}
        {tab === 'verification' && (
          <div className="space-y-8">
            <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#A6864C] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Google Search Grounding · Verification Research Assistant
                </p>
                <h2 className="mt-1 font-serif text-2xl">
                  Verify Real Developments, Addresses & RERA Records
                </h2>
                <p className="text-xs text-[#5C5C5C] mt-0.5">
                  Query public records via live Google Search grounding before publishing. Publishing as Verified/Available requires RERA number, verified source URL, or inspection evidence.
                </p>
              </div>

              <form onSubmit={handleRunResearch} className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <input
                  type="text"
                  value={researchQuery}
                  onChange={(e) => setResearchQuery(e.target.value)}
                  placeholder="e.g. Apollo Premier PU-4 Scheme 54 Vijay Nagar Indore"
                  className="md:col-span-6 px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                />
                <select
                  value={researchCity}
                  onChange={(e) => setResearchCity(e.target.value)}
                  className="md:col-span-2 px-3 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                >
                  {cities.map((c) => (
                    <option key={c.slug} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={researchCat}
                  onChange={(e) => setResearchCat(e.target.value)}
                  className="md:col-span-2 px-3 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                >
                  <option value="">Any Category</option>
                  {ALL_PROPERTY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={researchBusy || researchQuery.trim().length < 2}
                  className="md:col-span-2 px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-1.5 disabled:opacity-50 whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5 text-[#C6A66B]" />
                  {researchBusy ? 'Searching...' : 'Verify Fact'}
                </button>
              </form>

              {researchError && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3.5 py-2.5">
                  {researchError}
                </p>
              )}

              {researchResult && (
                <div className="p-4 bg-[#F8F6F1] border border-[#E9E7E2] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A6864C]">
                      Grounded Brief · Checked {researchResult.checkedAt}
                    </p>
                    <button
                      type="button"
                      onClick={handleCreateDraftFromResearch}
                      className="px-3.5 py-1.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#C6A66B]" />
                      Create Listing Draft
                    </button>
                  </div>
                  <p className="text-xs text-[#171717] whitespace-pre-line leading-relaxed">
                    {researchResult.summary}
                  </p>
                  {researchResult.sources.length > 0 && (
                    <div className="pt-2 border-t border-[#E9E7E2] flex flex-wrap gap-2">
                      {researchResult.sources.map((src) => {
                        const safe = sanitizeUrl(src.url);
                        if (!safe) return null;
                        return (
                          <a
                            key={src.url}
                            href={safe}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] px-2.5 py-1 bg-white border border-[#E9E7E2] hover:border-[#171717] inline-flex items-center gap-1 text-[#525252]"
                          >
                            <ExternalLink className="w-3 h-3 text-[#A6864C]" />
                            <span className="truncate max-w-[220px]">{src.title || src.url}</span>
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(['All', ...ADMIN_PROPERTY_STATUSES] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setVerFilter(st)}
                    className={`px-3 py-1.5 text-xs font-medium border ${
                      verFilter === st
                        ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                        : 'bg-white text-[#525252] border-[#E9E7E2] hover:border-[#171717]'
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
                className="px-4 py-2 border border-red-300 text-red-700 text-xs font-medium hover:bg-red-50 whitespace-nowrap"
              >
                Purge Unavailable ({stats.closed})
              </button>
            </div>

            <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
              {verificationQueue.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#5C5C5C]">
                  No listings match the selected verification status.
                </div>
              ) : (
                verificationQueue.slice(0, 40).map((p) => {
                  const normStatus = normalizeVerificationStatus(p.verificationStatus);
                  const evidenceOk = hasVerificationEvidence(p);
                  return (
                    <div
                      key={p.id}
                      className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 flex-1">
                        <p className="font-mono text-xs text-[#A6864C]">
                          {getDisplayPropertyId(p)} · {normStatus} · Checked:{' '}
                          {p.lastCheckedDate || '—'} · Evidence:{' '}
                          <span className={evidenceOk ? 'text-emerald-700' : 'text-red-700'}>
                            {evidenceOk ? 'Present' : 'Missing'}
                          </span>
                        </p>
                        <Link
                          to={`/property/${p.id}`}
                          className="font-serif text-xl hover:text-[#A6864C]"
                        >
                          {p.title}
                        </Link>
                        <p className="text-xs text-[#5C5C5C]">
                          {p.city} · {p.locality} · {formatPropertyPricing(p).primary}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 xl:w-[580px]">
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={auditNotes[p.id] || ''}
                            onChange={(e) =>
                              setAuditNotes((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            placeholder="Verification audit note..."
                            className="flex-1 px-3 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                          />
                          <select
                            aria-label={`Set verification status for ${p.title}`}
                            value={normStatus}
                            onChange={(e) =>
                              void handleStatusChange(
                                p,
                                e.target.value as VerificationStatus,
                                auditNotes[p.id] || `Updated to ${e.target.value} via Admin Queue`
                              )
                            }
                            className="px-3 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-medium"
                          >
                            {ADMIN_PROPERTY_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              'Verified',
                              'Published',
                              'Available',
                              'Reserved',
                              'Sold',
                              'Rented',
                              'Archived',
                            ] as VerificationStatus[]
                          ).map((nextSt) => (
                            <button
                              key={nextSt}
                              type="button"
                              onClick={() =>
                                void handleStatusChange(
                                  p,
                                  nextSt,
                                  auditNotes[p.id] || `Marked ${nextSt} via Verification Queue`
                                )
                              }
                              className={`px-2.5 py-1 text-[11px] font-medium border whitespace-nowrap ${
                                isVerifiedBadgeEligible(nextSt)
                                  ? 'bg-emerald-900 text-white border-emerald-900'
                                  : nextSt === 'Archived'
                                    ? 'border-red-300 text-red-700 hover:bg-red-50'
                                    : 'border-[#C6A66B] text-[#171717] hover:bg-[#F8F6F1]'
                              }`}
                            >
                              {nextSt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="bg-white border border-[#E9E7E2] p-6">
              <h2 className="font-serif text-2xl mb-4 inline-flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#A6864C]" />
                Immutable Verification Audit Log ({verificationRecords.length})
              </h2>
              {verificationRecords.length === 0 ? (
                <p className="text-xs text-[#5C5C5C]">
                  Verification transitions logged by staff appear here automatically.
                </p>
              ) : (
                <div className="divide-y divide-[#E9E7E2] text-xs">
                  {verificationRecords.slice(0, 20).map((rec) => (
                    <div
                      key={rec.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <span className="font-semibold text-[#171717]">{rec.propertyTitle}</span>
                        <span className="text-[#5C5C5C]">
                          {' '}
                          · {rec.previousStatus} →{' '}
                          <strong className="text-[#A6864C]">{rec.newStatus}</strong>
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

        {/* TAB: CRM PIPELINE */}
        {tab === 'crm' && <AdminCrmPanel />}

        {/* TAB: SITE VISITS CALENDAR & SCHEDULER */}
        {tab === 'visits' && <AdminSiteVisitsPanel onExportCsv={downloadCsv} />}

        {/* TAB: FINANCIAL ANALYTICS & REPORTS */}
        {tab === 'finance' && <AdminFinancialPanel onExportCsv={downloadCsv} />}

        {/* TAB: CONTENT & CMS */}
        {tab === 'content' && <AdminContentCmsPanel />}

        {/* TAB: CITIES & LOCALITIES MANAGEMENT */}
        {tab === 'cities' && (
          <div className="space-y-8">
            <div className="bg-white border border-[#E9E7E2] p-6">
              <h2 className="font-serif text-2xl mb-2">
                Active Nationwide Cities ({cities.length} Markets — Indore Priority #1)
              </h2>
              <p className="text-xs text-[#5C5C5C] mb-4">
                Add new Indian cities or micro-market localities below — newly added cities and localities immediately synchronize across Search Filters, Navigation, Property Forms, and City Portals.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {cities.map((c, idx) => (
                  <div key={c.slug} className="p-3 bg-[#F8F6F1] border border-[#E9E7E2]">
                    <p className="font-mono text-[10px] text-[#A6864C]">
                      #{idx + 1} {idx === 0 ? 'PRIORITY HQ' : 'ACTIVE MARKET'}
                    </p>
                    <p className="font-serif text-lg mt-0.5">{c.name}</p>
                    <p className="text-[11px] text-[#5C5C5C]">
                      {c.state} · {c.localities.length} localities
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6">
                <h2 className="font-serif text-2xl mb-4">
                  Add City, Locality, Building or Developer
                </h2>
                <form onSubmit={handleAddDirectoryEntity} className="space-y-3.5 text-sm">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Entity Type *</label>
                      <select
                        value={entType}
                        onChange={(e) => setEntType(e.target.value as DirectoryEntityType)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      >
                        <option value="locality">Locality / Micro-Market</option>
                        <option value="city">New Indian City</option>
                        <option value="building">Commercial Building</option>
                        <option value="project">Landmark Project</option>
                        <option value="developer">Developer / Builder</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">City / State *</label>
                      {entType === 'city' ? (
                        <input
                          required
                          type="text"
                          value={entCity}
                          onChange={(e) => setEntCity(e.target.value)}
                          placeholder="e.g. Surat"
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                        />
                      ) : (
                        <select
                          value={entCity}
                          onChange={(e) => setEntCity(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                        >
                          {cities.map((c) => (
                            <option key={c.slug} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">
                      {entType === 'city'
                        ? 'City Display Title *'
                        : entType === 'locality'
                          ? 'Locality Name * (e.g. Scheme No. 136)'
                          : 'Building / Project / Developer Name *'}
                    </label>
                    <input
                      required
                      type="text"
                      value={entName}
                      onChange={(e) => setEntName(e.target.value)}
                      placeholder="Enter official name"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">
                        {entType === 'city' ? 'State' : 'Micro-Market / Locality'}
                      </label>
                      <input
                        type="text"
                        value={entLocality}
                        onChange={(e) => setEntLocality(e.target.value)}
                        placeholder={entType === 'city' ? 'Gujarat' : 'Vijay Nagar'}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">PIN Code</label>
                      <input
                        type="text"
                        value={entPin}
                        onChange={(e) => setEntPin(e.target.value)}
                        placeholder="452010"
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Developer</label>
                    <input
                      type="text"
                      value={entDev}
                      onChange={(e) => setEntDev(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Verified Public Address</label>
                    <input
                      type="text"
                      value={entAddress}
                      onChange={(e) => setEntAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Reference URL</label>
                    <input
                      type="url"
                      value={entSourceUrl}
                      onChange={(e) => setEntSourceUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Market Overview / Notes</label>
                    <textarea
                      rows={2}
                      value={entSummary}
                      onChange={(e) => setEntSummary(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em]"
                  >
                    Save to Live Directory
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <h2 className="font-serif text-2xl">
                  Custom Cities, Localities & Buildings ({directoryEntities.length})
                </h2>
                {directoryEntities.length === 0 ? (
                  <div className="bg-white border border-[#E9E7E2] p-10 text-center text-sm text-[#5C5C5C]">
                    No custom directory records added yet. Use the form on the left to add new localities, cities, commercial buildings, or developers.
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
                          {ent.summary && (
                            <p className="text-xs text-[#525252] mt-1">{ent.summary}</p>
                          )}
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
          </div>
        )}

        {/* TAB: BULK IMPORT / EXPORT */}
        {tab === 'bulk' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E9E7E2] p-6 sm:p-8 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#A6864C] font-semibold">
                Validated Batch Ingestion
              </p>
              <h2 className="font-serif text-2xl">
                Bulk Import via Excel (.xlsx/.xls), CSV, or JSON
              </h2>
              <p className="text-xs text-[#525252] leading-relaxed">
                Upload spreadsheets or JSON feeds with automatic duplicate detection (matching Property ID or Title + City), missing-field checks, rejected-row CSV download, and quarantine review before publishing live.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setImporterOpen(true)}
                  className="px-5 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#C6A66B]" />
                  Launch Bulk Importer
                </button>
              </div>
            </div>

            <div className="bg-white border border-[#E9E7E2] p-6 sm:p-8 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#A6864C] font-semibold">
                Full Catalog Portability
              </p>
              <h2 className="font-serif text-2xl">Export Live Property Portfolio</h2>
              <p className="text-xs text-[#525252] leading-relaxed">
                Download all {properties.length} live and archived properties across {cities.length} markets in spreadsheet CSV or structured JSON format for offline audit or partner distribution.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => exportPropertiesCsv(properties)}
                  className="px-5 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 text-[#C6A66B]" />
                  Export Full Catalog CSV ({properties.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadJson(
                      `aurelia_properties_${new Date().toISOString().slice(0, 10)}.json`,
                      properties
                    )
                  }
                  className="px-5 py-3 border border-[#E9E7E2] bg-white text-[#171717] text-xs font-medium inline-flex items-center gap-2 hover:border-[#171717] whitespace-nowrap"
                >
                  <FileJson className="w-4 h-4 text-[#A6864C]" />
                  Export Catalog JSON
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: CLIENT REQUIREMENTS */}
        {tab === 'requirements' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E9E7E2] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl">
                  Real-Time Client Requirements ({allRequirements.length})
                </h2>
                <p className="text-xs text-[#5C5C5C] mt-1">
                  Live Firestore buyer, tenant, and corporate lease mandates with automatic catalog matching and advisor assignment.
                </p>
              </div>
              <Link
                to="/requirements"
                className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Log New Requirement
              </Link>
            </div>

            <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
              {allRequirements.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#5C5C5C]">
                  No client requirements logged in Firestore yet.
                </div>
              ) : (
                allRequirements.map((req) => {
                  const matched = matchPropertiesForRequirement(req, properties);
                  return (
                    <div key={req.id} className="p-5 space-y-3">
                      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                        <div className="space-y-1 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                            <span className="text-[#A6864C] font-semibold">{req.referenceCode}</span>
                            <span className="px-2 py-0.5 bg-[#F8F6F1] border border-[#E9E7E2] text-[#171717]">
                              {req.listingType === 'buy' ? 'BUY' : 'RENT'} · {req.category}
                            </span>
                            <span className="text-[#5C5C5C]">
                              {req.city}
                              {req.localities ? ` · ${req.localities}` : ''}
                            </span>
                            <span className="text-emerald-800 font-semibold">
                              {matched.length} Matching Properties
                            </span>
                          </div>
                          <p className="font-serif text-xl text-[#171717]">
                            {req.clientName} ·{' '}
                            {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)}
                          </p>
                          <p className="text-xs text-[#5C5C5C]">
                            Phone: {req.clientPhone} · Email: {req.clientEmail || '—'} · Source:{' '}
                            {req.sourceChannel} · Timeline: {req.timeline}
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
                                {ag.brokerageFirm || ag.name} ({ag.city})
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
                            <option value="Shortlisting">Shortlisting</option>
                            <option value="Site Visit Planned">Site Visit Planned</option>
                            <option value="Negotiation">Negotiation</option>
                            <option value="Closed">Closed</option>
                            <option value="On Hold">On Hold</option>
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
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB: OFFICE VISITORS DESK */}
        {tab === 'visitors' && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E9E7E2] p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-2xl">
                  Real-Time Office Visitors & Reception Log ({allOfficeVisitors.length})
                </h2>
                <p className="text-xs text-[#5C5C5C] mt-1">
                  Live walk-in check-ins and scheduled office consultations across AURELIA ESTATES branches.
                </p>
              </div>
              <Link
                to="/office-visitors"
                className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Walk-In Check-In
              </Link>
            </div>

            <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
              {allOfficeVisitors.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#5C5C5C]">
                  No office visitors checked in yet.
                </div>
              ) : (
                allOfficeVisitors.map((v) => (
                  <div
                    key={v.id}
                    className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-[#A6864C] font-semibold">{v.referenceCode}</span>
                        <span className="px-2 py-0.5 bg-[#F8F6F1] border border-[#E9E7E2]">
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
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        aria-label={`Visitor status for ${v.referenceCode}`}
                        value={v.status}
                        onChange={(e) =>
                          void updateOfficeVisitorStatus(
                            v.id,
                            e.target.value as OfficeVisitorStatus
                          )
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

        {/* TAB: ENQUIRIES WITH CRM PROMOTE */}
        {tab === 'enquiries' && (
          <div className="bg-white border border-[#E9E7E2]">
            <div className="p-5 border-b border-[#E9E7E2] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl">
                  Buyer & Tenant Enquiries ({allEnquiries.length})
                </h2>
                <p className="text-xs text-[#5C5C5C]">
                  Click "Promote to CRM" to move any inbound client enquiry into the Sales & Follow-Up Pipeline.
                </p>
              </div>
              {allEnquiries.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `aurelia_enquiries_${new Date().toISOString().slice(0, 10)}.csv`,
                      ['Property', 'Sender', 'Phone', 'Email', 'Message', 'Status'],
                      allEnquiries.map((enq) => [
                        enq.propertyTitle || 'General Enquiry',
                        enq.senderName,
                        enq.senderPhone,
                        enq.senderEmail,
                        enq.message,
                        enq.status,
                      ])
                    )
                  }
                  className="px-3.5 py-2 border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717] whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Enquiries CSV
                </button>
              )}
            </div>
            <div className="divide-y divide-[#E9E7E2]">
              {allEnquiries.length === 0 ? (
                <p className="p-8 text-sm text-[#5C5C5C]">No enquiries submitted yet.</p>
              ) : (
                allEnquiries.map((enq) => (
                  <div key={enq.id} className="p-5 flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <p className="font-serif text-lg">{enq.propertyTitle || 'General Enquiry'}</p>
                      <p className="text-xs text-[#5C5C5C]">
                        {enq.senderName} · {enq.senderEmail} · {enq.senderPhone}
                      </p>
                      <p className="text-sm mt-1">{enq.message}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
                      {canAccessTab('crm') && (
                        <button
                          type="button"
                          disabled={promotingId === enq.id}
                          onClick={() => void handlePromoteEnquiry(enq)}
                          className="px-3 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium disabled:opacity-50 whitespace-nowrap"
                        >
                          {promotingId === enq.id ? 'Promoting...' : 'Promote to CRM'}
                        </button>
                      )}
                      <select
                        value={enq.status}
                        onChange={(e) =>
                          void updateEnquiryStatus(enq.id, e.target.value as EnquiryStatus)
                        }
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
                        aria-label={`Delete enquiry from ${enq.senderName}`}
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

        {/* TAB: SELLER SUBMISSIONS */}
        {tab === 'sellers' && (
          <div className="bg-white border border-[#E9E7E2]">
            <div className="p-5 border-b border-[#E9E7E2]">
              <h2 className="font-serif text-2xl">
                Owner Sell Submissions ({allSubmissions.length})
              </h2>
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
                        void updateSellerSubmissionStatus(
                          sub.id,
                          e.target.value as SellerSubmissionStatus
                        )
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
        )}

        {/* TAB: BROKERS & REGISTERED USERS */}
        {tab === 'brokers' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 bg-white border border-[#E9E7E2] p-6">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#A6864C]">
                  Live Firestore Directory
                </p>
                <h2 className="mt-1 font-serif text-2xl mb-4">Add New Real Broker / Brokerage</h2>
                <form onSubmit={handleAddBroker} className="space-y-3 text-sm">
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Brokerage Firm Name *</label>
                    <input
                      required
                      type="text"
                      value={brFirm}
                      onChange={(e) => setBrFirm(e.target.value)}
                      placeholder="e.g. Colliers India, Savills India"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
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
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Broker Type</label>
                      <select
                        value={brType}
                        onChange={(e) => setBrType(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      >
                        <option value="Institutional IPC">Institutional IPC</option>
                        <option value="RERA Channel Partner">RERA Channel Partner</option>
                        <option value="Ultra-Luxury Specialist">Ultra-Luxury Specialist</option>
                        <option value="Commercial Leasing Specialist">Commercial Leasing Specialist</option>
                        <option value="Residential Brokerage">Residential Brokerage</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Primary City</label>
                      <select
                        value={brCity}
                        onChange={(e) => setBrCity(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      >
                        {cities.map((c) => (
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
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Cities Covered</label>
                    <input
                      type="text"
                      value={brCitiesCovered}
                      onChange={(e) => setBrCitiesCovered(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">RERA Registration</label>
                    <input
                      type="text"
                      value={brRera}
                      onChange={(e) => setBrRera(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Years Experience</label>
                      <input
                        type="number"
                        min={0}
                        value={brExp}
                        onChange={(e) => setBrExp(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Deals Closed</label>
                      <input
                        type="number"
                        min={0}
                        value={brDeals}
                        onChange={(e) => setBrDeals(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] font-mono"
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
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#525252] mb-1">Public Email</label>
                      <input
                        type="email"
                        value={brEmail}
                        onChange={(e) => setBrEmail(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Office HQ Address</label>
                    <input
                      type="text"
                      value={brAddress}
                      onChange={(e) => setBrAddress(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#525252] mb-1">Broker Overview Bio</label>
                    <textarea
                      rows={2}
                      value={brBio}
                      onChange={(e) => setBrBio(e.target.value)}
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingBroker}
                    className="w-full py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-50"
                  >
                    {savingBroker ? 'Publishing...' : 'Publish Real Broker to Directory'}
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 bg-white border border-[#E9E7E2]">
                <div className="p-5 border-b border-[#E9E7E2] flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl">
                      Real Estate Brokers Overview ({agents.length})
                    </h2>
                    <p className="text-xs text-[#5C5C5C] mt-0.5">
                      Live on /brokers and assignable on property listings.
                    </p>
                  </div>
                  <Link to="/brokers" className="text-xs font-medium text-[#A6864C] hover:underline">
                    Open Directory →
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

            {isSuperAdmin && (
              <div className="bg-white border border-[#E9E7E2]">
                <div className="p-5 border-b border-[#E9E7E2]">
                  <h2 className="font-serif text-2xl">
                    Registered Customer & Advisor Accounts ({allUsers.length})
                  </h2>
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
            )}
          </div>
        )}

        {/* TAB: STAFF INVITATIONS & RBAC */}
        {tab === 'staff' && <AdminStaffTab />}

        {/* TAB: SECURITY, BACKUP & AUDIT LOG */}
        {tab === 'security' && <AdminSecurityTab />}
      </div>

      {modalOpen && (
        <PropertyFormModal
          initialProperty={editingProperty}
          prefillDraft={prefillDraft}
          onClose={() => {
            setModalOpen(false);
            setEditingProperty(null);
            setPrefillDraft(null);
          }}
        />
      )}

      {importerOpen && <BulkPropertyImporter onClose={() => setImporterOpen(false)} />}
    </main>
  );
};
