export type UserRole = 'buyer' | 'agent' | 'admin';

export type ListingType = 'buy' | 'rent';

export type CategoryGroup = 'Residential' | 'Commercial' | 'Investment';

export type AvailabilityStatus =
  | 'Available'
  | 'Reserved'
  | 'Sold'
  | 'Leased'
  | 'Rented'
  | 'Currently Unavailable'
  | 'Unavailable'
  | 'Verification Pending'
  | 'Draft'
  | 'Archived';

export type OfficialVerificationStatus =
  | 'Draft'
  | 'Verification Pending'
  | 'Verified'
  | 'Published'
  | 'Available'
  | 'Reserved'
  | 'Sold'
  | 'Rented'
  | 'Unavailable'
  | 'Archived'
  | 'Verified Listing'
  | 'Availability Confirmed'
  | 'Price on Request'
  | 'Project Information Only'
  | 'Currently Unavailable';

export type VerificationStatus =
  | OfficialVerificationStatus
  | 'Pending'
  | 'Needs Rechecking'
  | 'Expired';

export type StaffRole =
  | 'Super Admin'
  | 'Property Manager'
  | 'Sales Executive'
  | 'Accountant'
  | 'Content Manager';

export type CrmStage =
  | 'New Lead'
  | 'Contacted'
  | 'Interested'
  | 'Site Visit'
  | 'Negotiation'
  | 'Deal Closed';

export type FinancialTransactionType =
  | 'Property Sale'
  | 'Rental Agreement'
  | 'Booking Amount'
  | 'Commission'
  | 'Business Expense';

export type FinancialPaymentStatus = 'Paid' | 'Pending' | 'Partial' | 'Refunded';

export type FurnishingStatus =
  | 'Furnished'
  | 'Semi-Furnished'
  | 'Unfurnished'
  | 'Bare Shell'
  | 'Warm Shell'
  | 'Not Disclosed';

export type PossessionStatus =
  | 'Ready to Move'
  | 'Under Construction'
  | 'New Launch'
  | 'Project Information Only'
  | 'Not Disclosed';

export type EnquiryStatus = 'New' | 'In Review' | 'Contacted' | 'Closed';

export type SiteVisitStatus = 'Requested' | 'Confirmed' | 'Completed' | 'Cancelled';

export type SellerSubmissionStatus = 'Pending Review' | 'Approved' | 'Listed' | 'Declined';

export type RequirementStatus =
  | 'New'
  | 'Shortlisting'
  | 'Site Visit Planned'
  | 'Negotiation'
  | 'Closed'
  | 'On Hold';

export type OfficeVisitorStatus =
  | 'Scheduled'
  | 'Checked In'
  | 'In Meeting'
  | 'Completed'
  | 'No Show'
  | 'Cancelled';

export type DirectoryEntityType = 'city' | 'locality' | 'building' | 'project' | 'developer';

export type PropertyCategory =
  // Residential
  | '1 BHK Apartments'
  | '2 BHK Apartments'
  | '3 BHK Apartments'
  | '4 BHK Apartments'
  | 'Residential Flats & Apartments'
  | 'Luxury Penthouses'
  | 'Duplex Houses'
  | 'Independent Houses'
  | 'Independent Bungalows'
  | 'Luxury Villas'
  | 'Bungalows'
  | 'Farmhouses'
  | 'Residential Plots'
  | 'Gated Communities'
  // Commercial
  | 'Office Spaces'
  | 'Corporate Offices'
  | 'IT Parks & Business Centres'
  | 'Business Centres'
  | 'Furnished Offices'
  | 'Unfurnished Offices'
  | 'Coworking Spaces'
  | 'Retail Shops'
  | 'Showrooms'
  | 'Shopping Malls'
  | 'Commercial Buildings'
  | 'Commercial Plots'
  | 'Hotels & Resorts'
  // Industrial
  | 'Warehouses'
  | 'Warehouses & Logistics Parks'
  | 'Logistics Parks'
  | 'Manufacturing Facilities'
  | 'Industrial Sheds'
  | 'Industrial Plots'
  | 'Distribution Centres'
  | 'Cold Storage Facilities'
  | 'Industrial Properties'
  // Investment & Transactions
  | 'Pre-Leased Properties'
  | 'Rental Income Properties'
  | 'Commercial Investments'
  | 'Commercial Land'
  | 'Development Land'
  | 'High-Value Investment Properties'
  | 'Premium Residential Investments'
  | 'Land Investments'
  | 'Resale Properties'
  | string;

export interface VillaSpecs {
  plotSizeSqFt?: number;
  totalFloors?: number;
  privateGarden?: boolean;
  swimmingPool?: boolean;
  terrace?: boolean;
  privateParking?: string;
  servantQuarters?: boolean;
  securityFacilities?: string;
}

export interface OfficeSpecs {
  floorNumber?: string;
  workstations?: number;
  directorCabins?: number;
  conferenceRooms?: number;
  receptionArea?: boolean;
  pantry?: boolean;
  centralAc?: boolean;
  powerBackup?: string;
  internetConnectivity?: string;
  liftAndParking?: string;
}

export interface WarehouseSpecs {
  totalWarehouseAreaSqFt?: number;
  availableStorageAreaSqFt?: number;
  clearCeilingHeightFt?: number;
  loadingDocks?: number;
  truckAccessibility?: string;
  floorLoadCapacity?: string;
  industrialElectricity?: string;
  fireSafety?: string;
  security?: string;
  highwayConnectivity?: string;
  permittedUse?: string;
}

export interface ApartmentSpecs {
  bhkConfig?: string;
  floorNumber?: string;
  totalFloors?: number;
  balconies?: number;
  modularKitchen?: boolean;
  clubhouse?: boolean;
  gymnasium?: boolean;
  swimmingPool?: boolean;
  lift?: boolean;
  societyMaintenanceNote?: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  city?: string;
  bio?: string;
  favorites: string[];
  recentlyViewed: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AgentProfile {
  id: string;
  uid: string;
  name: string;
  brokerageFirm?: string;
  brokerType?: string;
  title: string;
  city: string;
  citiesCovered?: string[];
  reraNumber?: string;
  officeAddress?: string;
  website?: string;
  specialty?: string;
  experienceYears: number;
  dealsClosed?: number;
  rating?: number;
  languages?: string[];
  publicPhone?: string;
  publicEmail?: string;
  whatsapp?: string;
  bio?: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Property {
  id: string;
  propertyCode?: string;
  title: string;
  city: string;
  state?: string;
  citySlug?: string;
  locality: string;
  address: string;
  pinCode?: string;
  googleMapsUrl?: string;
  buildingName?: string;
  projectName?: string;
  developerName?: string;
  /** Total sale price in INR (0 when undisclosed or rent-only). Never mixed with monthly rent. */
  priceInr: number;
  /** Original builder/launch or market benchmark price in INR for transparent comparison. */
  originalPriceInr?: number;
  /** Documented market price band label, e.g. "₹20.47 Cr – ₹25.17 Cr (Market Range)". */
  priceRangeLabel?: string;
  /** Monthly society or commercial CAM maintenance charge in INR. */
  maintenanceMonthlyInr?: number;
  /** Transparent brokerage fee note (e.g., "1% Standard Brokerage" or "Zero Brokerage"). */
  brokerageFeeNote?: string;
  /** Monthly rental rate in INR for lease listings (0 for sale listings). */
  monthlyRentInr?: number;
  /** Security deposit in INR for lease listings (0 if undisclosed). */
  securityDepositInr?: number;
  /** Explicit label when price is undisclosed or contact-only, e.g. "Price on Request". */
  priceDisplayOverride?: string;
  listingType: ListingType;
  ownershipType?: string;
  categoryGroup?: CategoryGroup;
  category: PropertyCategory;
  bedrooms: number;
  bathrooms: number;
  areaSqFt: number;
  carpetAreaSqFt?: number;
  builtUpAreaSqFt?: number;
  parkingSpaces: number;
  floorInfo: string;
  furnishing?: FurnishingStatus;
  possessionStatus?: PossessionStatus;
  possessionDate?: string;
  reraNumber?: string;
  ownershipDocuments?: string[];
  nearbyLandmarks?: string[];
  availability: AvailabilityStatus;
  featured: boolean;
  exclusive: boolean;
  isSample: boolean;
  description: string;
  amenities: string[];
  /** Verified real photographs only. Empty array renders minimal architectural typographic plate. */
  images: string[];
  imageLabels?: string[];
  videoUrls?: string[];
  brochureUrl?: string;
  floorPlanUrl?: string;
  lat: number;
  lng: number;
  coordinatesVerified?: boolean;
  sourceName?: string;
  sourceUrl?: string;
  verificationEvidence?: string;
  lastCheckedDate?: string;
  verificationStatus?: VerificationStatus;
  agentId: string;
  ownerUid: string;
  villaSpecs?: VillaSpecs;
  officeSpecs?: OfficeSpecs;
  warehouseSpecs?: WarehouseSpecs;
  apartmentSpecs?: ApartmentSpecs;
  createdAt?: unknown;
  updatedAt?: unknown;
  isLocalOnly?: boolean;
}

export interface CityMarket {
  slug: string;
  name: string;
  state: string;
  region: string;
  tagline: string;
  overview: string;
  localities: string[];
  commercialHubs: string[];
  residentialLandmarks: string[];
  heroBanner?: string;
  lat: number;
  lng: number;
}

export interface Enquiry {
  id: string;
  type: 'property' | 'contact';
  propertyId: string;
  propertyTitle: string;
  agentUid: string;
  userId: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  message: string;
  status: EnquiryStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SiteVisit {
  id: string;
  propertyId: string;
  propertyTitle: string;
  city: string;
  agentUid: string;
  agentName: string;
  userId: string;
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string;
  visitDate: string;
  visitTimeSlot: string;
  meetingLocation?: string;
  notes: string;
  customerFeedback?: string;
  confirmationSentAt?: string;
  confirmationChannel?: string;
  status: SiteVisitStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VerificationRecord {
  id: string;
  propertyId: string;
  propertyTitle: string;
  previousStatus: string;
  newStatus: VerificationStatus;
  sourceName: string;
  sourceUrl: string;
  notes: string;
  verifiedByUid: string;
  verifiedByEmail: string;
  createdAt?: unknown;
}

export interface DirectoryEntity {
  id: string;
  entityType: DirectoryEntityType;
  name: string;
  city: string;
  citySlug: string;
  locality: string;
  address: string;
  pinCode: string;
  developerName: string;
  category: string;
  summary: string;
  status: string;
  sourceUrl: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SellerSubmission {
  id: string;
  userId: string;
  ownerName: string;
  phone: string;
  email: string;
  city: string;
  location: string;
  propertyType: string;
  expectedPriceInr: number;
  description: string;
  images: string[];
  status: SellerSubmissionStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PromotionalOffer {
  id: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  city?: string;
  ctaLabel?: string;
  validUntil?: string;
  active: boolean;
}

export interface TestimonialItem {
  id: string;
  clientName: string;
  clientRole: string;
  city: string;
  quote: string;
  active: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SiteContent {
  heroHeading: string;
  heroSubheading: string;
  tagline: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  officeAddress: string;
  officeLat: number;
  officeLng: number;
  categories: string[];
  companyLogoUrl?: string;
  bannerImageUrl?: string;
  bannerCtaLabel?: string;
  bannerCtaLink?: string;
  aboutHeading?: string;
  aboutBody?: string;
  directorName?: string;
  directorDesignation?: string;
  directorBio?: string;
  announcementText?: string;
  announcementActive?: boolean;
  promotionalOffers?: PromotionalOffer[];
  testimonials?: TestimonialItem[];
  faqs?: FaqItem[];
  privacyPolicy?: string;
  termsAndConditions?: string;
  updatedAt?: unknown;
}

export interface ProjectShowcase {
  id: string;
  name: string;
  city: string;
  citySlug: string;
  locality: string;
  address: string;
  pinCode?: string;
  developer: string;
  categoryGroup: CategoryGroup;
  projectCategoryLabel?: string;
  status: string;
  startingPriceInr?: number;
  priceNote: string;
  configurations: string;
  possession: string;
  reraNumber?: string;
  sourceName: string;
  sourceUrl: string;
  lastCheckedDate: string;
  verificationStatus: VerificationStatus;
  summary: string;
  highlights: string[];
}

export interface ClientRequirement {
  id: string;
  referenceCode: string;
  userId: string;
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
  assignedAgentUid: string;
  assignedAgentName: string;
  status: RequirementStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicRequirement {
  id: string;
  referenceCode: string;
  userId: string;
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
  sourceChannel: string;
  summary: string;
  status: RequirementStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OfficeVisitor {
  id: string;
  referenceCode: string;
  userId: string;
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
  hostAgentUid: string;
  hostAgentName: string;
  scheduledDate: string;
  scheduledTime: string;
  checkInTime: string;
  checkOutTime: string;
  status: OfficeVisitorStatus;
  notes: string;
  linkedRequirementId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OfficeDeskEntry {
  id: string;
  referenceCode: string;
  userId: string;
  officeBranch: string;
  visitorType: string;
  visitPurpose: string;
  preferredCity: string;
  hostAgentName: string;
  scheduledDate: string;
  scheduledTime: string;
  status: OfficeVisitorStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffMember {
  uid: string;
  name: string;
  email: string;
  phone: string;
  designation: string;
  staffRole: StaffRole;
  active: boolean;
  invitedByUid: string;
  invitedByEmail: string;
  mfaEnabled?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffInvite {
  id: string;
  email: string;
  name: string;
  phone: string;
  designation: string;
  staffRole: StaffRole;
  status: 'Pending' | 'Accepted' | 'Revoked' | 'Expired';
  invitedByUid: string;
  invitedByEmail: string;
  acceptedUid: string;
  expiresAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CrmLead {
  id: string;
  customerName: string;
  phone: string;
  email: string;
  preferredCity: string;
  interestedPropertyId: string;
  interestedPropertyTitle: string;
  propertyCategory: string;
  budgetInr: number;
  requirementType: ListingType;
  enquiryDate: string;
  followUpDate: string;
  stage: CrmStage;
  notes: string;
  assignedStaffUid: string;
  assignedStaffName: string;
  sourceEnquiryId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FinancialTransaction {
  id: string;
  transactionType: FinancialTransactionType;
  propertyId: string;
  propertyTitle: string;
  city: string;
  clientName: string;
  dealValueInr: number;
  commissionRatePct: number;
  commissionAmountInr: number;
  bookingAmountInr: number;
  paidAmountInr: number;
  pendingAmountInr: number;
  expenseAmountInr: number;
  paymentStatus: FinancialPaymentStatus;
  transactionDate: string;
  agreementPeriod: string;
  notes: string;
  recordedByUid: string;
  recordedByName: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

