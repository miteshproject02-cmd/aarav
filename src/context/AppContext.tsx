import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  CITY_MARKETS,
  DEFAULT_SITE_CONTENT,
  EDITORIAL_BRAND_IMAGES,
  SAMPLE_AGENTS,
  SAMPLE_PROPERTIES,
} from '../data/sampleData';
import {
  generateReferenceCode,
  generateSafeId,
  hasVerificationEvidence,
  isPubliclyHiddenStatus,
  isVerifiedBadgeEligible,
  normalizeVerificationStatus,
  slugifyCity,
  truncateText,
} from '../lib/format';
import {
  AgentProfile,
  AuditLogEntry,
  CategoryGroup,
  CityMarket,
  ClientRequirement,
  CrmLead,
  CrmStage,
  DirectoryEntity,
  Enquiry,
  EnquiryStatus,
  FinancialTransaction,
  ListingType,
  OfficeDeskEntry,
  OfficeVisitor,
  OfficeVisitorStatus,
  Property,
  PublicRequirement,
  RequirementStatus,
  SellerSubmission,
  SellerSubmissionStatus,
  SiteContent,
  SiteVisit,
  SiteVisitStatus,
  StaffInvite,
  StaffMember,
  StaffRole,
  UserProfile,
  UserRole,
  VerificationRecord,
  VerificationStatus,
} from '../types';

const LOCAL_FAV_KEY = 'aurelia_estates_favorites_v2';
const LOCAL_RECENT_KEY = 'aurelia_estates_recent_v2';
const LOCAL_COMPARE_KEY = 'aurelia_estates_compare_v2';
const STAFF_IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 minutes
const STAFF_WARN_BEFORE_MS = 2 * 60 * 1000; // warn 2 mins before expiry

export type AdminTabKey =
  | 'overview'
  | 'properties'
  | 'verification'
  | 'crm'
  | 'visits'
  | 'finance'
  | 'content'
  | 'cities'
  | 'bulk'
  | 'staff'
  | 'security'
  | 'requirements'
  | 'visitors'
  | 'brokers'
  | 'sellers'
  | 'enquiries';

const ROLE_TAB_ACCESS: Record<StaffRole, AdminTabKey[]> = {
  'Super Admin': [
    'overview',
    'properties',
    'verification',
    'crm',
    'visits',
    'finance',
    'content',
    'cities',
    'bulk',
    'staff',
    'security',
    'requirements',
    'visitors',
    'brokers',
    'sellers',
    'enquiries',
  ],
  'Property Manager': [
    'overview',
    'properties',
    'verification',
    'crm',
    'visits',
    'cities',
    'bulk',
    'requirements',
    'visitors',
    'brokers',
    'sellers',
    'enquiries',
  ],
  'Sales Executive': [
    'overview',
    'crm',
    'visits',
    'requirements',
    'visitors',
    'sellers',
    'enquiries',
  ],
  Accountant: ['overview', 'finance'],
  'Content Manager': ['overview', 'content', 'cities'],
};

type PropertySaveInput = Omit<
  Property,
  'id' | 'createdAt' | 'updatedAt' | 'ownerUid' | 'isLocalOnly'
>;

export interface BulkPropertyUpdateInput {
  verificationStatus?: VerificationStatus;
  availability?: Property['availability'];
  priceAdjustmentPct?: number;
  priceAdjustmentFlat?: number;
  featured?: boolean;
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  currentStaffMember: StaffMember | null;
  currentStaffRole: StaffRole | null;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isAgent: boolean;
  canAccessTab: (tab: AdminTabKey) => boolean;
  sessionExpiringSoon: boolean;
  loadingData: boolean;
  properties: Property[];
  publicProperties: Property[];
  cities: CityMarket[];
  agents: AgentProfile[];
  directoryEntities: DirectoryEntity[];
  siteContent: SiteContent;
  favorites: string[];
  recentlyViewed: string[];
  compareList: string[];
  userEnquiries: Enquiry[];
  userSubmissions: SellerSubmission[];
  userSiteVisits: SiteVisit[];
  userRequirements: ClientRequirement[];
  userOfficeVisits: OfficeVisitor[];
  publicRequirements: PublicRequirement[];
  officeDeskFeed: OfficeDeskEntry[];
  allUsers: UserProfile[];
  allEnquiries: Enquiry[];
  allSubmissions: SellerSubmission[];
  allSiteVisits: SiteVisit[];
  allRequirements: ClientRequirement[];
  allOfficeVisitors: OfficeVisitor[];
  verificationRecords: VerificationRecord[];
  staffMembers: StaffMember[];
  staffInvites: StaffInvite[];
  myPendingInvites: StaffInvite[];
  crmLeads: CrmLead[];
  financialTransactions: FinancialTransaction[];
  auditLogs: AuditLogEntry[];
  quotaExceeded: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  signInWithGoogle: () => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<{ needsVerification: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
  updateUserProfileData: (updates: { name: string; phone: string; city: string; bio: string }) => Promise<void>;
  toggleFavorite: (propertyId: string) => Promise<void>;
  toggleCompare: (propertyId: string) => void;
  clearCompare: () => void;
  recordPropertyVisit: (propertyId: string) => Promise<void>;
  submitEnquiry: (payload: {
    type: 'property' | 'contact';
    propertyId?: string;
    propertyTitle?: string;
    agentUid?: string;
    senderName: string;
    senderEmail: string;
    senderPhone: string;
    message: string;
  }) => Promise<Enquiry>;
  scheduleSiteVisit: (payload: {
    propertyId: string;
    propertyTitle: string;
    city: string;
    agentUid: string;
    agentName: string;
    visitorName: string;
    visitorEmail: string;
    visitorPhone: string;
    visitDate: string;
    visitTimeSlot: string;
    notes: string;
  }) => Promise<SiteVisit>;
  updateSiteVisitStatus: (
    visitId: string,
    status: SiteVisitStatus,
    updates?: { visitDate?: string; visitTimeSlot?: string; notes?: string }
  ) => Promise<void>;
  updateSiteVisitDetails: (
    visitId: string,
    updates: {
      status?: SiteVisitStatus;
      visitDate?: string;
      visitTimeSlot?: string;
      agentUid?: string;
      agentName?: string;
      meetingLocation?: string;
      notes?: string;
      customerFeedback?: string;
      confirmationSentAt?: string;
      confirmationChannel?: string;
    }
  ) => Promise<void>;
  submitClientRequirement: (payload: {
    clientName: string;
    clientPhone: string;
    clientEmail: string;
    listingType: ListingType;
    city: string;
    localities: string;
    categoryGroup: CategoryGroup;
    category: string;
    minBudgetInr: number;
    maxBudgetInr: number;
    minAreaSqFt: number;
    bedrooms: number;
    timeline: string;
    financingMode: string;
    sourceChannel: string;
    notes: string;
    publishToBoard: boolean;
    assignedAgentUid?: string;
    assignedAgentName?: string;
  }) => Promise<ClientRequirement>;
  updateClientRequirement: (
    reqId: string,
    updates: {
      status?: RequirementStatus;
      notes?: string;
      publishToBoard?: boolean;
      assignedAgentUid?: string;
      assignedAgentName?: string;
    }
  ) => Promise<void>;
  deleteClientRequirement: (reqId: string) => Promise<void>;
  logOfficeVisitor: (payload: {
    officeBranch: string;
    visitorName: string;
    visitorPhone: string;
    visitorEmail: string;
    companyName: string;
    visitorType: string;
    visitPurpose: string;
    preferredCity: string;
    budgetSummary: string;
    requirementSummary: string;
    hostAgentUid?: string;
    hostAgentName?: string;
    scheduledDate: string;
    scheduledTime: string;
    status?: OfficeVisitorStatus;
    notes?: string;
  }) => Promise<OfficeVisitor>;
  updateOfficeVisitorStatus: (
    visitorId: string,
    status: OfficeVisitorStatus,
    updates?: { notes?: string; linkedRequirementId?: string }
  ) => Promise<void>;
  deleteOfficeVisitor: (visitorId: string) => Promise<void>;
  submitSellerProperty: (payload: {
    ownerName: string;
    phone: string;
    email: string;
    city: string;
    location: string;
    propertyType: string;
    expectedPriceInr: number;
    description: string;
    images: string[];
  }) => Promise<SellerSubmission>;
  saveProperty: (propertyData: PropertySaveInput, existingId?: string) => Promise<string>;
  bulkImportProperties: (items: PropertySaveInput[]) => Promise<number>;
  bulkUpdateProperties: (ids: string[], updates: BulkPropertyUpdateInput) => Promise<number>;
  updatePropertyVerificationStatus: (
    property: Property,
    newStatus: VerificationStatus,
    notes: string,
    sourceName?: string,
    sourceUrl?: string
  ) => Promise<void>;
  removeExpiredListings: () => Promise<number>;
  deleteProperty: (propertyId: string) => Promise<void>;
  saveDirectoryEntity: (
    entity: Omit<DirectoryEntity, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  deleteDirectoryEntity: (entityId: string) => Promise<void>;
  updateSiteContent: (content: Omit<SiteContent, 'updatedAt'>) => Promise<void>;
  saveAgentProfile: (
    agentData: Omit<AgentProfile, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  deleteAgentProfile: (agentId: string) => Promise<void>;
  updateEnquiryStatus: (enquiryId: string, status: EnquiryStatus) => Promise<void>;
  deleteEnquiry: (enquiryId: string) => Promise<void>;
  updateSellerSubmissionStatus: (submissionId: string, status: SellerSubmissionStatus) => Promise<void>;
  updateUserRole: (targetUid: string, role: UserRole) => Promise<void>;
  seedSampleCatalogToFirestore: () => Promise<number>;
  logAuditEvent: (action: string, targetType: string, targetId: string, summary: string) => Promise<void>;
  createStaffInvite: (payload: {
    name: string;
    email: string;
    phone: string;
    designation: string;
    staffRole: StaffRole;
  }) => Promise<StaffInvite>;
  fetchInviteById: (inviteId: string) => Promise<StaffInvite | null>;
  acceptStaffInvite: (inviteId: string) => Promise<StaffMember>;
  revokeStaffInvite: (inviteId: string) => Promise<void>;
  updateStaffMemberRole: (uid: string, staffRole: StaffRole) => Promise<void>;
  toggleStaffActive: (uid: string, active: boolean) => Promise<void>;
  saveCrmLead: (
    payload: Omit<CrmLead, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  updateCrmLeadStage: (
    leadId: string,
    stage: CrmStage,
    notes?: string,
    followUpDate?: string
  ) => Promise<void>;
  deleteCrmLead: (leadId: string) => Promise<void>;
  promoteEnquiryToCrm: (enquiry: Enquiry) => Promise<string>;
  saveFinancialTransaction: (
    payload: Omit<FinancialTransaction, 'id' | 'recordedByUid' | 'recordedByName' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<string>;
  deleteFinancialTransaction: (txId: string) => Promise<void>;
  exportFullDatabaseBackup: () => Record<string, unknown>;
  restoreDatabaseBackup: (backupPayload: Record<string, unknown>) => Promise<number>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function readLocalList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function cleanOptionalObject<T extends Record<string, unknown>>(obj?: T): Record<string, unknown> | undefined {
  if (!obj || typeof obj !== 'object') return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val === undefined || val === null || val === '') continue;
    if (typeof val === 'number' && (!Number.isFinite(val) || val < 0)) continue;
    cleaned[key] = typeof val === 'string' ? truncateText(val, 160) : val;
  }
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

function sanitizePropertyPayload(
  propertyData: PropertySaveInput,
  id: string,
  canManageFeatured: boolean
) {
  const listingType = propertyData.listingType === 'rent' ? 'rent' : 'buy';
  const salePrice =
    listingType === 'buy'
      ? Math.max(0, Math.min(50000000000, Number(propertyData.priceInr) || 0))
      : 0;
  const monthlyRent =
    listingType === 'rent'
      ? Math.max(
          0,
          Math.min(
            500000000,
            Number(propertyData.monthlyRentInr ?? propertyData.priceInr) || 0
          )
        )
      : 0;
  const securityDeposit =
    listingType === 'rent'
      ? Math.max(0, Math.min(2000000000, Number(propertyData.securityDepositInr) || 0))
      : 0;

  const cleanVilla = cleanOptionalObject(propertyData.villaSpecs as Record<string, unknown> | undefined);
  const cleanOffice = cleanOptionalObject(propertyData.officeSpecs as Record<string, unknown> | undefined);
  const cleanWarehouse = cleanOptionalObject(propertyData.warehouseSpecs as Record<string, unknown> | undefined);
  const cleanApartment = cleanOptionalObject(propertyData.apartmentSpecs as Record<string, unknown> | undefined);

  return {
    id,
    propertyCode: truncateText(propertyData.propertyCode || id, 40),
    title: truncateText(propertyData.title || 'Untitled Property', 180),
    city: truncateText(propertyData.city || 'Indore', 80),
    state: truncateText(propertyData.state || '', 80),
    citySlug: truncateText(propertyData.citySlug || slugifyCity(propertyData.city || 'Indore'), 60),
    locality: truncateText(propertyData.locality || 'Central Corridor', 140),
    address: truncateText(propertyData.address || 'Address available on request', 300),
    pinCode: truncateText(propertyData.pinCode || '', 16),
    googleMapsUrl: truncateText(propertyData.googleMapsUrl || '', 500),
    buildingName: truncateText(propertyData.buildingName || '', 140),
    projectName: truncateText(propertyData.projectName || '', 140),
    developerName: truncateText(propertyData.developerName || '', 140),
    priceInr: salePrice,
    originalPriceInr: Math.max(0, Math.min(50000000000, Number(propertyData.originalPriceInr) || 0)),
    priceRangeLabel: truncateText(propertyData.priceRangeLabel || '', 140),
    maintenanceMonthlyInr: Math.max(0, Math.min(50000000, Number(propertyData.maintenanceMonthlyInr) || 0)),
    brokerageFeeNote: truncateText(propertyData.brokerageFeeNote || '', 120),
    monthlyRentInr: monthlyRent,
    securityDepositInr: securityDeposit,
    priceDisplayOverride: truncateText(propertyData.priceDisplayOverride || '', 100),
    listingType,
    ownershipType: truncateText(propertyData.ownershipType || '', 80),
    categoryGroup: propertyData.categoryGroup || 'Residential',
    category: truncateText(propertyData.category || 'Luxury Villas', 80),
    bedrooms: Math.max(0, Math.min(30, Number(propertyData.bedrooms) || 0)),
    bathrooms: Math.max(0, Math.min(30, Number(propertyData.bathrooms) || 0)),
    areaSqFt: Math.max(0, Math.min(10000000, Number(propertyData.areaSqFt) || 0)),
    carpetAreaSqFt: Math.max(0, Math.min(10000000, Number(propertyData.carpetAreaSqFt) || 0)),
    builtUpAreaSqFt: Math.max(0, Math.min(10000000, Number(propertyData.builtUpAreaSqFt) || 0)),
    parkingSpaces: Math.max(0, Math.min(500, Number(propertyData.parkingSpaces) || 0)),
    floorInfo: truncateText(propertyData.floorInfo || 'Not Disclosed', 100),
    furnishing: propertyData.furnishing || 'Not Disclosed',
    possessionStatus: propertyData.possessionStatus || 'Not Disclosed',
    possessionDate: truncateText(propertyData.possessionDate || '', 40),
    reraNumber: truncateText(propertyData.reraNumber || 'Not disclosed', 80),
    ownershipDocuments: (propertyData.ownershipDocuments || [])
      .map((d) => truncateText(d, 350))
      .filter(Boolean)
      .slice(0, 10),
    nearbyLandmarks: (propertyData.nearbyLandmarks || [])
      .map((l) => truncateText(l, 80))
      .filter(Boolean)
      .slice(0, 12),
    availability: propertyData.availability || 'Verification Pending',
    featured: canManageFeatured ? Boolean(propertyData.featured) : false,
    exclusive: canManageFeatured ? Boolean(propertyData.exclusive) : false,
    isSample: Boolean(propertyData.isSample),
    description: truncateText(
      propertyData.description || 'Verified property details available through AURELIA ESTATES advisory.',
      3500
    ),
    amenities: (propertyData.amenities || [])
      .map((a) => truncateText(a, 80))
      .filter(Boolean)
      .slice(0, 24),
    images: (propertyData.images || []).filter(Boolean).slice(0, 10),
    imageLabels: (propertyData.imageLabels || [])
      .map((lbl) => truncateText(lbl, 60))
      .slice(0, 10),
    videoUrls: (propertyData.videoUrls || [])
      .map((u) => truncateText(u, 500))
      .filter(Boolean)
      .slice(0, 6),
    brochureUrl: truncateText(propertyData.brochureUrl || '', 500),
    floorPlanUrl: truncateText(propertyData.floorPlanUrl || '', 500),
    lat: Number.isFinite(Number(propertyData.lat)) ? Number(propertyData.lat) : 22.7533,
    lng: Number.isFinite(Number(propertyData.lng)) ? Number(propertyData.lng) : 75.8937,
    coordinatesVerified: Boolean(propertyData.coordinatesVerified),
    sourceName: truncateText(propertyData.sourceName || 'AURELIA Advisory Desk', 140),
    sourceUrl: truncateText(propertyData.sourceUrl || '', 500),
    verificationEvidence: truncateText(propertyData.verificationEvidence || '', 1000),
    lastCheckedDate: truncateText(
      propertyData.lastCheckedDate || new Date().toISOString().slice(0, 10),
      40
    ),
    verificationStatus: normalizeVerificationStatus(propertyData.verificationStatus),
    agentId: truncateText(propertyData.agentId || 'broker_aurelia_indore', 128),
    ...(cleanVilla ? { villaSpecs: cleanVilla } : {}),
    ...(cleanOffice ? { officeSpecs: cleanOffice } : {}),
    ...(cleanWarehouse ? { warehouseSpecs: cleanWarehouse } : {}),
    ...(cleanApartment ? { apartmentSpecs: cleanApartment } : {}),
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [currentStaffMember, setCurrentStaffMember] = useState<StaffMember | null>(null);
  const [firestoreProperties, setFirestoreProperties] = useState<Property[]>([]);
  const [firestoreAgents, setFirestoreAgents] = useState<AgentProfile[]>([]);
  const [directoryEntities, setDirectoryEntities] = useState<DirectoryEntity[]>([]);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [loadingData, setLoadingData] = useState(true);

  const [guestFavorites, setGuestFavorites] = useState<string[]>(() => readLocalList(LOCAL_FAV_KEY));
  const [guestRecent, setGuestRecent] = useState<string[]>(() => readLocalList(LOCAL_RECENT_KEY));
  const [compareList, setCompareList] = useState<string[]>(() => readLocalList(LOCAL_COMPARE_KEY).slice(0, 4));

  const [userEnquiries, setUserEnquiries] = useState<Enquiry[]>([]);
  const [userSubmissions, setUserSubmissions] = useState<SellerSubmission[]>([]);
  const [userSiteVisits, setUserSiteVisits] = useState<SiteVisit[]>([]);
  const [userRequirements, setUserRequirements] = useState<ClientRequirement[]>([]);
  const [userOfficeVisits, setUserOfficeVisits] = useState<OfficeVisitor[]>([]);
  const [publicRequirements, setPublicRequirements] = useState<PublicRequirement[]>([]);
  const [officeDeskFeed, setOfficeDeskFeed] = useState<OfficeDeskEntry[]>([]);

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [allEnquiries, setAllEnquiries] = useState<Enquiry[]>([]);
  const [allSubmissions, setAllSubmissions] = useState<SellerSubmission[]>([]);
  const [allSiteVisits, setAllSiteVisits] = useState<SiteVisit[]>([]);
  const [allRequirements, setAllRequirements] = useState<ClientRequirement[]>([]);
  const [allOfficeVisitors, setAllOfficeVisitors] = useState<OfficeVisitor[]>([]);
  const [verificationRecords, setVerificationRecords] = useState<VerificationRecord[]>([]);

  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [staffInvites, setStaffInvites] = useState<StaffInvite[]>([]);
  const [myPendingInvites, setMyPendingInvites] = useState<StaffInvite[]>([]);
  const [crmLeads, setCrmLeads] = useState<CrmLead[]>([]);
  const [financialTransactions, setFinancialTransactions] = useState<FinancialTransaction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [sessionExpiringSoon, setSessionExpiringSoon] = useState(false);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const isBootstrappedAdmin = Boolean(
    firebaseUser?.emailVerified &&
      firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
  );

  const currentStaffRole: StaffRole | null = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return null;
    if (isBootstrappedAdmin) return 'Super Admin';
    if (currentStaffMember && currentStaffMember.active) return currentStaffMember.staffRole;
    return null;
  }, [firebaseUser, isBootstrappedAdmin, currentStaffMember]);

  const isSuperAdmin = currentStaffRole === 'Super Admin';
  const isAdmin = Boolean(currentStaffRole);
  const isAgent = isAdmin || userProfile?.role === 'agent';

  const canManageProperties =
    currentStaffRole === 'Super Admin' || currentStaffRole === 'Property Manager';
  const canSalesOrProperty =
    currentStaffRole === 'Super Admin' ||
    currentStaffRole === 'Sales Executive' ||
    currentStaffRole === 'Property Manager';
  const canManageFinance =
    currentStaffRole === 'Super Admin' || currentStaffRole === 'Accountant';
  const canManageContent =
    currentStaffRole === 'Super Admin' || currentStaffRole === 'Content Manager';
  const canManageCities =
    currentStaffRole === 'Super Admin' ||
    currentStaffRole === 'Property Manager' ||
    currentStaffRole === 'Content Manager';

  const canAccessTab = useCallback(
    (tab: AdminTabKey) => {
      if (!currentStaffRole) return false;
      return ROLE_TAB_ACCESS[currentStaffRole]?.includes(tab) ?? false;
    },
    [currentStaffRole]
  );

  // 30-minute inactivity auto-logout for active staff accounts
  useEffect(() => {
    if (!currentStaffRole || !firebaseUser) {
      setSessionExpiringSoon(false);
      return;
    }

    lastActivityRef.current = Date.now();
    const resetTimer = () => {
      lastActivityRef.current = Date.now();
      setSessionExpiringSoon(false);
    };

    const events: (keyof WindowEventMap)[] = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));

    const interval = window.setInterval(() => {
      const idleMs = Date.now() - lastActivityRef.current;
      if (idleMs >= STAFF_IDLE_LIMIT_MS) {
        void signOut(auth);
        setSessionExpiringSoon(false);
        showToast('Admin session timed out after 30 minutes of inactivity.');
      } else if (idleMs >= STAFF_IDLE_LIMIT_MS - STAFF_WARN_BEFORE_MS) {
        setSessionExpiringSoon(true);
      }
    }, 15000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
      window.clearInterval(interval);
    };
  }, [currentStaffRole, firebaseUser, showToast]);

  // Public real-time listeners: properties, agents, directoryEntities, siteContent
  useEffect(() => {
    let resolvedCount = 0;
    const markLoaded = () => {
      resolvedCount += 1;
      if (resolvedCount >= 2) setLoadingData(false);
    };

    const unsubProps = onSnapshot(
      query(collection(db, 'properties'), orderBy('createdAt', 'desc')),
      (snap) => {
        const items: Property[] = snap.docs.map((d) => ({
          ...(d.data() as Property),
          id: d.id,
          isLocalOnly: false,
        }));
        setFirestoreProperties(items);
        markLoaded();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'properties', false);
        markLoaded();
      }
    );

    const unsubAgents = onSnapshot(
      collection(db, 'agents'),
      (snap) => {
        const items: AgentProfile[] = snap.docs.map((d) => ({
          ...(d.data() as AgentProfile),
          id: d.id,
        }));
        setFirestoreAgents(items);
        markLoaded();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'agents', false);
        markLoaded();
      }
    );

    const unsubDirectory = onSnapshot(
      collection(db, 'directoryEntities'),
      (snap) => {
        const items: DirectoryEntity[] = snap.docs.map((d) => ({
          ...(d.data() as DirectoryEntity),
          id: d.id,
        }));
        setDirectoryEntities(items);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'directoryEntities', false);
      }
    );

    const unsubSite = onSnapshot(
      doc(db, 'siteContent', 'settings'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<SiteContent>;
          const legacyPhones = new Set(['+91 731 402 8800', '+919826000000', '+919820000000', '']);
          const normalizedPhone =
            data.contactPhone && !legacyPhones.has(data.contactPhone.trim())
              ? data.contactPhone
              : DEFAULT_SITE_CONTENT.contactPhone;
          const normalizedWhatsapp =
            data.whatsappNumber && !legacyPhones.has(data.whatsappNumber.trim())
              ? data.whatsappNumber
              : DEFAULT_SITE_CONTENT.whatsappNumber;

          setSiteContent({
            ...DEFAULT_SITE_CONTENT,
            ...data,
            contactPhone: normalizedPhone,
            whatsappNumber: normalizedWhatsapp,
            tagline: data.tagline?.trim() || DEFAULT_SITE_CONTENT.tagline,
            promotionalOffers: Array.isArray(data.promotionalOffers) ? data.promotionalOffers : [],
            testimonials: Array.isArray(data.testimonials) ? data.testimonials : [],
            faqs: Array.isArray(data.faqs) && data.faqs.length > 0 ? data.faqs : DEFAULT_SITE_CONTENT.faqs,
          });
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'siteContent/settings', false);
      }
    );

    const unsubPublicReqs = onSnapshot(
      query(collection(db, 'publicRequirements'), orderBy('createdAt', 'desc')),
      (snap) => {
        setPublicRequirements(
          snap.docs.map((d) => ({ ...(d.data() as PublicRequirement), id: d.id }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'publicRequirements', false);
      }
    );

    const unsubDeskFeed = onSnapshot(
      query(collection(db, 'officeDeskFeed'), orderBy('createdAt', 'desc')),
      (snap) => {
        setOfficeDeskFeed(
          snap.docs.map((d) => ({ ...(d.data() as OfficeDeskEntry), id: d.id }))
        );
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'officeDeskFeed', false);
      }
    );

    return () => {
      unsubProps();
      unsubAgents();
      unsubDirectory();
      unsubSite();
      unsubPublicReqs();
      unsubDeskFeed();
    };
  }, []);

  // Merge Firestore properties with grounded pan-India references (avoid duplicates by id)
  const properties = useMemo(() => {
    const liveIds = new Set(firestoreProperties.map((p) => p.id));
    const fallbackSamples = SAMPLE_PROPERTIES.filter((s) => !liveIds.has(s.id));
    return [...firestoreProperties, ...fallbackSamples];
  }, [firestoreProperties]);

  // Publicly visible catalog (excludes Draft & Archived properties everywhere on public pages)
  const publicProperties = useMemo(
    () => properties.filter((p) => !isPubliclyHiddenStatus(p)),
    [properties]
  );

  // Live CityMarket list merging static base cities with admin-managed directoryEntities ('city' & 'locality')
  const cities = useMemo(() => {
    const bySlug = new Map<string, CityMarket>();
    for (const base of CITY_MARKETS) {
      bySlug.set(base.slug, {
        ...base,
        localities: [...base.localities],
        commercialHubs: [...base.commercialHubs],
        residentialLandmarks: [...base.residentialLandmarks],
      });
    }

    for (const entity of directoryEntities) {
      const slug = entity.citySlug || slugifyCity(entity.city || entity.name);
      if (!slug) continue;
      if (entity.entityType === 'city') {
        const existing = bySlug.get(slug);
        if (!existing) {
          bySlug.set(slug, {
            slug,
            name: entity.city || entity.name,
            state: entity.locality || 'India',
            region: entity.category || 'Pan-India Market',
            tagline: entity.address || `${entity.city || entity.name} Advisory Corridor`,
            overview:
              entity.summary ||
              `Curated residential, commercial, and investment property market in ${entity.city || entity.name}.`,
            localities: [],
            commercialHubs: [],
            residentialLandmarks: [],
            heroBanner: EDITORIAL_BRAND_IMAGES.commercialTower,
            lat: 22.7533,
            lng: 75.8937,
          });
        } else if (entity.summary) {
          existing.overview = entity.summary;
        }
      } else if (entity.entityType === 'locality') {
        const target = bySlug.get(slug);
        if (target && entity.name && !target.localities.includes(entity.name)) {
          target.localities.push(entity.name);
        }
      } else if (entity.entityType === 'building' || entity.entityType === 'project') {
        const target = bySlug.get(slug);
        if (target) {
          if (entity.locality && !target.localities.includes(entity.locality)) {
            target.localities.push(entity.locality);
          }
          if (
            entity.category.toLowerCase().includes('office') ||
            entity.category.toLowerCase().includes('commercial')
          ) {
            if (!target.commercialHubs.includes(entity.name)) {
              target.commercialHubs.push(entity.name);
            }
          } else if (!target.residentialLandmarks.includes(entity.name)) {
            target.residentialLandmarks.push(entity.name);
          }
        }
      }
    }

    const list = Array.from(bySlug.values());
    list.sort((a, b) => {
      if (a.slug === 'indore') return -1;
      if (b.slug === 'indore') return 1;
      return 0;
    });
    return list;
  }, [directoryEntities]);

  const agents = useMemo(() => {
    const liveIds = new Set(firestoreAgents.map((a) => a.id));
    const fallbackSamples = SAMPLE_AGENTS.filter((s) => !liveIds.has(s.id));
    return [...firestoreAgents, ...fallbackSamples];
  }, [firestoreAgents]);

  // Auth state, user profile & own staff membership listener
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubSelfStaff: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubSelfStaff) {
        unsubSelfStaff();
        unsubSelfStaff = null;
      }

      if (!user) {
        setUserProfile(null);
        setCurrentStaffMember(null);
        setUserEnquiries([]);
        setUserSubmissions([]);
        setUserSiteVisits([]);
        setUserRequirements([]);
        setUserOfficeVisits([]);
        setAllUsers([]);
        setAllEnquiries([]);
        setAllSubmissions([]);
        setAllSiteVisits([]);
        setAllRequirements([]);
        setAllOfficeVisitors([]);
        setVerificationRecords([]);
        setStaffMembers([]);
        setStaffInvites([]);
        setMyPendingInvites([]);
        setCrmLeads([]);
        setFinancialTransactions([]);
        setAuditLogs([]);
        setAuthReady(true);
        return;
      }

      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists() && user.emailVerified) {
          const isEmailAdmin =
            user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();
          const mergedFavs = Array.from(new Set(readLocalList(LOCAL_FAV_KEY))).slice(0, 50);
          const mergedRecent = Array.from(new Set(readLocalList(LOCAL_RECENT_KEY))).slice(0, 20);
          const newProfile = {
            uid: user.uid,
            name: truncateText(user.displayName || user.email?.split('@')[0] || 'Client', 120),
            email: truncateText(user.email || 'user@example.com', 160),
            phone: '',
            role: isEmailAdmin ? 'admin' : 'buyer',
            city: '',
            bio: '',
            favorites: mergedFavs,
            recentlyViewed: mergedRecent,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`, false);
      }

      unsubSelfStaff = onSnapshot(
        doc(db, 'staffMembers', user.uid),
        (staffSnap) => {
          if (staffSnap.exists()) {
            setCurrentStaffMember({ ...(staffSnap.data() as StaffMember), uid: staffSnap.id });
          } else {
            setCurrentStaffMember(null);
          }
        },
        () => {
          setCurrentStaffMember(null);
        }
      );

      unsubProfile = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setUserProfile(docSnap.data() as UserProfile);
          } else {
            setUserProfile({
              uid: user.uid,
              name: user.displayName || user.email?.split('@')[0] || 'Client',
              email: user.email || '',
              role:
                user.emailVerified &&
                user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
                  ? 'admin'
                  : 'buyer',
              favorites: guestFavorites,
              recentlyViewed: guestRecent,
            });
          }
          setAuthReady(true);
        },
        (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`, false);
          setAuthReady(true);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubSelfStaff) unsubSelfStaff();
    };
  }, []);

  // Authenticated user's own enquiries, seller submissions, site visits & matching staff invites
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const unsubMyEnquiries = onSnapshot(
      query(collection(db, 'enquiries'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setUserEnquiries(snap.docs.map((d) => ({ ...(d.data() as Enquiry), id: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'enquiries', false)
    );

    const unsubMySubs = onSnapshot(
      query(collection(db, 'sellerSubmissions'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setUserSubmissions(snap.docs.map((d) => ({ ...(d.data() as SellerSubmission), id: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'sellerSubmissions', false)
    );

    const unsubMyVisits = onSnapshot(
      query(collection(db, 'siteVisits'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setUserSiteVisits(snap.docs.map((d) => ({ ...(d.data() as SiteVisit), id: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'siteVisits', false)
    );

    const unsubMyReqs = onSnapshot(
      query(collection(db, 'clientRequirements'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setUserRequirements(snap.docs.map((d) => ({ ...(d.data() as ClientRequirement), id: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'clientRequirements', false)
    );

    const unsubMyOfficeVisits = onSnapshot(
      query(collection(db, 'officeVisitors'), where('userId', '==', firebaseUser.uid)),
      (snap) => {
        setUserOfficeVisits(snap.docs.map((d) => ({ ...(d.data() as OfficeVisitor), id: d.id })));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'officeVisitors', false)
    );

    let unsubMyInvites: (() => void) | null = null;
    if (firebaseUser.emailVerified && firebaseUser.email) {
      unsubMyInvites = onSnapshot(
        query(collection(db, 'staffInvites'), where('email', '==', firebaseUser.email)),
        (snap) => {
          setMyPendingInvites(snap.docs.map((d) => ({ ...(d.data() as StaffInvite), id: d.id })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'staffInvites', false)
      );
    }

    return () => {
      unsubMyEnquiries();
      unsubMySubs();
      unsubMyVisits();
      unsubMyReqs();
      unsubMyOfficeVisits();
      if (unsubMyInvites) unsubMyInvites();
    };
  }, [authReady, firebaseUser]);

  // Role-gated Staff, Admin, CRM, Finance & Audit subscriptions
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const unsubs: (() => void)[] = [];

    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'staffMembers'),
          (snap) => {
            setStaffMembers(snap.docs.map((d) => ({ ...(d.data() as StaffMember), uid: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'staffMembers', false)
        )
      );
    } else {
      setStaffMembers([]);
    }

    if (isSuperAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'staffInvites'), orderBy('createdAt', 'desc')),
          (snap) => {
            setStaffInvites(snap.docs.map((d) => ({ ...(d.data() as StaffInvite), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'staffInvites', false)
        ),
        onSnapshot(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(250)),
          (snap) => {
            setAuditLogs(snap.docs.map((d) => ({ ...(d.data() as AuditLogEntry), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs', false)
        )
      );
    } else {
      setStaffInvites([]);
      setAuditLogs([]);
    }

    if (currentStaffRole === 'Super Admin' || currentStaffRole === 'Sales Executive') {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            setAllUsers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users', false)
        )
      );
    } else {
      setAllUsers([]);
    }

    if (canSalesOrProperty) {
      unsubs.push(
        onSnapshot(
          collection(db, 'enquiries'),
          (snap) => {
            setAllEnquiries(snap.docs.map((d) => ({ ...(d.data() as Enquiry), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'enquiries', false)
        ),
        onSnapshot(
          collection(db, 'sellerSubmissions'),
          (snap) => {
            setAllSubmissions(snap.docs.map((d) => ({ ...(d.data() as SellerSubmission), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'sellerSubmissions', false)
        ),
        onSnapshot(
          collection(db, 'siteVisits'),
          (snap) => {
            setAllSiteVisits(snap.docs.map((d) => ({ ...(d.data() as SiteVisit), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'siteVisits', false)
        ),
        onSnapshot(
          query(collection(db, 'clientRequirements'), orderBy('createdAt', 'desc')),
          (snap) => {
            setAllRequirements(
              snap.docs.map((d) => ({ ...(d.data() as ClientRequirement), id: d.id }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'clientRequirements', false)
        ),
        onSnapshot(
          query(collection(db, 'officeVisitors'), orderBy('createdAt', 'desc')),
          (snap) => {
            setAllOfficeVisitors(
              snap.docs.map((d) => ({ ...(d.data() as OfficeVisitor), id: d.id }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'officeVisitors', false)
        ),
        onSnapshot(
          query(collection(db, 'crmLeads'), orderBy('createdAt', 'desc')),
          (snap) => {
            setCrmLeads(snap.docs.map((d) => ({ ...(d.data() as CrmLead), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'crmLeads', false)
        )
      );
    } else if (isAgent) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'enquiries'), where('agentUid', '==', firebaseUser.uid)),
          (snap) => {
            setAllEnquiries(snap.docs.map((d) => ({ ...(d.data() as Enquiry), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'enquiries', false)
        ),
        onSnapshot(
          query(collection(db, 'siteVisits'), where('agentUid', '==', firebaseUser.uid)),
          (snap) => {
            setAllSiteVisits(snap.docs.map((d) => ({ ...(d.data() as SiteVisit), id: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'siteVisits', false)
        ),
        onSnapshot(
          query(collection(db, 'clientRequirements'), where('assignedAgentUid', '==', firebaseUser.uid)),
          (snap) => {
            setAllRequirements(
              snap.docs.map((d) => ({ ...(d.data() as ClientRequirement), id: d.id }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'clientRequirements', false)
        ),
        onSnapshot(
          query(collection(db, 'officeVisitors'), where('hostAgentUid', '==', firebaseUser.uid)),
          (snap) => {
            setAllOfficeVisitors(
              snap.docs.map((d) => ({ ...(d.data() as OfficeVisitor), id: d.id }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'officeVisitors', false)
        )
      );
      setAllSubmissions([]);
      setCrmLeads([]);
    } else {
      setAllEnquiries([]);
      setAllSubmissions([]);
      setAllSiteVisits([]);
      setAllRequirements([]);
      setAllOfficeVisitors([]);
      setCrmLeads([]);
    }

    if (canManageProperties || isAgent) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'verificationRecords'), orderBy('createdAt', 'desc')),
          (snap) => {
            setVerificationRecords(
              snap.docs.map((d) => ({ ...(d.data() as VerificationRecord), id: d.id }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'verificationRecords', false)
        )
      );
    } else {
      setVerificationRecords([]);
    }

    if (canManageFinance) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'financialTransactions'), orderBy('createdAt', 'desc')),
          (snap) => {
            setFinancialTransactions(
              snap.docs.map((d) => ({ ...(d.data() as FinancialTransaction), id: d.id }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'financialTransactions', false)
        )
      );
    } else {
      setFinancialTransactions([]);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [
    authReady,
    firebaseUser,
    isAdmin,
    isSuperAdmin,
    isAgent,
    currentStaffRole,
    canSalesOrProperty,
    canManageProperties,
    canManageFinance,
  ]);

  const favorites = useMemo(() => {
    return userProfile ? userProfile.favorites || [] : guestFavorites;
  }, [userProfile, guestFavorites]);

  const recentlyViewed = useMemo(() => {
    return userProfile ? userProfile.recentlyViewed || [] : guestRecent;
  }, [userProfile, guestRecent]);

  const logAuditEvent = useCallback(
    async (action: string, targetType: string, targetId: string, summary: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified || !currentStaffRole) return;
      const id = generateSafeId('aud');
      try {
        await setDoc(doc(db, 'auditLogs', id), {
          id,
          actorUid: firebaseUser.uid,
          actorEmail: truncateText(firebaseUser.email || 'staff@aureliaestates.in', 160),
          actorName: truncateText(
            currentStaffMember?.name || userProfile?.name || firebaseUser.displayName || 'Staff',
            120
          ),
          actorRole: currentStaffRole,
          action: truncateText(action, 80),
          targetType: truncateText(targetType, 60),
          targetId: truncateText(targetId, 128),
          summary: truncateText(summary, 400),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `auditLogs/${id}`, false);
      }
    },
    [firebaseUser, currentStaffRole, currentStaffMember, userProfile]
  );

  const toggleCompare = useCallback(
    (propertyId: string) => {
      setCompareList((prev) => {
        const exists = prev.includes(propertyId);
        if (exists) {
          const next = prev.filter((id) => id !== propertyId);
          try {
            localStorage.setItem(LOCAL_COMPARE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          showToast('Removed from property comparison.');
          return next;
        }
        if (prev.length >= 4) {
          showToast('You can compare up to 4 properties at once.');
          return prev;
        }
        const next = [...prev, propertyId];
        try {
          localStorage.setItem(LOCAL_COMPARE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        showToast('Added to side-by-side comparison.');
        return next;
      });
    },
    [showToast]
  );

  const clearCompare = useCallback(() => {
    setCompareList([]);
    try {
      localStorage.removeItem(LOCAL_COMPARE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
    showToast('Welcome to AURELIA ESTATES.');
  }, [showToast]);

  const registerWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: truncateText(name, 120) });
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // ignore throttled verification mail
      }
      showToast('Account created. Please verify your email address for full sync.');
      return { needsVerification: !cred.user.emailVerified };
    },
    [showToast]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      showToast('Signed in successfully.');
    },
    [showToast]
  );

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast('You have been signed out.');
  }, [showToast]);

  const updateUserProfileData = useCallback(
    async (updates: { name: string; phone: string; city: string; bio: string }) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        throw new Error('Please sign in with a verified account to update your profile.');
      }
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        await updateDoc(userRef, {
          name: truncateText(updates.name || 'Client', 120),
          phone: truncateText(updates.phone || '', 32),
          city: truncateText(updates.city || '', 80),
          bio: truncateText(updates.bio || '', 500),
          updatedAt: serverTimestamp(),
        });
        showToast('Profile updated.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
      }
    },
    [firebaseUser, showToast]
  );

  const toggleFavorite = useCallback(
    async (propertyId: string) => {
      const exists = favorites.includes(propertyId);
      const next = exists
        ? favorites.filter((id) => id !== propertyId)
        : [propertyId, ...favorites].slice(0, 50);

      if (!firebaseUser || !firebaseUser.emailVerified || !userProfile) {
        setGuestFavorites(next);
        try {
          localStorage.setItem(LOCAL_FAV_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        showToast(exists ? 'Removed from saved properties.' : 'Property saved.');
        return;
      }

      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        await updateDoc(userRef, {
          favorites: next,
          updatedAt: serverTimestamp(),
        });
        showToast(exists ? 'Removed from saved properties.' : 'Saved to your account.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`, false);
      }
    },
    [favorites, firebaseUser, userProfile, showToast]
  );

  const recordPropertyVisit = useCallback(
    async (propertyId: string) => {
      if (!propertyId) return;
      const next = [propertyId, ...recentlyViewed.filter((id) => id !== propertyId)].slice(0, 20);
      if (recentlyViewed[0] === propertyId) return;

      if (!firebaseUser || !firebaseUser.emailVerified || !userProfile) {
        setGuestRecent(next);
        try {
          localStorage.setItem(LOCAL_RECENT_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return;
      }

      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          recentlyViewed: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`, false);
      }
    },
    [recentlyViewed, firebaseUser, userProfile]
  );

  const submitEnquiry = useCallback(
    async (payload: {
      type: 'property' | 'contact';
      propertyId?: string;
      propertyTitle?: string;
      agentUid?: string;
      senderName: string;
      senderEmail: string;
      senderPhone: string;
      message: string;
    }) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        throw new Error('Please sign in with Google (or a verified account) to submit and track your enquiry.');
      }
      const id = generateSafeId('enq');
      const docData = {
        id,
        type: payload.type,
        propertyId: truncateText(payload.propertyId || '', 128),
        propertyTitle: truncateText(payload.propertyTitle || 'General Advisory Enquiry', 180),
        agentUid: truncateText(payload.agentUid || '', 128),
        userId: firebaseUser.uid,
        senderName: truncateText(payload.senderName, 120),
        senderEmail: truncateText(payload.senderEmail, 160),
        senderPhone: truncateText(payload.senderPhone, 40),
        message: truncateText(payload.message, 2000),
        status: 'New' as EnquiryStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'enquiries', id), docData);
        showToast('Your enquiry has been received by AURELIA ESTATES.');
        return { ...docData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `enquiries/${id}`);
        throw err;
      }
    },
    [firebaseUser, showToast]
  );

  const scheduleSiteVisit = useCallback(
    async (payload: {
      propertyId: string;
      propertyTitle: string;
      city: string;
      agentUid: string;
      agentName: string;
      visitorName: string;
      visitorEmail: string;
      visitorPhone: string;
      visitDate: string;
      visitTimeSlot: string;
      notes: string;
    }) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        throw new Error('Please sign in with a verified account to schedule a site visit.');
      }
      const id = generateSafeId('visit');
      const docData = {
        id,
        propertyId: truncateText(payload.propertyId, 128),
        propertyTitle: truncateText(payload.propertyTitle, 180),
        city: truncateText(payload.city, 80),
        agentUid: truncateText(payload.agentUid || '', 128),
        agentName: truncateText(payload.agentName || 'AURELIA Advisory', 120),
        userId: firebaseUser.uid,
        visitorName: truncateText(payload.visitorName, 120),
        visitorEmail: truncateText(payload.visitorEmail, 160),
        visitorPhone: truncateText(payload.visitorPhone, 40),
        visitDate: truncateText(payload.visitDate, 40),
        visitTimeSlot: truncateText(payload.visitTimeSlot, 60),
        meetingLocation: '',
        notes: truncateText(payload.notes || '', 1000),
        customerFeedback: '',
        confirmationSentAt: '',
        confirmationChannel: '',
        status: 'Requested' as SiteVisitStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'siteVisits', id), docData);
        showToast('Site visit scheduled. Our advisor will confirm shortly.');
        return { ...docData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `siteVisits/${id}`);
        throw err;
      }
    },
    [firebaseUser, showToast]
  );

  const updateSiteVisitDetails = useCallback(
    async (
      visitId: string,
      updates: {
        status?: SiteVisitStatus;
        visitDate?: string;
        visitTimeSlot?: string;
        agentUid?: string;
        agentName?: string;
        meetingLocation?: string;
        notes?: string;
        customerFeedback?: string;
        confirmationSentAt?: string;
        confirmationChannel?: string;
      }
    ) => {
      try {
        const patch: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updates.status) patch.status = updates.status;
        if (updates.visitDate) patch.visitDate = truncateText(updates.visitDate, 40);
        if (updates.visitTimeSlot) patch.visitTimeSlot = truncateText(updates.visitTimeSlot, 60);
        if (typeof updates.agentUid === 'string') patch.agentUid = truncateText(updates.agentUid, 128);
        if (typeof updates.agentName === 'string') patch.agentName = truncateText(updates.agentName, 120);
        if (typeof updates.meetingLocation === 'string') {
          patch.meetingLocation = truncateText(updates.meetingLocation, 240);
        }
        if (typeof updates.notes === 'string') patch.notes = truncateText(updates.notes, 1000);
        if (typeof updates.customerFeedback === 'string') {
          patch.customerFeedback = truncateText(updates.customerFeedback, 1000);
        }
        if (typeof updates.confirmationSentAt === 'string') {
          patch.confirmationSentAt = truncateText(updates.confirmationSentAt, 60);
        }
        if (typeof updates.confirmationChannel === 'string') {
          patch.confirmationChannel = truncateText(updates.confirmationChannel, 40);
        }
        await updateDoc(doc(db, 'siteVisits', visitId), patch);
        void logAuditEvent(
          'UPDATE_SITE_VISIT',
          'siteVisits',
          visitId,
          `Updated site visit (${updates.status || 'details updated'})`
        );
        showToast(updates.status ? `Site visit marked as ${updates.status}.` : 'Site visit details updated.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `siteVisits/${visitId}`);
      }
    },
    [logAuditEvent, showToast]
  );

  const updateSiteVisitStatus = useCallback(
    async (
      visitId: string,
      status: SiteVisitStatus,
      updates?: { visitDate?: string; visitTimeSlot?: string; notes?: string }
    ) => {
      await updateSiteVisitDetails(visitId, {
        status,
        visitDate: updates?.visitDate,
        visitTimeSlot: updates?.visitTimeSlot,
        notes: updates?.notes,
      });
    },
    [updateSiteVisitDetails]
  );

  const submitClientRequirement = useCallback(
    async (payload: {
      clientName: string;
      clientPhone: string;
      clientEmail: string;
      listingType: ListingType;
      city: string;
      localities: string;
      categoryGroup: CategoryGroup;
      category: string;
      minBudgetInr: number;
      maxBudgetInr: number;
      minAreaSqFt: number;
      bedrooms: number;
      timeline: string;
      financingMode: string;
      sourceChannel: string;
      notes: string;
      publishToBoard: boolean;
      assignedAgentUid?: string;
      assignedAgentName?: string;
    }) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        throw new Error('Please sign in with Google (or a verified account) to post your live requirement.');
      }
      const id = generateSafeId('req');
      const referenceCode = generateReferenceCode('REQ');
      const city = truncateText(payload.city || 'Indore', 80);
      const localities = truncateText(payload.localities || 'Any preferred locality', 200);
      const category = truncateText(payload.category || '3 BHK Apartments', 80);
      const minBudgetInr = Math.max(0, Math.min(50000000000, Number(payload.minBudgetInr) || 0));
      const maxBudgetInr = Math.max(0, Math.min(50000000000, Number(payload.maxBudgetInr) || 0));
      const minAreaSqFt = Math.max(0, Math.min(10000000, Number(payload.minAreaSqFt) || 0));
      const bedrooms = Math.max(0, Math.min(30, Number(payload.bedrooms) || 0));
      const timeline = truncateText(payload.timeline || 'Within 30 Days', 60);
      const sourceChannel = truncateText(payload.sourceChannel || 'Website', 60);

      const defaultAgentUid = isAgent && !isAdmin ? firebaseUser.uid : payload.assignedAgentUid || '';
      const defaultAgentName =
        payload.assignedAgentName ||
        (isAgent && !isAdmin ? userProfile?.name || firebaseUser.displayName || 'Advisor' : 'Unassigned');

      const privateDoc = {
        id,
        referenceCode,
        userId: firebaseUser.uid,
        clientName: truncateText(payload.clientName || userProfile?.name || 'Client', 120),
        clientPhone: truncateText(payload.clientPhone || '', 40),
        clientEmail: truncateText(payload.clientEmail || firebaseUser.email || 'client@aureliaestates.in', 160),
        listingType: payload.listingType,
        city,
        localities,
        categoryGroup: payload.categoryGroup,
        category,
        minBudgetInr,
        maxBudgetInr,
        minAreaSqFt,
        bedrooms,
        timeline,
        financingMode: truncateText(payload.financingMode || 'Self-Funded / Home Loan', 60),
        sourceChannel,
        notes: truncateText(payload.notes || '', 2000),
        publishToBoard: Boolean(payload.publishToBoard),
        assignedAgentUid: truncateText(defaultAgentUid, 128),
        assignedAgentName: truncateText(defaultAgentName, 120),
        status: 'New' as RequirementStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'clientRequirements', id), privateDoc);

      if (payload.publishToBoard) {
        const safeSummary = truncateText(
          `${payload.listingType === 'rent' ? 'Lease' : 'Purchase'} requirement for ${category} in ${localities}, ${city} (${timeline}).`,
          400
        );
        batch.set(doc(db, 'publicRequirements', id), {
          id,
          referenceCode,
          userId: firebaseUser.uid,
          listingType: payload.listingType,
          city,
          localities,
          categoryGroup: payload.categoryGroup,
          category,
          minBudgetInr,
          maxBudgetInr,
          minAreaSqFt,
          bedrooms,
          timeline,
          sourceChannel,
          summary: safeSummary,
          status: 'New' as RequirementStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      try {
        await batch.commit();
        showToast(`Requirement ${referenceCode} published live.`);
        return { ...privateDoc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `clientRequirements/${id}`);
        throw err;
      }
    },
    [firebaseUser, isAdmin, isAgent, userProfile, showToast]
  );

  const updateClientRequirement = useCallback(
    async (
      reqId: string,
      updates: {
        status?: RequirementStatus;
        notes?: string;
        publishToBoard?: boolean;
        assignedAgentUid?: string;
        assignedAgentName?: string;
      }
    ) => {
      try {
        const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (updates.status) patch.status = updates.status;
        if (typeof updates.notes === 'string') patch.notes = truncateText(updates.notes, 2000);
        if (typeof updates.publishToBoard === 'boolean') patch.publishToBoard = updates.publishToBoard;
        if (canSalesOrProperty && typeof updates.assignedAgentUid === 'string') {
          patch.assignedAgentUid = truncateText(updates.assignedAgentUid, 128);
        }
        if (canSalesOrProperty && typeof updates.assignedAgentName === 'string') {
          patch.assignedAgentName = truncateText(updates.assignedAgentName, 120);
        }

        await updateDoc(doc(db, 'clientRequirements', reqId), patch);

        const pubRef = doc(db, 'publicRequirements', reqId);
        const pubSnap = await getDoc(pubRef);
        if (pubSnap.exists()) {
          if (updates.publishToBoard === false) {
            await deleteDoc(pubRef);
          } else if (updates.status) {
            await updateDoc(pubRef, {
              status: updates.status,
              updatedAt: serverTimestamp(),
            });
          }
        }
        showToast('Client requirement updated.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `clientRequirements/${reqId}`);
      }
    },
    [canSalesOrProperty, showToast]
  );

  const deleteClientRequirement = useCallback(
    async (reqId: string) => {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'clientRequirements', reqId));
        batch.delete(doc(db, 'publicRequirements', reqId));
        await batch.commit();
        showToast('Client requirement removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `clientRequirements/${reqId}`);
      }
    },
    [showToast]
  );

  const logOfficeVisitor = useCallback(
    async (payload: {
      officeBranch: string;
      visitorName: string;
      visitorPhone: string;
      visitorEmail: string;
      companyName: string;
      visitorType: string;
      visitPurpose: string;
      preferredCity: string;
      budgetSummary: string;
      requirementSummary: string;
      hostAgentUid?: string;
      hostAgentName?: string;
      scheduledDate: string;
      scheduledTime: string;
      status?: OfficeVisitorStatus;
      notes?: string;
    }) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        throw new Error('Please sign in with Google (or a verified account) to book or check in an office visit.');
      }
      const id = generateSafeId('vis');
      const referenceCode = generateReferenceCode('VIS');
      const canCheckInDirectly = canSalesOrProperty || isAgent;
      const status: OfficeVisitorStatus =
        canCheckInDirectly && payload.status ? payload.status : 'Scheduled';
      const nowTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const checkInTime = status === 'Checked In' || status === 'In Meeting' ? nowTime : '';
      const hostAgentUid =
        payload.hostAgentUid || (isAgent && !isAdmin ? firebaseUser.uid : '');
      const hostAgentName =
        payload.hostAgentName ||
        (isAgent && !isAdmin
          ? userProfile?.name || firebaseUser.displayName || 'Advisor'
          : 'AURELIA Reception Desk');

      const privateDoc = {
        id,
        referenceCode,
        userId: firebaseUser.uid,
        officeBranch: truncateText(payload.officeBranch, 140),
        visitorName: truncateText(payload.visitorName || userProfile?.name || 'Visitor', 120),
        visitorPhone: truncateText(payload.visitorPhone || '', 40),
        visitorEmail: truncateText(payload.visitorEmail || firebaseUser.email || '', 160),
        companyName: truncateText(payload.companyName || '', 140),
        visitorType: truncateText(payload.visitorType || 'Walk-In Client', 80),
        visitPurpose: truncateText(payload.visitPurpose || 'Buying Consultation', 120),
        preferredCity: truncateText(payload.preferredCity || 'Indore', 80),
        budgetSummary: truncateText(payload.budgetSummary || 'To be discussed', 120),
        requirementSummary: truncateText(payload.requirementSummary || '', 1000),
        hostAgentUid: truncateText(hostAgentUid, 128),
        hostAgentName: truncateText(hostAgentName, 120),
        scheduledDate: truncateText(
          payload.scheduledDate || new Date().toISOString().slice(0, 10),
          40
        ),
        scheduledTime: truncateText(payload.scheduledTime || nowTime, 60),
        checkInTime,
        checkOutTime: '',
        status,
        notes: truncateText(payload.notes || '', 1500),
        linkedRequirementId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const deskDoc = {
        id,
        referenceCode,
        userId: firebaseUser.uid,
        officeBranch: privateDoc.officeBranch,
        visitorType: privateDoc.visitorType,
        visitPurpose: privateDoc.visitPurpose,
        preferredCity: privateDoc.preferredCity,
        hostAgentName: privateDoc.hostAgentName,
        scheduledDate: privateDoc.scheduledDate,
        scheduledTime: privateDoc.scheduledTime,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'officeVisitors', id), privateDoc);
      batch.set(doc(db, 'officeDeskFeed', id), deskDoc);

      try {
        await batch.commit();
        showToast(
          status === 'Checked In'
            ? `Visitor ${referenceCode} checked in live at reception.`
            : `Office visit ${referenceCode} registered live.`
        );
        return { ...privateDoc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `officeVisitors/${id}`);
        throw err;
      }
    },
    [firebaseUser, canSalesOrProperty, isAdmin, isAgent, userProfile, showToast]
  );

  const updateOfficeVisitorStatus = useCallback(
    async (
      visitorId: string,
      status: OfficeVisitorStatus,
      updates?: { notes?: string; linkedRequirementId?: string }
    ) => {
      const nowTime = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const patch: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (status === 'Checked In' || status === 'In Meeting') {
        patch.checkInTime = nowTime;
      }
      if (status === 'Completed') {
        patch.checkOutTime = nowTime;
      }
      if (typeof updates?.notes === 'string') {
        patch.notes = truncateText(updates.notes, 1500);
      }
      if (typeof updates?.linkedRequirementId === 'string') {
        patch.linkedRequirementId = truncateText(updates.linkedRequirementId, 128);
      }

      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'officeVisitors', visitorId), patch);
        batch.update(doc(db, 'officeDeskFeed', visitorId), {
          status,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(`Office visitor updated to ${status}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `officeVisitors/${visitorId}`);
      }
    },
    [showToast]
  );

  const deleteOfficeVisitor = useCallback(
    async (visitorId: string) => {
      try {
        const batch = writeBatch(db);
        batch.delete(doc(db, 'officeVisitors', visitorId));
        batch.delete(doc(db, 'officeDeskFeed', visitorId));
        await batch.commit();
        showToast('Office visitor log entry deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `officeVisitors/${visitorId}`);
      }
    },
    [showToast]
  );

  const submitSellerProperty = useCallback(
    async (payload: {
      ownerName: string;
      phone: string;
      email: string;
      city: string;
      location: string;
      propertyType: string;
      expectedPriceInr: number;
      description: string;
      images: string[];
    }) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        throw new Error('Please sign in with a verified account to submit your property.');
      }
      const id = generateSafeId('sell');
      const docData = {
        id,
        userId: firebaseUser.uid,
        ownerName: truncateText(payload.ownerName, 120),
        phone: truncateText(payload.phone, 40),
        email: truncateText(payload.email, 160),
        city: truncateText(payload.city, 80),
        location: truncateText(payload.location, 200),
        propertyType: truncateText(payload.propertyType, 80),
        expectedPriceInr: Math.max(1000, Math.min(50000000000, Number(payload.expectedPriceInr) || 1000000)),
        description: truncateText(payload.description, 2500),
        images: payload.images.slice(0, 5),
        status: 'Pending Review' as SellerSubmissionStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'sellerSubmissions', id), docData);
        showToast('Property submitted to the AURELIA ESTATES Advisory Desk.');
        return { ...docData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `sellerSubmissions/${id}`);
        throw err;
      }
    },
    [firebaseUser, showToast]
  );

  const saveProperty = useCallback(
    async (propertyData: PropertySaveInput, existingId?: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) {
        throw new Error('Verified Property Manager or Admin authentication is required.');
      }
      if (!canManageProperties && !isAgent) {
        throw new Error('Your staff role does not have permission to create or modify property listings.');
      }

      const id = existingId || generateSafeId('prop');
      const ref = doc(db, 'properties', id);
      const sanitized = sanitizePropertyPayload(propertyData, id, canManageProperties);

      if (isVerifiedBadgeEligible(sanitized.verificationStatus) && !hasVerificationEvidence(sanitized)) {
        throw new Error(
          'Evidence Required: Provide Source Name + Verification Evidence / Source URL / Ownership Documents before publishing or marking Verified.'
        );
      }

      try {
        const existingSnap = existingId ? await getDoc(ref) : null;
        if (existingSnap && existingSnap.exists()) {
          if (canManageProperties) {
            await updateDoc(ref, {
              ...sanitized,
              updatedAt: serverTimestamp(),
            });
          } else {
            const {
              id: _id,
              featured: _f,
              exclusive: _e,
              isSample: _s,
              agentId: _a,
              verificationStatus: _v,
              ...agentEditable
            } = sanitized;
            await updateDoc(ref, {
              ...agentEditable,
              updatedAt: serverTimestamp(),
            });
          }
          void logAuditEvent('UPDATE_PROPERTY', 'properties', id, `Updated listing "${sanitized.title}" (${sanitized.verificationStatus})`);
          showToast('Property listing updated.');
        } else {
          await setDoc(ref, {
            ...sanitized,
            ownerUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          void logAuditEvent('CREATE_PROPERTY', 'properties', id, `Created listing "${sanitized.title}" (${sanitized.verificationStatus})`);
          showToast(
            sanitized.verificationStatus === 'Draft'
              ? 'Property saved as Draft.'
              : 'Property listing saved.'
          );
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `properties/${id}`);
        throw err;
      }
    },
    [firebaseUser, canManageProperties, isAgent, logAuditEvent, showToast]
  );

  const bulkImportProperties = useCallback(
    async (items: PropertySaveInput[]) => {
      if (!firebaseUser || !canManageProperties) {
        throw new Error('Super Admin or Property Manager privileges required for bulk import.');
      }
      if (items.length === 0) return 0;
      const batch = writeBatch(db);
      let imported = 0;

      for (const item of items.slice(0, 100)) {
        const id = generateSafeId('imp');
        // Safety gate: bulk imports start as Draft or Verification Pending until reviewed
        const safeStatus =
          item.verificationStatus === 'Draft' ? 'Draft' : 'Verification Pending';
        const sanitized = sanitizePropertyPayload(
          {
            ...item,
            verificationStatus: safeStatus,
            availability: safeStatus === 'Draft' ? 'Draft' : 'Verification Pending',
          },
          id,
          true
        );
        batch.set(doc(db, 'properties', id), {
          ...sanitized,
          ownerUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        imported += 1;
      }

      try {
        await batch.commit();
        void logAuditEvent(
          'BULK_IMPORT_PROPERTIES',
          'properties',
          'batch',
          `Bulk imported ${imported} listings as Verification Pending / Draft`
        );
        showToast(`Imported ${imported} property record${imported === 1 ? '' : 's'} (pending verification).`);
        return imported;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'properties');
        throw err;
      }
    },
    [firebaseUser, canManageProperties, logAuditEvent, showToast]
  );

  const bulkUpdateProperties = useCallback(
    async (ids: string[], updates: BulkPropertyUpdateInput) => {
      if (!firebaseUser || !canManageProperties) {
        throw new Error('Super Admin or Property Manager privileges required for bulk updates.');
      }
      if (ids.length === 0) return 0;

      const targets = properties.filter((p) => ids.includes(p.id));
      let updatedCount = 0;
      let skippedEvidence = 0;
      const batch = writeBatch(db);

      for (const prop of targets.slice(0, 100)) {
        const targetStatus = updates.verificationStatus
          ? normalizeVerificationStatus(updates.verificationStatus)
          : prop.verificationStatus;

        if (isVerifiedBadgeEligible(targetStatus) && !hasVerificationEvidence(prop)) {
          skippedEvidence += 1;
          continue;
        }

        const nextAvailability = updates.availability
          ? updates.availability
          : targetStatus === 'Archived'
            ? 'Archived'
            : targetStatus === 'Draft'
              ? 'Draft'
              : targetStatus === 'Sold'
                ? 'Sold'
                : targetStatus === 'Rented'
                  ? 'Rented'
                  : targetStatus === 'Unavailable' || targetStatus === 'Currently Unavailable'
                    ? 'Unavailable'
                    : targetStatus === 'Reserved'
                      ? 'Reserved'
                      : isVerifiedBadgeEligible(targetStatus)
                        ? 'Available'
                        : prop.availability;

        let nextSalePrice = prop.priceInr;
        let nextRentPrice = prop.monthlyRentInr || prop.priceInr;
        if (typeof updates.priceAdjustmentPct === 'number' && Number.isFinite(updates.priceAdjustmentPct) && updates.priceAdjustmentPct !== 0) {
          const factor = 1 + updates.priceAdjustmentPct / 100;
          if (prop.listingType === 'rent') {
            nextRentPrice = Math.max(0, Math.round(nextRentPrice * factor));
          } else {
            nextSalePrice = Math.max(0, Math.round(nextSalePrice * factor));
          }
        }
        if (typeof updates.priceAdjustmentFlat === 'number' && Number.isFinite(updates.priceAdjustmentFlat) && updates.priceAdjustmentFlat !== 0) {
          if (prop.listingType === 'rent') {
            nextRentPrice = Math.max(0, Math.round(nextRentPrice + updates.priceAdjustmentFlat));
          } else {
            nextSalePrice = Math.max(0, Math.round(nextSalePrice + updates.priceAdjustmentFlat));
          }
        }

        const propRef = doc(db, 'properties', prop.id);
        if (prop.isLocalOnly) {
          const { isLocalOnly: _omit, createdAt: _c, updatedAt: _u, ownerUid: _o, ...rest } = prop;
          const sanitized = sanitizePropertyPayload(
            {
              ...rest,
              verificationStatus: targetStatus,
              availability: nextAvailability,
              priceInr: prop.listingType === 'buy' ? nextSalePrice : 0,
              monthlyRentInr: prop.listingType === 'rent' ? nextRentPrice : 0,
              featured: typeof updates.featured === 'boolean' ? updates.featured : prop.featured,
            },
            prop.id,
            true
          );
          batch.set(propRef, {
            ...sanitized,
            ownerUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          const patch: Record<string, unknown> = {
            verificationStatus: targetStatus,
            availability: nextAvailability,
            updatedAt: serverTimestamp(),
          };
          if (prop.listingType === 'buy') patch.priceInr = nextSalePrice;
          if (prop.listingType === 'rent') patch.monthlyRentInr = nextRentPrice;
          if (typeof updates.featured === 'boolean') patch.featured = updates.featured;
          batch.update(propRef, patch);
        }
        updatedCount += 1;
      }

      if (updatedCount === 0 && skippedEvidence > 0) {
        throw new Error(
          `${skippedEvidence} selected listing(s) lack verification evidence (source & evidence notes). Add verification evidence first.`
        );
      }

      try {
        await batch.commit();
        void logAuditEvent(
          'BULK_UPDATE_PROPERTIES',
          'properties',
          'batch',
          `Bulk updated ${updatedCount} properties${skippedEvidence ? ` (${skippedEvidence} skipped lacking evidence)` : ''}`
        );
        showToast(
          `Updated ${updatedCount} listing${updatedCount === 1 ? '' : 's'}${skippedEvidence ? ` · ${skippedEvidence} skipped (missing evidence)` : ''}.`
        );
        return updatedCount;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'properties');
        throw err;
      }
    },
    [firebaseUser, canManageProperties, properties, logAuditEvent, showToast]
  );

  const updatePropertyVerificationStatus = useCallback(
    async (
      property: Property,
      newStatus: VerificationStatus,
      notes: string,
      sourceName?: string,
      sourceUrl?: string
    ) => {
      if (!firebaseUser || !canManageProperties) {
        throw new Error('Property Manager or Super Admin privileges required to update verification status.');
      }
      const today = new Date().toISOString().slice(0, 10);
      const propRef = doc(db, 'properties', property.id);
      const recordId = generateSafeId('ver');
      const normalizedStatus = normalizeVerificationStatus(newStatus);
      const mergedForEvidence = {
        ...property,
        sourceName: sourceName ?? property.sourceName,
        sourceUrl: sourceUrl ?? property.sourceUrl,
        verificationEvidence: notes.trim() || property.verificationEvidence,
      };

      if (isVerifiedBadgeEligible(normalizedStatus) && !hasVerificationEvidence(mergedForEvidence)) {
        throw new Error(
          'Verification Evidence Required: Provide Source Name and Evidence Notes, Source URL, or Ownership Documents before verifying/publishing.'
        );
      }

      try {
        const snap = await getDoc(propRef);
        const nextAvailability: Property['availability'] =
          normalizedStatus === 'Draft'
            ? 'Draft'
            : normalizedStatus === 'Archived'
              ? 'Archived'
              : normalizedStatus === 'Sold'
                ? 'Sold'
                : normalizedStatus === 'Rented'
                  ? 'Rented'
                  : normalizedStatus === 'Reserved'
                    ? 'Reserved'
                    : normalizedStatus === 'Unavailable' || normalizedStatus === 'Currently Unavailable'
                      ? 'Unavailable'
                      : isVerifiedBadgeEligible(normalizedStatus)
                        ? property.availability === 'Verification Pending' ||
                          property.availability === 'Draft' ||
                          property.availability === 'Archived' ||
                          property.availability === 'Sold' ||
                          property.availability === 'Rented' ||
                          property.availability === 'Currently Unavailable' ||
                          property.availability === 'Unavailable'
                          ? 'Available'
                          : property.availability
                        : 'Verification Pending';

        const effectiveSourceName = truncateText(
          sourceName || property.sourceName || 'Admin Verification',
          140
        );
        const effectiveSourceUrl = truncateText(sourceUrl ?? property.sourceUrl ?? '', 500);
        const effectiveEvidence = truncateText(
          notes.trim() || property.verificationEvidence || '',
          1000
        );

        if (snap.exists()) {
          await updateDoc(propRef, {
            verificationStatus: normalizedStatus,
            availability: nextAvailability,
            lastCheckedDate: today,
            sourceName: effectiveSourceName,
            sourceUrl: effectiveSourceUrl,
            verificationEvidence: effectiveEvidence,
            updatedAt: serverTimestamp(),
          });
        } else {
          const { isLocalOnly: _omit, createdAt: _c, updatedAt: _u, ownerUid: _o, ...rest } = property;
          const sanitized = sanitizePropertyPayload(
            {
              ...rest,
              verificationStatus: normalizedStatus,
              availability: nextAvailability,
              lastCheckedDate: today,
              sourceName: effectiveSourceName,
              sourceUrl: effectiveSourceUrl,
              verificationEvidence: effectiveEvidence,
            },
            property.id,
            true
          );
          await setDoc(propRef, {
            ...sanitized,
            ownerUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        await setDoc(doc(db, 'verificationRecords', recordId), {
          id: recordId,
          propertyId: property.id,
          propertyTitle: truncateText(property.title, 180),
          previousStatus: property.verificationStatus || 'Verification Pending',
          newStatus: normalizedStatus,
          sourceName: effectiveSourceName,
          sourceUrl: effectiveSourceUrl,
          notes: truncateText(notes || `Status updated to ${normalizedStatus}`, 1000),
          verifiedByUid: firebaseUser.uid,
          verifiedByEmail: truncateText(firebaseUser.email || 'admin@aureliaestates.in', 160),
          createdAt: serverTimestamp(),
        });

        void logAuditEvent(
          'VERIFY_PROPERTY_STATUS',
          'properties',
          property.id,
          `Marked "${property.title}" as ${normalizedStatus}`
        );
        showToast(`Listing marked as ${normalizedStatus}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `properties/${property.id}`);
        throw err;
      }
    },
    [firebaseUser, canManageProperties, logAuditEvent, showToast]
  );

  const removeExpiredListings = useCallback(async () => {
    if (!firebaseUser || !canManageProperties) {
      throw new Error('Property Manager or Super Admin privileges required.');
    }
    const expiredDocs = firestoreProperties.filter(
      (p) =>
        p.verificationStatus === 'Expired' ||
        p.verificationStatus === 'Currently Unavailable' ||
        p.verificationStatus === 'Unavailable'
    );
    if (expiredDocs.length === 0) {
      showToast('No unavailable or expired Firestore listings to remove.');
      return 0;
    }
    const batch = writeBatch(db);
    for (const item of expiredDocs) {
      batch.delete(doc(db, 'properties', item.id));
    }
    try {
      await batch.commit();
      void logAuditEvent(
        'REMOVE_EXPIRED_LISTINGS',
        'properties',
        'batch',
        `Removed ${expiredDocs.length} unavailable/expired listings`
      );
      showToast(`Removed ${expiredDocs.length} unavailable listing${expiredDocs.length === 1 ? '' : 's'}.`);
      return expiredDocs.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'properties');
      throw err;
    }
  }, [firebaseUser, canManageProperties, firestoreProperties, logAuditEvent, showToast]);

  const deleteProperty = useCallback(
    async (propertyId: string) => {
      try {
        await deleteDoc(doc(db, 'properties', propertyId));
        void logAuditEvent('DELETE_PROPERTY', 'properties', propertyId, `Deleted listing ${propertyId}`);
        showToast('Property listing deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `properties/${propertyId}`);
      }
    },
    [logAuditEvent, showToast]
  );

  const saveDirectoryEntity = useCallback(
    async (entity: Omit<DirectoryEntity, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!firebaseUser || !canManageCities) {
        throw new Error('Admin privileges required.');
      }
      const id = existingId || generateSafeId(entity.entityType);
      const ref = doc(db, 'directoryEntities', id);
      const payload = {
        id,
        entityType: entity.entityType,
        name: truncateText(entity.name, 160),
        city: truncateText(entity.city || '', 80),
        citySlug: truncateText(entity.citySlug || slugifyCity(entity.city || entity.name), 60),
        locality: truncateText(entity.locality || '', 140),
        address: truncateText(entity.address || '', 300),
        pinCode: truncateText(entity.pinCode || '', 16),
        developerName: truncateText(entity.developerName || '', 140),
        category: truncateText(entity.category || '', 80),
        summary: truncateText(entity.summary || '', 1200),
        status: truncateText(entity.status || 'Active', 60),
        sourceUrl: truncateText(entity.sourceUrl || '', 500),
      };
      try {
        const snap = existingId ? await getDoc(ref) : null;
        if (snap && snap.exists()) {
          await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
          void logAuditEvent('UPDATE_DIRECTORY_ENTITY', 'directoryEntities', id, `Updated ${entity.entityType}: ${entity.name}`);
          showToast('City & locality entry updated.');
        } else {
          await setDoc(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          void logAuditEvent('CREATE_DIRECTORY_ENTITY', 'directoryEntities', id, `Added ${entity.entityType}: ${entity.name}`);
          showToast('City & locality entry added.');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `directoryEntities/${id}`);
      }
    },
    [firebaseUser, canManageCities, logAuditEvent, showToast]
  );

  const deleteDirectoryEntity = useCallback(
    async (entityId: string) => {
      try {
        await deleteDoc(doc(db, 'directoryEntities', entityId));
        void logAuditEvent('DELETE_DIRECTORY_ENTITY', 'directoryEntities', entityId, `Deleted directory entry ${entityId}`);
        showToast('Directory entry removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `directoryEntities/${entityId}`);
      }
    },
    [logAuditEvent, showToast]
  );

  const updateSiteContent = useCallback(
    async (content: Omit<SiteContent, 'updatedAt'>) => {
      if (!firebaseUser || !canManageContent) {
        throw new Error('Content Manager or Super Admin privileges required.');
      }
      const payload = {
        heroHeading: truncateText(content.heroHeading, 200),
        heroSubheading: truncateText(content.heroSubheading, 400),
        tagline: truncateText(content.tagline, 160),
        contactEmail: truncateText(content.contactEmail, 160),
        contactPhone: truncateText(content.contactPhone, 60),
        whatsappNumber: truncateText(content.whatsappNumber, 60),
        officeAddress: truncateText(content.officeAddress, 300),
        officeLat: Number(content.officeLat) || 22.7533,
        officeLng: Number(content.officeLng) || 75.8937,
        categories: content.categories.map((c) => truncateText(c, 80)).filter(Boolean).slice(0, 40),
        companyLogoUrl: truncateText(content.companyLogoUrl || '', 300000),
        bannerImageUrl: truncateText(content.bannerImageUrl || '', 300000),
        bannerCtaLabel: truncateText(content.bannerCtaLabel || '', 80),
        bannerCtaLink: truncateText(content.bannerCtaLink || '/properties', 160),
        aboutHeading: truncateText(content.aboutHeading || '', 200),
        aboutBody: truncateText(content.aboutBody || '', 3000),
        directorName: truncateText(content.directorName || 'Arun Khandelwal', 120),
        directorDesignation: truncateText(content.directorDesignation || 'Owner & Director', 120),
        directorBio: truncateText(content.directorBio || '', 1500),
        announcementText: truncateText(content.announcementText || '', 300),
        announcementActive: Boolean(content.announcementActive),
        promotionalOffers: (content.promotionalOffers || []).slice(0, 15).map((offer) => ({
          id: truncateText(offer.id || generateSafeId('off'), 64),
          title: truncateText(offer.title || '', 120),
          subtitle: truncateText(offer.subtitle || '', 280),
          badgeText: truncateText(offer.badgeText || '', 60),
          city: truncateText(offer.city || '', 80),
          ctaLabel: truncateText(offer.ctaLabel || '', 60),
          validUntil: truncateText(offer.validUntil || '', 40),
          active: Boolean(offer.active),
        })),
        testimonials: (content.testimonials || []).slice(0, 20).map((t) => ({
          id: truncateText(t.id || generateSafeId('testi'), 64),
          clientName: truncateText(t.clientName || '', 120),
          city: truncateText(t.city || '', 80),
          clientRole: truncateText(t.clientRole || '', 120),
          quote: truncateText(t.quote || '', 600),
          active: t.active !== false,
        })),
        faqs: (content.faqs || []).slice(0, 30).map((f) => ({
          id: truncateText(f.id || generateSafeId('faq'), 64),
          question: truncateText(f.question || '', 240),
          answer: truncateText(f.answer || '', 1000),
        })),
        privacyPolicy: truncateText(content.privacyPolicy || '', 8000),
        termsAndConditions: truncateText(content.termsAndConditions || '', 8000),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'siteContent', 'settings'), payload);
        void logAuditEvent('UPDATE_SITE_CONTENT', 'siteContent', 'settings', 'Updated website CMS content & policies');
        showToast('Website content, CMS sections & policies updated.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'siteContent/settings');
      }
    },
    [firebaseUser, canManageContent, logAuditEvent, showToast]
  );

  const saveAgentProfile = useCallback(
    async (agentData: Omit<AgentProfile, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const id = existingId || generateSafeId('agent');
      const ref = doc(db, 'agents', id);
      const snap = existingId ? await getDoc(ref) : null;
      const sanitized = {
        id,
        uid: truncateText(agentData.uid || id, 128),
        name: truncateText(agentData.name, 120),
        brokerageFirm: truncateText(agentData.brokerageFirm || agentData.name, 140),
        brokerType: truncateText(agentData.brokerType || 'RERA Channel Partner', 60),
        title: truncateText(agentData.title, 140),
        city: truncateText(agentData.city, 80),
        citiesCovered: (agentData.citiesCovered && agentData.citiesCovered.length > 0
          ? agentData.citiesCovered
          : [agentData.city]
        )
          .map((c) => truncateText(c, 60))
          .filter(Boolean)
          .slice(0, 15),
        reraNumber: truncateText(agentData.reraNumber || 'State RERA Registered', 100),
        officeAddress: truncateText(agentData.officeAddress || '', 260),
        website: truncateText(agentData.website || '', 240),
        specialty: truncateText(agentData.specialty || '', 200),
        experienceYears: Math.max(0, Math.min(100, Number(agentData.experienceYears) || 1)),
        dealsClosed: Math.max(0, Math.min(1000000, Number(agentData.dealsClosed) || 0)),
        rating: Math.max(0, Math.min(5, Number(agentData.rating) || 4.8)),
        languages: (agentData.languages && agentData.languages.length > 0
          ? agentData.languages
          : ['English', 'Hindi']
        )
          .map((l) => truncateText(l, 40))
          .filter(Boolean)
          .slice(0, 10),
        publicPhone: truncateText(agentData.publicPhone || '', 40),
        publicEmail: truncateText(agentData.publicEmail || '', 160),
        whatsapp: truncateText(agentData.whatsapp || '', 40),
        bio: truncateText(agentData.bio || '', 900),
        active: Boolean(agentData.active),
      };

      try {
        if (snap && snap.exists()) {
          if (canManageProperties) {
            await updateDoc(ref, {
              ...sanitized,
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(ref, {
              name: sanitized.name,
              brokerageFirm: sanitized.brokerageFirm,
              brokerType: sanitized.brokerType,
              title: sanitized.title,
              city: sanitized.city,
              citiesCovered: sanitized.citiesCovered,
              reraNumber: sanitized.reraNumber,
              officeAddress: sanitized.officeAddress,
              website: sanitized.website,
              specialty: sanitized.specialty,
              experienceYears: sanitized.experienceYears,
              publicPhone: sanitized.publicPhone,
              publicEmail: sanitized.publicEmail,
              whatsapp: sanitized.whatsapp,
              bio: sanitized.bio,
              updatedAt: serverTimestamp(),
            });
          }
          showToast('Broker profile updated.');
        } else {
          await setDoc(ref, {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          showToast('New broker added to live directory.');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `agents/${id}`);
      }
    },
    [canManageProperties, showToast]
  );

  const deleteAgentProfile = useCallback(
    async (agentId: string) => {
      try {
        await deleteDoc(doc(db, 'agents', agentId));
        showToast('Advisor removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `agents/${agentId}`);
      }
    },
    [showToast]
  );

  const updateEnquiryStatus = useCallback(
    async (enquiryId: string, status: EnquiryStatus) => {
      try {
        await updateDoc(doc(db, 'enquiries', enquiryId), {
          status,
          updatedAt: serverTimestamp(),
        });
        void logAuditEvent('UPDATE_ENQUIRY_STATUS', 'enquiries', enquiryId, `Marked enquiry ${enquiryId} as ${status}`);
        showToast(`Enquiry marked as ${status}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `enquiries/${enquiryId}`);
      }
    },
    [logAuditEvent, showToast]
  );

  const deleteEnquiry = useCallback(
    async (enquiryId: string) => {
      try {
        await deleteDoc(doc(db, 'enquiries', enquiryId));
        showToast('Enquiry deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `enquiries/${enquiryId}`);
      }
    },
    [showToast]
  );

  const updateSellerSubmissionStatus = useCallback(
    async (submissionId: string, status: SellerSubmissionStatus) => {
      try {
        await updateDoc(doc(db, 'sellerSubmissions', submissionId), {
          status,
          updatedAt: serverTimestamp(),
        });
        showToast(`Submission marked as ${status}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `sellerSubmissions/${submissionId}`);
      }
    },
    [showToast]
  );

  const updateUserRole = useCallback(
    async (targetUid: string, role: UserRole) => {
      try {
        await updateDoc(doc(db, 'users', targetUid), {
          role,
          updatedAt: serverTimestamp(),
        });
        void logAuditEvent('UPDATE_USER_ROLE', 'users', targetUid, `Changed user role to ${role}`);
        showToast(`User role updated to ${role}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
      }
    },
    [logAuditEvent, showToast]
  );

  const seedSampleCatalogToFirestore = useCallback(async () => {
    if (!firebaseUser || !canManageProperties) {
      throw new Error('Property Manager or Super Admin privileges required to sync catalog.');
    }
    const batch = writeBatch(db);
    let count = 0;

    const existingProps = await getDocs(collection(db, 'properties'));
    const existingPropIds = new Set(existingProps.docs.map((d) => d.id));

    for (const sample of SAMPLE_PROPERTIES) {
      if (!existingPropIds.has(sample.id)) {
        const { isLocalOnly: _omit, createdAt: _c, updatedAt: _u, ownerUid: _o, ...rest } = sample;
        const sanitized = sanitizePropertyPayload(rest, sample.id, true);
        batch.set(doc(db, 'properties', sample.id), {
          ...sanitized,
          ownerUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        count += 1;
      }
    }

    const existingAgents = await getDocs(collection(db, 'agents'));
    const existingAgentIds = new Set(existingAgents.docs.map((d) => d.id));

    for (const agent of SAMPLE_AGENTS) {
      if (!existingAgentIds.has(agent.id)) {
        batch.set(doc(db, 'agents', agent.id), {
          ...agent,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const siteSnap = await getDoc(doc(db, 'siteContent', 'settings'));
    if (!siteSnap.exists()) {
      batch.set(doc(db, 'siteContent', 'settings'), {
        ...DEFAULT_SITE_CONTENT,
        updatedAt: serverTimestamp(),
      });
    }

    try {
      await batch.commit();
      showToast(
        count > 0
          ? `Synced ${count} pan-India reference records and advisors to Firestore.`
          : 'Pan-India reference catalog is already synchronized with Firestore.'
      );
      return count;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'properties');
      throw err;
    }
  }, [firebaseUser, canManageProperties, showToast]);

  // Staff Invite & RBAC Management
  const createStaffInvite = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      designation: string;
      staffRole: StaffRole;
    }) => {
      if (!firebaseUser || !isSuperAdmin) {
        throw new Error('Only Super Admin can invite staff members.');
      }
      const id = generateSafeId('inv');
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const docData = {
        id,
        email: truncateText(payload.email.trim().toLowerCase(), 160),
        name: truncateText(payload.name, 120),
        phone: truncateText(payload.phone || '', 40),
        designation: truncateText(payload.designation || payload.staffRole, 140),
        staffRole: payload.staffRole,
        status: 'Pending' as const,
        invitedByUid: firebaseUser.uid,
        invitedByEmail: truncateText(firebaseUser.email || BOOTSTRAPPED_ADMIN_EMAIL, 160),
        acceptedUid: '',
        expiresAt,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'staffInvites', id), docData);
        void logAuditEvent(
          'CREATE_STAFF_INVITE',
          'staffInvites',
          id,
          `Invited ${docData.email} as ${docData.staffRole}`
        );
        showToast(`Invitation created for ${docData.email} (${docData.staffRole}).`);
        return { ...docData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `staffInvites/${id}`);
        throw err;
      }
    },
    [firebaseUser, isSuperAdmin, logAuditEvent, showToast]
  );

  const fetchInviteById = useCallback(async (inviteId: string) => {
    try {
      const snap = await getDoc(doc(db, 'staffInvites', inviteId));
      if (!snap.exists()) return null;
      return { ...(snap.data() as StaffInvite), id: snap.id };
    } catch {
      return null;
    }
  }, []);

  const acceptStaffInvite = useCallback(
    async (inviteId: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified || !firebaseUser.email) {
        throw new Error('Please sign in and verify your email address before accepting a staff invite.');
      }
      const inviteRef = doc(db, 'staffInvites', inviteId);
      const snap = await getDoc(inviteRef);
      if (!snap.exists()) {
        throw new Error('Invitation link is invalid or does not exist.');
      }
      const invite = { ...(snap.data() as StaffInvite), id: snap.id };
      if (invite.status !== 'Pending') {
        throw new Error(`This invitation is already ${invite.status}.`);
      }
      if (invite.email.toLowerCase() !== firebaseUser.email.toLowerCase()) {
        throw new Error(`This invitation was issued for ${invite.email}. Sign in with that verified email.`);
      }
      if (invite.expiresAt && new Date(invite.expiresAt).getTime() < Date.now()) {
        throw new Error('This invitation has expired. Request a new invite from Arun Khandelwal.');
      }

      const staffDoc: Record<string, unknown> = {
        uid: firebaseUser.uid,
        name: truncateText(invite.name || firebaseUser.displayName || 'Team Member', 120),
        email: truncateText(firebaseUser.email.toLowerCase(), 160),
        phone: truncateText(invite.phone || '', 40),
        designation: truncateText(invite.designation || invite.staffRole, 140),
        staffRole: invite.staffRole,
        active: true,
        invitedByUid: invite.invitedByUid,
        invitedByEmail: invite.invitedByEmail,
        inviteId: invite.id,
        mfaEnabled: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'staffMembers', firebaseUser.uid), staffDoc);
      batch.update(inviteRef, {
        status: 'Accepted',
        acceptedUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        showToast(`Welcome aboard! Role assigned: ${invite.staffRole}.`);
        return {
          ...(staffDoc as unknown as StaffMember),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `staffMembers/${firebaseUser.uid}`);
        throw err;
      }
    },
    [firebaseUser, showToast]
  );

  const revokeStaffInvite = useCallback(
    async (inviteId: string) => {
      if (!firebaseUser || !isSuperAdmin) throw new Error('Super Admin required.');
      try {
        await updateDoc(doc(db, 'staffInvites', inviteId), {
          status: 'Revoked',
          updatedAt: serverTimestamp(),
        });
        void logAuditEvent('REVOKE_STAFF_INVITE', 'staffInvites', inviteId, `Revoked invite ${inviteId}`);
        showToast('Staff invitation revoked.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `staffInvites/${inviteId}`);
      }
    },
    [firebaseUser, isSuperAdmin, logAuditEvent, showToast]
  );

  const updateStaffMemberRole = useCallback(
    async (uid: string, staffRole: StaffRole) => {
      if (!firebaseUser || !isSuperAdmin) throw new Error('Super Admin required.');
      try {
        await updateDoc(doc(db, 'staffMembers', uid), {
          staffRole,
          updatedAt: serverTimestamp(),
        });
        void logAuditEvent('UPDATE_STAFF_ROLE', 'staffMembers', uid, `Changed staff role to ${staffRole}`);
        showToast(`Staff member role updated to ${staffRole}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `staffMembers/${uid}`);
      }
    },
    [firebaseUser, isSuperAdmin, logAuditEvent, showToast]
  );

  const toggleStaffActive = useCallback(
    async (uid: string, active: boolean) => {
      if (!firebaseUser || !isSuperAdmin) throw new Error('Super Admin required.');
      try {
        await updateDoc(doc(db, 'staffMembers', uid), {
          active,
          updatedAt: serverTimestamp(),
        });
        void logAuditEvent(
          'TOGGLE_STAFF_ACTIVE',
          'staffMembers',
          uid,
          `${active ? 'Activated' : 'Disabled'} staff access for ${uid}`
        );
        showToast(active ? 'Staff access enabled.' : 'Staff access suspended.');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `staffMembers/${uid}`);
      }
    },
    [firebaseUser, isSuperAdmin, logAuditEvent, showToast]
  );

  // CRM Leads Management
  const saveCrmLead = useCallback(
    async (payload: Omit<CrmLead, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!firebaseUser || !canSalesOrProperty) {
        throw new Error('Sales Executive, Property Manager, or Super Admin access required.');
      }
      const id = existingId || generateSafeId('lead');
      const ref = doc(db, 'crmLeads', id);
      const sanitized = {
        id,
        customerName: truncateText(payload.customerName, 120),
        phone: truncateText(payload.phone, 40),
        email: truncateText(payload.email || '', 160),
        preferredCity: truncateText(payload.preferredCity || 'Indore', 80),
        interestedPropertyId: truncateText(payload.interestedPropertyId || '', 128),
        interestedPropertyTitle: truncateText(payload.interestedPropertyTitle || '', 180),
        propertyCategory: truncateText(payload.propertyCategory || '', 80),
        budgetInr: Math.max(0, Math.min(50000000000, Number(payload.budgetInr) || 0)),
        requirementType: (payload.requirementType === 'rent' ? 'rent' : 'buy') as ListingType,
        enquiryDate: truncateText(payload.enquiryDate || new Date().toISOString().slice(0, 10), 40),
        followUpDate: truncateText(payload.followUpDate || '', 40),
        stage: payload.stage || ('New Lead' as CrmStage),
        notes: truncateText(payload.notes || '', 2000),
        assignedStaffUid: truncateText(payload.assignedStaffUid || firebaseUser.uid, 128),
        assignedStaffName: truncateText(
          payload.assignedStaffName || currentStaffMember?.name || userProfile?.name || 'Arun Khandelwal',
          120
        ),
        sourceEnquiryId: truncateText(payload.sourceEnquiryId || '', 128),
      };

      try {
        const snap = existingId ? await getDoc(ref) : null;
        if (snap && snap.exists()) {
          await updateDoc(ref, { ...sanitized, updatedAt: serverTimestamp() });
          void logAuditEvent('UPDATE_CRM_LEAD', 'crmLeads', id, `Updated CRM lead ${sanitized.customerName} (${sanitized.stage})`);
          showToast('CRM lead updated.');
        } else {
          await setDoc(ref, {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          void logAuditEvent('CREATE_CRM_LEAD', 'crmLeads', id, `Added CRM lead ${sanitized.customerName}`);
          showToast('CRM lead created.');
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `crmLeads/${id}`);
        throw err;
      }
    },
    [firebaseUser, canSalesOrProperty, currentStaffMember, userProfile, logAuditEvent, showToast]
  );

  const updateCrmLeadStage = useCallback(
    async (leadId: string, stage: CrmStage, notes?: string, followUpDate?: string) => {
      if (!firebaseUser || !canSalesOrProperty) throw new Error('Access denied.');
      try {
        const patch: Record<string, unknown> = {
          stage,
          updatedAt: serverTimestamp(),
        };
        if (typeof notes === 'string') patch.notes = truncateText(notes, 2000);
        if (typeof followUpDate === 'string') patch.followUpDate = truncateText(followUpDate, 40);
        await updateDoc(doc(db, 'crmLeads', leadId), patch);
        void logAuditEvent('UPDATE_CRM_STAGE', 'crmLeads', leadId, `Moved lead ${leadId} to ${stage}`);
        showToast(`Lead moved to ${stage}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `crmLeads/${leadId}`);
      }
    },
    [firebaseUser, canSalesOrProperty, logAuditEvent, showToast]
  );

  const deleteCrmLead = useCallback(
    async (leadId: string) => {
      try {
        await deleteDoc(doc(db, 'crmLeads', leadId));
        void logAuditEvent('DELETE_CRM_LEAD', 'crmLeads', leadId, `Deleted CRM lead ${leadId}`);
        showToast('CRM lead deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `crmLeads/${leadId}`);
      }
    },
    [logAuditEvent, showToast]
  );

  const promoteEnquiryToCrm = useCallback(
    async (enquiry: Enquiry) => {
      const matchedProp = properties.find((p) => p.id === enquiry.propertyId);
      const createdId = await saveCrmLead({
        customerName: enquiry.senderName,
        phone: enquiry.senderPhone,
        email: enquiry.senderEmail,
        preferredCity: matchedProp?.city || 'Indore',
        interestedPropertyId: enquiry.propertyId || '',
        interestedPropertyTitle: enquiry.propertyTitle || 'General Advisory Enquiry',
        propertyCategory: matchedProp?.category || '',
        budgetInr: matchedProp?.priceInr || matchedProp?.monthlyRentInr || 0,
        requirementType: matchedProp?.listingType || 'buy',
        enquiryDate: new Date().toISOString().slice(0, 10),
        followUpDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        stage: 'New Lead',
        notes: enquiry.message,
        assignedStaffUid: firebaseUser?.uid || '',
        assignedStaffName: currentStaffMember?.name || userProfile?.name || 'Arun Khandelwal',
        sourceEnquiryId: enquiry.id,
      });
      await updateEnquiryStatus(enquiry.id, 'In Review');
      return createdId;
    },
    [properties, saveCrmLead, firebaseUser, currentStaffMember, userProfile, updateEnquiryStatus]
  );

  // Sales & Financial Ledger Management
  const saveFinancialTransaction = useCallback(
    async (
      payload: Omit<FinancialTransaction, 'id' | 'recordedByUid' | 'recordedByName' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      if (!firebaseUser || !canManageFinance) {
        throw new Error('Super Admin or Accountant privileges required.');
      }
      const id = existingId || generateSafeId('fin');
      const ref = doc(db, 'financialTransactions', id);
      const sanitized = {
        id,
        transactionType: payload.transactionType,
        propertyId: truncateText(payload.propertyId || '', 128),
        propertyTitle: truncateText(payload.propertyTitle || 'General Transaction', 180),
        city: truncateText(payload.city || 'Indore', 80),
        clientName: truncateText(payload.clientName || 'Client', 120),
        dealValueInr: Math.max(0, Number(payload.dealValueInr) || 0),
        commissionRatePct: Math.max(0, Math.min(100, Number(payload.commissionRatePct) || 0)),
        commissionAmountInr: Math.max(0, Number(payload.commissionAmountInr) || 0),
        bookingAmountInr: Math.max(0, Number(payload.bookingAmountInr) || 0),
        paidAmountInr: Math.max(0, Number(payload.paidAmountInr) || 0),
        pendingAmountInr: Math.max(0, Number(payload.pendingAmountInr) || 0),
        expenseAmountInr: Math.max(0, Number(payload.expenseAmountInr) || 0),
        paymentStatus: payload.paymentStatus || 'Pending',
        transactionDate: truncateText(payload.transactionDate || new Date().toISOString().slice(0, 10), 40),
        agreementPeriod: truncateText(payload.agreementPeriod || '', 80),
        notes: truncateText(payload.notes || '', 1000),
        recordedByUid: firebaseUser.uid,
        recordedByName: truncateText(
          currentStaffMember?.name || userProfile?.name || 'Arun Khandelwal',
          120
        ),
      };

      try {
        const snap = existingId ? await getDoc(ref) : null;
        if (snap && snap.exists()) {
          await updateDoc(ref, { ...sanitized, updatedAt: serverTimestamp() });
          void logAuditEvent('UPDATE_FINANCIAL_TX', 'financialTransactions', id, `Updated ${sanitized.transactionType} for ${sanitized.clientName}`);
          showToast('Financial transaction updated.');
        } else {
          await setDoc(ref, {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          void logAuditEvent('CREATE_FINANCIAL_TX', 'financialTransactions', id, `Recorded ${sanitized.transactionType} (${sanitized.clientName})`);
          showToast('Financial transaction recorded.');
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `financialTransactions/${id}`);
        throw err;
      }
    },
    [firebaseUser, canManageFinance, currentStaffMember, userProfile, logAuditEvent, showToast]
  );

  const deleteFinancialTransaction = useCallback(
    async (txId: string) => {
      try {
        await deleteDoc(doc(db, 'financialTransactions', txId));
        void logAuditEvent('DELETE_FINANCIAL_TX', 'financialTransactions', txId, `Deleted transaction ${txId}`);
        showToast('Financial transaction deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `financialTransactions/${txId}`);
      }
    },
    [logAuditEvent, showToast]
  );

  const exportFullDatabaseBackup = useCallback(() => {
    return {
      exportedAt: new Date().toISOString(),
      exportedBy: firebaseUser?.email || 'Super Admin',
      app: 'AURELIA ESTATES',
      collections: {
        properties: firestoreProperties,
        agents: firestoreAgents,
        directoryEntities,
        siteContent,
        enquiries: allEnquiries,
        siteVisits: allSiteVisits,
        sellerSubmissions: allSubmissions,
        clientRequirements: allRequirements,
        officeVisitors: allOfficeVisitors,
        verificationRecords,
        crmLeads,
        financialTransactions,
        staffMembers,
        staffInvites,
      },
    };
  }, [
    firebaseUser,
    firestoreProperties,
    firestoreAgents,
    directoryEntities,
    siteContent,
    allEnquiries,
    allSiteVisits,
    allSubmissions,
    allRequirements,
    allOfficeVisitors,
    verificationRecords,
    crmLeads,
    financialTransactions,
    staffMembers,
    staffInvites,
  ]);

  const restoreDatabaseBackup = useCallback(
    async (backupPayload: Record<string, unknown>) => {
      if (!firebaseUser || !isSuperAdmin) {
        throw new Error('Only Super Admin can restore database backups.');
      }
      const collections = backupPayload.collections as Record<string, unknown> | undefined;
      if (!collections || typeof collections !== 'object') {
        throw new Error('Invalid backup structure: missing "collections" object.');
      }

      let restoredCount = 0;
      const batch = writeBatch(db);

      const propList = Array.isArray(collections.properties) ? collections.properties : [];
      for (const item of propList.slice(0, 120)) {
        const p = item as Property;
        if (!p?.id || !p?.title) continue;
        const { isLocalOnly: _omit, createdAt: _c, updatedAt: _u, ownerUid: _o, ...rest } = p;
        const sanitized = sanitizePropertyPayload(rest, p.id, true);
        batch.set(doc(db, 'properties', p.id), {
          ...sanitized,
          ownerUid: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        restoredCount += 1;
      }

      const dirList = Array.isArray(collections.directoryEntities) ? collections.directoryEntities : [];
      for (const item of dirList.slice(0, 80)) {
        const d = item as DirectoryEntity;
        if (!d?.id || !d?.name) continue;
        batch.set(doc(db, 'directoryEntities', d.id), {
          ...d,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        restoredCount += 1;
      }

      if (restoredCount === 0) {
        throw new Error('No valid restorable records found in backup file.');
      }

      try {
        await batch.commit();
        void logAuditEvent(
          'RESTORE_BACKUP',
          'system',
          'backup',
          `Restored ${restoredCount} records from JSON backup`
        );
        showToast(`Restored ${restoredCount} records to Firestore.`);
        return restoredCount;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'backup');
        throw err;
      }
    },
    [firebaseUser, isSuperAdmin, logAuditEvent, showToast]
  );

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    userProfile,
    currentStaffMember,
    currentStaffRole,
    isSuperAdmin,
    isAdmin,
    isAgent,
    canAccessTab,
    sessionExpiringSoon,
    loadingData,
    properties,
    publicProperties,
    cities,
    agents,
    directoryEntities,
    siteContent,
    favorites,
    recentlyViewed,
    compareList,
    userEnquiries,
    userSubmissions,
    userSiteVisits,
    userRequirements,
    userOfficeVisits,
    publicRequirements,
    officeDeskFeed,
    allUsers,
    allEnquiries,
    allSubmissions,
    allSiteVisits,
    allRequirements,
    allOfficeVisitors,
    verificationRecords,
    staffMembers,
    staffInvites,
    myPendingInvites,
    crmLeads,
    financialTransactions,
    auditLogs,
    quotaExceeded,
    toastMessage,
    showToast,
    signInWithGoogle,
    registerWithEmail,
    signInWithEmail,
    signOutUser,
    updateUserProfileData,
    toggleFavorite,
    toggleCompare,
    clearCompare,
    recordPropertyVisit,
    submitEnquiry,
    scheduleSiteVisit,
    updateSiteVisitStatus,
    updateSiteVisitDetails,
    submitClientRequirement,
    updateClientRequirement,
    deleteClientRequirement,
    logOfficeVisitor,
    updateOfficeVisitorStatus,
    deleteOfficeVisitor,
    submitSellerProperty,
    saveProperty,
    bulkImportProperties,
    bulkUpdateProperties,
    updatePropertyVerificationStatus,
    removeExpiredListings,
    deleteProperty,
    saveDirectoryEntity,
    deleteDirectoryEntity,
    updateSiteContent,
    saveAgentProfile,
    deleteAgentProfile,
    updateEnquiryStatus,
    deleteEnquiry,
    updateSellerSubmissionStatus,
    updateUserRole,
    seedSampleCatalogToFirestore,
    logAuditEvent,
    createStaffInvite,
    fetchInviteById,
    acceptStaffInvite,
    revokeStaffInvite,
    updateStaffMemberRole,
    toggleStaffActive,
    saveCrmLead,
    updateCrmLeadStage,
    deleteCrmLead,
    promoteEnquiryToCrm,
    saveFinancialTransaction,
    deleteFinancialTransaction,
    exportFullDatabaseBackup,
    restoreDatabaseBackup,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
