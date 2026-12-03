import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  DEFAULT_SITE_CONTENT,
  SAMPLE_AGENTS,
  SAMPLE_PROPERTIES,
} from '../data/sampleData';
import { generateReferenceCode, generateSafeId, slugifyCity, truncateText } from '../lib/format';
import {
  AgentProfile,
  CategoryGroup,
  ClientRequirement,
  DirectoryEntity,
  Enquiry,
  EnquiryStatus,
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
  UserProfile,
  UserRole,
  VerificationRecord,
  VerificationStatus,
} from '../types';

const LOCAL_FAV_KEY = 'aurelia_estates_favorites_v2';
const LOCAL_RECENT_KEY = 'aurelia_estates_recent_v2';
const LOCAL_COMPARE_KEY = 'aurelia_estates_compare_v2';

type PropertySaveInput = Omit<
  Property,
  'id' | 'createdAt' | 'updatedAt' | 'ownerUid' | 'isLocalOnly'
>;

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  isAgent: boolean;
  loadingData: boolean;
  properties: Property[];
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

function sanitizePropertyPayload(
  propertyData: PropertySaveInput,
  id: string,
  isAdmin: boolean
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

  return {
    id,
    title: truncateText(propertyData.title || 'Untitled Property', 180),
    city: truncateText(propertyData.city || 'Indore', 80),
    citySlug: truncateText(propertyData.citySlug || slugifyCity(propertyData.city || 'Indore'), 60),
    locality: truncateText(propertyData.locality || 'Central Corridor', 140),
    address: truncateText(propertyData.address || 'Address available on request', 300),
    pinCode: truncateText(propertyData.pinCode || '', 16),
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
    reraNumber: truncateText(propertyData.reraNumber || 'Not disclosed', 80),
    nearbyLandmarks: (propertyData.nearbyLandmarks || [])
      .map((l) => truncateText(l, 80))
      .filter(Boolean)
      .slice(0, 12),
    availability: propertyData.availability || 'Verification Pending',
    featured: isAdmin ? Boolean(propertyData.featured) : false,
    exclusive: isAdmin ? Boolean(propertyData.exclusive) : false,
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
    lat: Number.isFinite(Number(propertyData.lat)) ? Number(propertyData.lat) : 22.7533,
    lng: Number.isFinite(Number(propertyData.lng)) ? Number(propertyData.lng) : 75.8937,
    coordinatesVerified: Boolean(propertyData.coordinatesVerified),
    sourceName: truncateText(propertyData.sourceName || 'AURELIA Advisory Desk', 140),
    sourceUrl: truncateText(propertyData.sourceUrl || '', 500),
    lastCheckedDate: truncateText(
      propertyData.lastCheckedDate || new Date().toISOString().slice(0, 10),
      40
    ),
    verificationStatus: propertyData.verificationStatus || 'Pending',
    agentId: truncateText(propertyData.agentId || 'broker_square_yards_indore', 128),
  };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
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

  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  const isAdmin = isBootstrappedAdmin || userProfile?.role === 'admin';
  const isAgent = isAdmin || userProfile?.role === 'agent';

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
          setSiteContent({
            ...DEFAULT_SITE_CONTENT,
            ...(snap.data() as SiteContent),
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

  const agents = useMemo(() => {
    const liveIds = new Set(firestoreAgents.map((a) => a.id));
    const fallbackSamples = SAMPLE_AGENTS.filter((s) => !liveIds.has(s.id));
    return [...firestoreAgents, ...fallbackSamples];
  }, [firestoreAgents]);

  // Auth state & user profile bootstrap
  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!user) {
        setUserProfile(null);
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
    };
  }, []);

  // Authenticated user's enquiries, seller submissions, and site visits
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

    return () => {
      unsubMyEnquiries();
      unsubMySubs();
      unsubMyVisits();
      unsubMyReqs();
      unsubMyOfficeVisits();
    };
  }, [authReady, firebaseUser]);

  // Admin & Agent scoped collections
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const unsubs: (() => void)[] = [];

    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            setAllUsers(snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id })));
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users', false)
        ),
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
          query(collection(db, 'verificationRecords'), orderBy('createdAt', 'desc')),
          (snap) => {
            setVerificationRecords(
              snap.docs.map((d) => ({ ...(d.data() as VerificationRecord), id: d.id }))
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'verificationRecords', false)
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
        ),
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
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, isAdmin, isAgent]);

  const favorites = useMemo(() => {
    return userProfile ? userProfile.favorites || [] : guestFavorites;
  }, [userProfile, guestFavorites]);

  const recentlyViewed = useMemo(() => {
    return userProfile ? userProfile.recentlyViewed || [] : guestRecent;
  }, [userProfile, guestRecent]);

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
        notes: truncateText(payload.notes || '', 1000),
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

  const updateSiteVisitStatus = useCallback(
    async (
      visitId: string,
      status: SiteVisitStatus,
      updates?: { visitDate?: string; visitTimeSlot?: string; notes?: string }
    ) => {
      try {
        const patch: Record<string, unknown> = {
          status,
          updatedAt: serverTimestamp(),
        };
        if (updates?.visitDate) patch.visitDate = truncateText(updates.visitDate, 40);
        if (updates?.visitTimeSlot) patch.visitTimeSlot = truncateText(updates.visitTimeSlot, 60);
        if (typeof updates?.notes === 'string') patch.notes = truncateText(updates.notes, 1000);
        await updateDoc(doc(db, 'siteVisits', visitId), patch);
        showToast(`Site visit marked as ${status}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `siteVisits/${visitId}`);
      }
    },
    [showToast]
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
        if (isAdmin && typeof updates.assignedAgentUid === 'string') {
          patch.assignedAgentUid = truncateText(updates.assignedAgentUid, 128);
        }
        if (isAdmin && typeof updates.assignedAgentName === 'string') {
          patch.assignedAgentName = truncateText(updates.assignedAgentName, 120);
        }

        await updateDoc(doc(db, 'clientRequirements', reqId), patch);

        // Keep sanitized public projection synchronized if it exists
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
    [isAdmin, showToast]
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
      const canCheckInDirectly = isAdmin || isAgent;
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
    [firebaseUser, isAdmin, isAgent, userProfile, showToast]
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
        throw new Error('Verified Agent or Admin authentication is required.');
      }
      const id = existingId || generateSafeId('prop');
      const ref = doc(db, 'properties', id);
      const sanitized = sanitizePropertyPayload(propertyData, id, isAdmin);

      try {
        const existingSnap = existingId ? await getDoc(ref) : null;
        if (existingSnap && existingSnap.exists()) {
          if (isAdmin) {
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
          showToast('Property listing updated.');
        } else {
          await setDoc(ref, {
            ...sanitized,
            ownerUid: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          showToast('Property listing published.');
        }
        return id;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `properties/${id}`);
        throw err;
      }
    },
    [firebaseUser, isAdmin, showToast]
  );

  const bulkImportProperties = useCallback(
    async (items: PropertySaveInput[]) => {
      if (!firebaseUser || !isAdmin) {
        throw new Error('Admin privileges required for bulk property import.');
      }
      if (items.length === 0) return 0;
      const batch = writeBatch(db);
      let imported = 0;

      for (const item of items.slice(0, 100)) {
        const id = generateSafeId('imp');
        const sanitized = sanitizePropertyPayload(item, id, true);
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
        showToast(`Imported ${imported} property record${imported === 1 ? '' : 's'} to Firestore.`);
        return imported;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'properties');
        throw err;
      }
    },
    [firebaseUser, isAdmin, showToast]
  );

  const updatePropertyVerificationStatus = useCallback(
    async (
      property: Property,
      newStatus: VerificationStatus,
      notes: string,
      sourceName?: string,
      sourceUrl?: string
    ) => {
      if (!firebaseUser || !isAdmin) {
        throw new Error('Admin privileges required to update verification status.');
      }
      const today = new Date().toISOString().slice(0, 10);
      const propRef = doc(db, 'properties', property.id);
      const recordId = generateSafeId('ver');

      try {
        const snap = await getDoc(propRef);
        const nextAvailability =
          newStatus === 'Verified'
            ? property.availability === 'Verification Pending'
              ? 'Available'
              : property.availability
            : newStatus === 'Expired'
              ? 'Sold'
              : 'Verification Pending';

        if (snap.exists()) {
          await updateDoc(propRef, {
            verificationStatus: newStatus,
            availability: nextAvailability,
            lastCheckedDate: today,
            sourceName: truncateText(sourceName || property.sourceName || 'Admin Verification', 140),
            sourceUrl: truncateText(sourceUrl ?? property.sourceUrl ?? '', 500),
            updatedAt: serverTimestamp(),
          });
        } else {
          const { isLocalOnly: _omit, createdAt: _c, updatedAt: _u, ownerUid: _o, ...rest } = property;
          const sanitized = sanitizePropertyPayload(
            {
              ...rest,
              verificationStatus: newStatus,
              availability: nextAvailability,
              lastCheckedDate: today,
              sourceName: sourceName || property.sourceName || 'Admin Verification',
              sourceUrl: sourceUrl ?? property.sourceUrl ?? '',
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
          previousStatus: property.verificationStatus || 'Pending',
          newStatus,
          sourceName: truncateText(sourceName || property.sourceName || 'Admin Verification', 140),
          sourceUrl: truncateText(sourceUrl ?? property.sourceUrl ?? '', 500),
          notes: truncateText(notes || `Status updated to ${newStatus}`, 1000),
          verifiedByUid: firebaseUser.uid,
          verifiedByEmail: truncateText(firebaseUser.email || 'admin@aureliaestates.in', 160),
          createdAt: serverTimestamp(),
        });

        showToast(`Listing marked as ${newStatus}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `properties/${property.id}`);
        throw err;
      }
    },
    [firebaseUser, isAdmin, showToast]
  );

  const removeExpiredListings = useCallback(async () => {
    if (!firebaseUser || !isAdmin) {
      throw new Error('Admin privileges required.');
    }
    const expiredDocs = firestoreProperties.filter((p) => p.verificationStatus === 'Expired');
    if (expiredDocs.length === 0) {
      showToast('No expired Firestore listings to remove.');
      return 0;
    }
    const batch = writeBatch(db);
    for (const item of expiredDocs) {
      batch.delete(doc(db, 'properties', item.id));
    }
    try {
      await batch.commit();
      showToast(`Removed ${expiredDocs.length} expired listing${expiredDocs.length === 1 ? '' : 's'}.`);
      return expiredDocs.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'properties');
      throw err;
    }
  }, [firebaseUser, isAdmin, firestoreProperties, showToast]);

  const deleteProperty = useCallback(
    async (propertyId: string) => {
      try {
        await deleteDoc(doc(db, 'properties', propertyId));
        showToast('Property listing deleted.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `properties/${propertyId}`);
      }
    },
    [showToast]
  );

  const saveDirectoryEntity = useCallback(
    async (entity: Omit<DirectoryEntity, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      if (!firebaseUser || !isAdmin) {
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
          showToast('Directory entry updated.');
        } else {
          await setDoc(ref, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          showToast('Directory entry added.');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `directoryEntities/${id}`);
      }
    },
    [firebaseUser, isAdmin, showToast]
  );

  const deleteDirectoryEntity = useCallback(
    async (entityId: string) => {
      try {
        await deleteDoc(doc(db, 'directoryEntities', entityId));
        showToast('Directory entry removed.');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `directoryEntities/${entityId}`);
      }
    },
    [showToast]
  );

  const updateSiteContent = useCallback(
    async (content: Omit<SiteContent, 'updatedAt'>) => {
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
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'siteContent', 'settings'), payload);
        showToast('Website content & categories updated.');
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'siteContent/settings');
      }
    },
    [showToast]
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
          if (isAdmin) {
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
    [isAdmin, showToast]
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
        showToast(`Enquiry marked as ${status}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `enquiries/${enquiryId}`);
      }
    },
    [showToast]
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
        showToast(`User role updated to ${role}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${targetUid}`);
      }
    },
    [showToast]
  );

  const seedSampleCatalogToFirestore = useCallback(async () => {
    if (!firebaseUser || !isAdmin) {
      throw new Error('Admin privileges required to seed grounded catalog.');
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
  }, [firebaseUser, isAdmin, showToast]);

  const value: AppContextValue = {
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    isAgent,
    loadingData,
    properties,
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
    submitClientRequirement,
    updateClientRequirement,
    deleteClientRequirement,
    logOfficeVisitor,
    updateOfficeVisitorStatus,
    deleteOfficeVisitor,
    submitSellerProperty,
    saveProperty,
    bulkImportProperties,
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
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
