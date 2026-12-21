import { Timestamp } from 'firebase/firestore';
import { ListingType, OfficialVerificationStatus, Property } from '../types';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';

export const ADMIN_PROPERTY_STATUSES: OfficialVerificationStatus[] = [
  'Draft',
  'Verification Pending',
  'Verified',
  'Published',
  'Available',
  'Reserved',
  'Sold',
  'Rented',
  'Unavailable',
  'Archived',
  'Price on Request',
  'Project Information Only',
];

export const OFFICIAL_VERIFICATION_STATUSES: OfficialVerificationStatus[] = [
  'Draft',
  'Verification Pending',
  'Verified',
  'Published',
  'Available',
  'Reserved',
  'Sold',
  'Rented',
  'Unavailable',
  'Archived',
  'Verified Listing',
  'Availability Confirmed',
  'Price on Request',
  'Project Information Only',
  'Currently Unavailable',
];

/**
 * Normalizes legacy and current verification status values into canonical workflow statuses.
 */
export function normalizeVerificationStatus(status?: string): OfficialVerificationStatus {
  const s = (status || '').trim();
  if (s === 'Draft') return 'Draft';
  if (s === 'Verified') return 'Verified';
  if (s === 'Verified Listing') return 'Verified Listing';
  if (s === 'Published') return 'Published';
  if (s === 'Available') return 'Available';
  if (s === 'Availability Confirmed') return 'Availability Confirmed';
  if (s === 'Reserved') return 'Reserved';
  if (s === 'Price on Request') return 'Price on Request';
  if (s === 'Project Information Only') return 'Project Information Only';
  if (s === 'Sold') return 'Sold';
  if (s === 'Rented') return 'Rented';
  if (s === 'Unavailable') return 'Unavailable';
  if (s === 'Expired' || s === 'Currently Unavailable') return 'Currently Unavailable';
  if (s === 'Archived') return 'Archived';
  return 'Verification Pending';
}

/**
 * Returns true ONLY when formal verification or live availability confirmation has completed.
 */
export function isVerifiedBadgeEligible(status?: string): boolean {
  const norm = normalizeVerificationStatus(status);
  return (
    norm === 'Verified' ||
    norm === 'Published' ||
    norm === 'Available' ||
    norm === 'Verified Listing' ||
    norm === 'Availability Confirmed'
  );
}

/**
 * Returns true when a listing is expired / closed / unavailable.
 */
export function isClosedOrUnavailableStatus(status?: string): boolean {
  const raw = (status || '').trim();
  return (
    raw === 'Expired' ||
    raw === 'Currently Unavailable' ||
    raw === 'Unavailable' ||
    raw === 'Sold' ||
    raw === 'Rented' ||
    raw === 'Archived'
  );
}

/**
 * Returns true when a property should be excluded from all public marketplace & city discovery pages.
 */
export function isPubliclyHiddenStatus(property: Pick<Property, 'verificationStatus' | 'availability'>): boolean {
  const v = (property.verificationStatus || '').trim();
  const a = (property.availability || '').trim();
  return v === 'Draft' || v === 'Archived' || a === 'Draft' || a === 'Archived';
}

/**
 * Enforces supporting verification evidence before marking a property Verified, Published, or Available.
 */
export function hasVerificationEvidence(
  property: Pick<
    Property,
    'sourceName' | 'sourceUrl' | 'reraNumber' | 'ownershipDocuments' | 'verificationEvidence'
  >,
  notes?: string
): { valid: boolean; reason?: string } {
  const sourceName = (property.sourceName || '').trim();
  const sourceUrl = (property.sourceUrl || '').trim();
  const rera = (property.reraNumber || '').trim();
  const docsCount = Array.isArray(property.ownershipDocuments)
    ? property.ownershipDocuments.filter((d) => d.trim().length > 0).length
    : 0;
  const evidence = (property.verificationEvidence || '').trim();
  const noteText = (notes || '').trim();

  if (sourceName.length < 3) {
    return {
      valid: false,
      reason: 'Supporting source name (e.g., MP RERA Registry, Developer Official Portal, Site Inspection) is required.',
    };
  }

  const hasRera = rera.length >= 4 && rera.toLowerCase() !== 'not disclosed';
  const hasUrl = sourceUrl.startsWith('http://') || sourceUrl.startsWith('https://');
  const hasEvidenceText = evidence.length >= 8 || noteText.length >= 10;

  if (!hasUrl && !hasRera && docsCount === 0 && !hasEvidenceText) {
    return {
      valid: false,
      reason:
        'Provide at least one piece of verification evidence: official Source URL, RERA registration number, ownership document reference, or verification audit notes (10+ chars).',
    };
  }
  return { valid: true };
}

/**
 * Formats Indian Rupee amounts cleanly using Indian numbering system:
 * ₹25,000, ₹50 lakh, ₹1.25 crore, ₹10 crore, ₹100 crore
 */
export function formatINR(amount: number, listingType?: ListingType): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Price on Request';

  let formatted: string;
  if (amount >= 10000000) {
    const crores = amount / 10000000;
    const clean = Number.isInteger(crores)
      ? crores.toString()
      : crores >= 10
        ? crores.toFixed(1).replace(/\.0$/, '')
        : crores.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
    formatted = `₹${clean} crore`;
  } else if (amount >= 100000) {
    const lakhs = amount / 100000;
    const clean = Number.isInteger(lakhs)
      ? lakhs.toString()
      : lakhs >= 10
        ? lakhs.toFixed(1).replace(/\.0$/, '')
        : lakhs.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
    formatted = `₹${clean} lakh`;
  } else {
    formatted = `₹${Math.round(amount).toLocaleString('en-IN')}`;
  }

  return listingType === 'rent' ? `${formatted} / month` : formatted;
}

/**
 * Resolves the authoritative numerical price for filtering/sorting while strictly
 * separating monthly rental prices from total purchase prices.
 */
export function getEffectivePrice(
  property: Pick<Property, 'listingType' | 'priceInr' | 'monthlyRentInr'>
): number {
  if (property.listingType === 'rent') {
    if (typeof property.monthlyRentInr === 'number' && property.monthlyRentInr > 0) {
      return property.monthlyRentInr;
    }
    return property.priceInr > 0 ? property.priceInr : 0;
  }
  return property.priceInr > 0 ? property.priceInr : 0;
}

/**
 * Returns formatted primary price + optional secondary deposit string for cards and detail views.
 */
export function formatPropertyPricing(
  property: Pick<
    Property,
    | 'listingType'
    | 'priceInr'
    | 'monthlyRentInr'
    | 'securityDepositInr'
    | 'priceDisplayOverride'
    | 'verificationStatus'
  >
): { primary: string; secondary?: string } {
  if (property.priceDisplayOverride && property.priceDisplayOverride.trim().length > 0) {
    const depositText =
      property.listingType === 'rent' && property.securityDepositInr && property.securityDepositInr > 0
        ? `Security Deposit: ${formatINR(property.securityDepositInr)}`
        : undefined;
    return { primary: property.priceDisplayOverride.trim(), secondary: depositText };
  }

  if (property.listingType === 'rent') {
    const rent = getEffectivePrice(property);
    if (rent <= 0) {
      return { primary: 'Price on Request' };
    }
    const depositText =
      property.securityDepositInr && property.securityDepositInr > 0
        ? `Security Deposit: ${formatINR(property.securityDepositInr)}`
        : 'Security Deposit: Contact AURELIA ESTATES for complete details';
    return {
      primary: formatINR(rent, 'rent'),
      secondary: depositText,
    };
  }

  const sale = getEffectivePrice(property);
  if (sale <= 0) {
    return { primary: 'Price on Request' };
  }
  return { primary: formatINR(sale, 'buy') };
}

export function formatSqFt(area?: number): string {
  if (!area || !Number.isFinite(area) || area <= 0) {
    return 'Contact AURELIA ESTATES for complete details';
  }
  return `${Math.round(area).toLocaleString('en-IN')} sq. ft.`;
}

export function getDisplayPropertyId(property: Pick<Property, 'id' | 'propertyCode'>): string {
  return property.propertyCode && property.propertyCode.trim()
    ? property.propertyCode.trim()
    : property.id;
}

export function slugifyCity(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function generateSafeId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doc';
  const rand = Math.random().toString(36).slice(2, 9);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}_${ts}_${rand}`;
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'Recently';
  try {
    if (value instanceof Timestamp) {
      return value.toDate().toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    if (typeof value === 'object' && value !== null && 'seconds' in value) {
      const sec = (value as { seconds: number }).seconds;
      return new Date(sec * 1000).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    if (typeof value === 'string' || typeof value === 'number') {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
    }
  } catch {
    return 'Recently';
  }
  return 'Recently';
}

export function buildWhatsAppHref(rawPhone: string, message: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  const safeDigits = digits.length >= 10 ? digits : OFFICIAL_DIRECTOR.whatsappDigits;
  return `https://wa.me/${safeDigits}?text=${encodeURIComponent(message)}`;
}

export function buildDirectorWhatsAppHref(message?: string): string {
  if (!message || !message.trim()) {
    return OFFICIAL_DIRECTOR.whatsappBaseUrl;
  }
  return `https://wa.me/${OFFICIAL_DIRECTOR.whatsappDigits}?text=${encodeURIComponent(message.trim())}`;
}

/**
 * Generates Section 10's exact smart WhatsApp enquiry message populated with the
 * selected property's actual Property Name, Property ID, Type, City, Location, and Verified Price (or Price on Request).
 */
export function buildPropertyWhatsAppHref(
  property: Pick<
    Property,
    | 'id'
    | 'propertyCode'
    | 'title'
    | 'category'
    | 'city'
    | 'locality'
    | 'address'
    | 'listingType'
    | 'priceInr'
    | 'monthlyRentInr'
    | 'securityDepositInr'
    | 'priceDisplayOverride'
    | 'verificationStatus'
  >
): string {
  const pricing = formatPropertyPricing(property);
  const locationText = property.locality || property.address || property.city;
  const propertyId = getDisplayPropertyId(property);
  const message = [
    `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I am interested in a property through ${OFFICIAL_DIRECTOR.companyName}.`,
    '',
    `Property Name: ${property.title}`,
    `Property ID: ${propertyId}`,
    `Property Type: ${property.category}`,
    `City: ${property.city}`,
    `Location: ${locationText}`,
    `Price: ${pricing.primary}`,
    '',
    'Please provide complete property details, current availability and site visit information.',
  ].join('\n');

  return `https://wa.me/${OFFICIAL_DIRECTOR.whatsappDigits}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsDirectionsUrl(
  address: string,
  city: string,
  lat?: number,
  lng?: number,
  verified?: boolean
): string {
  if (verified && typeof lat === 'number' && typeof lng === 'number' && lat !== 0 && lng !== 0) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${city}, India`)}`;
}

export function truncateText(str: string, maxLen: number): string {
  const trimmed = str.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

/**
 * Allows only safe http(s), tel, mailto, or relative / paths. Returns '' for javascript:/data:/vbscript:.
 */
export function sanitizeUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'https:' || protocol === 'http:' || protocol === 'tel:' || protocol === 'mailto:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const SALE_BUDGET_STEPS = [
  { label: '₹25,000', value: 25000 },
  { label: '₹1 lakh', value: 100000 },
  { label: '₹5 lakh', value: 500000 },
  { label: '₹15 lakh', value: 1500000 },
  { label: '₹25 lakh', value: 2500000 },
  { label: '₹50 lakh', value: 5000000 },
  { label: '₹1 crore', value: 10000000 },
  { label: '₹2.5 crore', value: 25000000 },
  { label: '₹5 crore', value: 50000000 },
  { label: '₹10 crore', value: 100000000 },
  { label: '₹25 crore', value: 250000000 },
  { label: '₹50 crore', value: 500000000 },
  { label: '₹100 crore', value: 1000000000 },
] as const;

export const RENT_BUDGET_STEPS = [
  { label: '₹25,000 / mo', value: 25000 },
  { label: '₹50,000 / mo', value: 50000 },
  { label: '₹1 lakh / mo', value: 100000 },
  { label: '₹2.5 lakh / mo', value: 250000 },
  { label: '₹5 lakh / mo', value: 500000 },
  { label: '₹10 lakh / mo', value: 1000000 },
  { label: '₹25 lakh / mo', value: 2500000 },
  { label: '₹50 lakh / mo', value: 5000000 },
] as const;

export const OFFICE_BRANCHES = [
  'Indore Head Office — Vijay Nagar (PU-4, Scheme No. 54)',
  'Mumbai Advisory Desk — Bandra Kurla Complex (BKC)',
  'Bengaluru Advisory Desk — Hebbal / Bellary Road',
  'Pune Advisory Desk — Kharadi / Koregaon Park',
  'Gurugram & Delhi NCR Desk — Golf Course Extension Road',
  'Hyderabad Advisory Desk — HITEC City / Financial District',
  'Ahmedabad & Surat Desk — SG Highway / GIFT City',
  'Chennai Advisory Desk — Mount Poonamallee Road / OMR',
  'Kolkata Advisory Desk — Salt Lake Sector V / Park Street',
  'Chandigarh & Goa Desk — Sector 17 / Panaji Advisory',
  'Jaipur Advisory Desk — Malviya Nagar (JLN Marg)',
  'Bhopal Advisory Desk — Arera Colony',
] as const;

export function formatPricePerSqFt(
  property: Pick<Property, 'listingType' | 'priceInr' | 'monthlyRentInr' | 'areaSqFt' | 'carpetAreaSqFt'>
): string | null {
  const price = getEffectivePrice(property);
  const area = property.carpetAreaSqFt && property.carpetAreaSqFt > 0 ? property.carpetAreaSqFt : property.areaSqFt;
  if (!price || price <= 0 || !area || area <= 0) return null;
  const perSqFt = Math.round(price / area);
  if (perSqFt <= 0) return null;
  return property.listingType === 'rent'
    ? `₹${perSqFt.toLocaleString('en-IN')} / sq.ft / mo`
    : `₹${perSqFt.toLocaleString('en-IN')} / sq.ft`;
}

export function formatBudgetRange(minInr: number, maxInr: number, listingType: ListingType): string {
  if (minInr > 0 && maxInr > 0) {
    return `${formatINR(minInr, listingType)} — ${formatINR(maxInr, listingType)}`;
  }
  if (maxInr > 0) {
    return `Up to ${formatINR(maxInr, listingType)}`;
  }
  if (minInr > 0) {
    return `From ${formatINR(minInr, listingType)}`;
  }
  return 'Flexible Budget';
}

export function generateReferenceCode(prefix: 'REQ' | 'VIS'): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  const suffix = Date.now().toString(36).slice(-2).toUpperCase();
  return `${prefix}-${num}${suffix}`;
}

export interface RequirementMatchInput {
  listingType: ListingType;
  city: string;
  localities?: string;
  categoryGroup?: string;
  category?: string;
  minBudgetInr: number;
  maxBudgetInr: number;
  minAreaSqFt?: number;
  bedrooms?: number;
}

export interface ScoredPropertyMatch {
  property: Property;
  score: number;
  matchTier: 'Exact Match' | 'Close Match' | 'Nearby Alternative';
  reasons: string[];
}

export function citiesMatchStrictly(selectedCity: string, propCity: string, propSlug?: string): boolean {
  const clean = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .split(',')[0]
      .replace(/\s+/g, ' ')
      .trim();
  const rc = clean(selectedCity);
  const pc = clean(propCity);
  const ps = (propSlug || '').trim().toLowerCase();
  if (!rc) return true;
  if (rc === pc || rc === ps) return true;
  if ((rc === 'bangalore' && pc === 'bengaluru') || (rc === 'bengaluru' && pc === 'bangalore')) {
    return true;
  }
  if ((rc === 'gurgaon' && pc === 'gurugram') || (rc === 'gurugram' && pc === 'gurgaon')) {
    return true;
  }
  if ((rc === 'calcutta' && pc === 'kolkata') || (rc === 'kolkata' && pc === 'calcutta')) {
    return true;
  }
  if ((rc === 'bombay' && pc === 'mumbai') || (rc === 'mumbai' && pc === 'bombay')) {
    return true;
  }
  if ((rc === 'madras' && pc === 'chennai') || (rc === 'chennai' && pc === 'madras')) {
    return true;
  }
  if ((rc === 'poona' && pc === 'pune') || (rc === 'pune' && pc === 'poona')) {
    return true;
  }
  const ncrAliases = new Set(['delhi ncr', 'delhi', 'new delhi', 'ncr']);
  if (ncrAliases.has(rc) && (ncrAliases.has(pc) || pc === 'gurugram' || pc === 'noida')) {
    return true;
  }
  if ((rc === 'gurugram' || rc === 'noida') && ncrAliases.has(pc)) {
    return true;
  }
  return false;
}

function citiesMatchForRequirement(reqCity: string, propCity: string): boolean {
  return citiesMatchStrictly(reqCity, propCity);
}

export function scorePropertiesForRequirement(
  req: RequirementMatchInput,
  properties: Property[]
): ScoredPropertyMatch[] {
  const localityTokens = (req.localities || '')
    .toLowerCase()
    .replace(/[,/|-]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !['prime', 'corridor', 'corridors', 'area', 'near', 'road', 'city'].includes(t));

  const scored: ScoredPropertyMatch[] = [];

  for (const p of properties) {
    if (isPubliclyHiddenStatus(p) || isClosedOrUnavailableStatus(p.verificationStatus)) continue;

    let score = 0;
    const reasons: string[] = [];

    const sameMode = p.listingType === req.listingType;
    if (sameMode) {
      score += 24;
      reasons.push(p.listingType === 'buy' ? 'For Sale' : 'For Rent');
    }

    const sameCity = citiesMatchForRequirement(req.city, p.city);
    if (req.city.trim() && !sameCity) {
      // Strictly never show unrelated cities when client explicitly requested a city
      continue;
    }
    if (sameCity) {
      score += 28;
      reasons.push(p.city);
    }

    const exactCategoryMatch = req.category ? matchesCategoryFilter(p, req.category) : false;
    const reqCatLower = (req.category || '').toLowerCase();
    const propCatLower = (p.category || '').toLowerCase();
    const softCategoryMatch =
      !exactCategoryMatch &&
      reqCatLower.length > 0 &&
      ((reqCatLower.includes('apartment') && (propCatLower.includes('apartment') || propCatLower.includes('flat') || propCatLower.includes('penthouse'))) ||
        (reqCatLower.includes('office') && (propCatLower.includes('office') || propCatLower.includes('it park'))) ||
        (reqCatLower.includes('warehouse') && (propCatLower.includes('warehouse') || propCatLower.includes('industrial'))) ||
        (reqCatLower.includes('commercial') && p.categoryGroup === 'Commercial') ||
        (reqCatLower.includes('villa') && (propCatLower.includes('villa') || propCatLower.includes('bungalow') || propCatLower.includes('farmhouse'))) ||
        (reqCatLower.includes('plot') && (propCatLower.includes('plot') || propCatLower.includes('land'))));

    const sameGroup = Boolean(req.categoryGroup && p.categoryGroup && p.categoryGroup === req.categoryGroup);
    const crossCommercialInvestment =
      (req.categoryGroup === 'Investment' && p.categoryGroup === 'Commercial') ||
      (req.categoryGroup === 'Commercial' && p.categoryGroup === 'Investment');

    if (exactCategoryMatch) {
      score += 20;
      reasons.push(p.category);
    } else if (softCategoryMatch) {
      score += 14;
      reasons.push(p.category);
    } else if (sameGroup) {
      score += 10;
      reasons.push(p.categoryGroup || p.category);
    } else if (crossCommercialInvestment) {
      score += 6;
    }

    const locHaystack = `${p.locality} ${p.address} ${p.buildingName || ''} ${p.projectName || ''}`.toLowerCase();
    if (localityTokens.length > 0 && localityTokens.some((tok) => locHaystack.includes(tok))) {
      score += 12;
      reasons.push(`Near ${p.locality}`);
    }

    const effective = getEffectivePrice(p);
    let withinBudgetStrict = true;
    if (effective > 0 && (req.minBudgetInr > 0 || req.maxBudgetInr > 0)) {
      const aboveMin = req.minBudgetInr <= 0 || effective >= req.minBudgetInr;
      const belowMax = req.maxBudgetInr <= 0 || effective <= req.maxBudgetInr;
      const aboveMinFlex = req.minBudgetInr <= 0 || effective >= req.minBudgetInr * 0.65;
      const belowMaxFlex = req.maxBudgetInr <= 0 || effective <= req.maxBudgetInr * 1.4;
      const withinWide =
        (req.minBudgetInr <= 0 || effective >= req.minBudgetInr * 0.45) &&
        (req.maxBudgetInr <= 0 || effective <= req.maxBudgetInr * 1.85);

      if (aboveMin && belowMax) {
        score += 18;
        reasons.push('Within Budget');
      } else if (aboveMinFlex && belowMaxFlex) {
        score += 11;
        reasons.push('Near Budget');
      } else if (withinWide) {
        score += 4;
        withinBudgetStrict = false;
      } else {
        withinBudgetStrict = false;
      }
    } else if (effective === 0) {
      score += 6;
      reasons.push('Price on Request');
    } else {
      score += 10;
    }

    if (req.bedrooms && req.bedrooms > 0 && p.bedrooms > 0) {
      if (p.bedrooms >= req.bedrooms) {
        score += 8;
        reasons.push(`${p.bedrooms} BHK`);
      } else if (p.bedrooms === req.bedrooms - 1) {
        score += 4;
        reasons.push(`${p.bedrooms} BHK`);
      }
    }

    if (req.minAreaSqFt && req.minAreaSqFt > 0 && p.areaSqFt > 0) {
      if (p.areaSqFt >= req.minAreaSqFt * 0.85) {
        score += 6;
        reasons.push(`${Math.round(p.areaSqFt).toLocaleString('en-IN')} sq.ft`);
      }
    }

    const pct = Math.min(100, Math.round(score));

    let matchTier: ScoredPropertyMatch['matchTier'] = 'Nearby Alternative';
    if (sameMode && sameCity && (exactCategoryMatch || softCategoryMatch || sameGroup) && withinBudgetStrict) {
      matchTier = 'Exact Match';
    } else if (sameCity && (sameMode || exactCategoryMatch || softCategoryMatch || sameGroup)) {
      matchTier = 'Close Match';
    } else if (sameMode && (exactCategoryMatch || softCategoryMatch) && withinBudgetStrict) {
      matchTier = 'Close Match';
    }

    scored.push({
      property: p,
      score: pct,
      matchTier,
      reasons: reasons.slice(0, 4),
    });
  }

  const tierRank: Record<ScoredPropertyMatch['matchTier'], number> = {
    'Exact Match': 3,
    'Close Match': 2,
    'Nearby Alternative': 1,
  };

  scored.sort((a, b) => {
    if (tierRank[b.matchTier] !== tierRank[a.matchTier]) {
      return tierRank[b.matchTier] - tierRank[a.matchTier];
    }
    return b.score - a.score;
  });

  const strong = scored.filter((s) => s.matchTier !== 'Nearby Alternative');
  if (strong.length > 0) {
    return strong;
  }
  if (scored.length > 0) {
    return scored.slice(0, 8);
  }

  // Fallback if the requested city has zero active listings yet: surface closest matches from all cities
  const crossCity: ScoredPropertyMatch[] = [];
  for (const p of properties) {
    if (isPubliclyHiddenStatus(p) || isClosedOrUnavailableStatus(p.verificationStatus)) continue;
    let score = 0;
    const reasons: string[] = ['Other City Option'];
    if (p.listingType === req.listingType) {
      score += 24;
      reasons.push(p.listingType === 'buy' ? 'For Sale' : 'For Rent');
    }
    const exactCat = req.category ? matchesCategoryFilter(p, req.category) : false;
    if (exactCat) {
      score += 22;
      reasons.push(p.category);
    } else if (req.categoryGroup && p.categoryGroup === req.categoryGroup) {
      score += 12;
      reasons.push(p.categoryGroup);
    }
    const effective = getEffectivePrice(p);
    if (
      effective > 0 &&
      (req.minBudgetInr <= 0 || effective >= req.minBudgetInr * 0.65) &&
      (req.maxBudgetInr <= 0 || effective <= req.maxBudgetInr * 1.4)
    ) {
      score += 16;
      reasons.push('Near Budget');
    } else if (effective === 0) {
      score += 6;
      reasons.push('Price on Request');
    }
    crossCity.push({
      property: p,
      score: Math.min(100, score),
      matchTier: 'Nearby Alternative',
      reasons: reasons.slice(0, 4),
    });
  }
  crossCity.sort((a, b) => b.score - a.score);
  return crossCity.slice(0, 6);
}

export function matchPropertiesForRequirement(
  req: RequirementMatchInput,
  properties: Property[]
): Property[] {
  return scorePropertiesForRequirement(req, properties).map((m) => m.property);
}

const SEARCH_SYNONYMS: Record<string, string[]> = {
  bangalore: ['bengaluru'],
  bengaluru: ['bangalore'],
  gurgaon: ['gurugram'],
  gurugram: ['gurgaon'],
  calcutta: ['kolkata'],
  kolkata: ['calcutta'],
  bombay: ['mumbai'],
  mumbai: ['bombay'],
  bkc: ['bandra kurla', 'bandra'],
  ncr: ['delhi', 'gurugram', 'noida'],
  flat: ['apartment', 'apartments', 'flats', 'bhk', 'residence'],
  flats: ['apartment', 'apartments', 'flat', 'bhk', 'residence'],
  apartment: ['apartments', 'flat', 'flats', 'bhk', 'residence'],
  apartments: ['apartment', 'flat', 'flats', 'bhk', 'residence'],
  home: ['villa', 'apartment', 'house', 'bungalow', 'residence'],
  house: ['independent', 'villa', 'bungalow', 'residence'],
  villa: ['villas', 'bungalow', 'estate'],
  villas: ['villa', 'bungalow', 'estate'],
  bungalow: ['bungalows', 'independent', 'villa'],
  office: ['offices', 'commercial', 'corporate', 'it park', 'business centre', 'business park', 'tower'],
  offices: ['office', 'commercial', 'corporate', 'it park', 'business centre', 'business park'],
  warehouse: ['warehouses', 'logistics', 'godown', 'industrial', 'storage'],
  warehouses: ['warehouse', 'logistics', 'godown', 'industrial', 'storage'],
  logistics: ['warehouse', 'warehouses', 'industrial'],
  mall: ['shopping mall', 'shopping malls', 'retail'],
  hotel: ['hotels', 'resort', 'resorts', 'hospitality'],
  resort: ['hotels', 'resorts', 'hospitality'],
  farmhouse: ['farmhouses', 'farm house', 'estate'],
  shop: ['retail', 'showroom', 'commercial'],
  plot: ['plots', 'land'],
  plots: ['plot', 'land'],
  land: ['plot', 'plots'],
  rent: ['lease', 'rental', 'rent'],
  lease: ['rent', 'rental', 'lease'],
  buy: ['sale', 'purchase', 'buy'],
  sale: ['buy', 'purchase', 'sale'],
};

/**
 * Smart multi-word Indian real estate search matcher with synonym expansion.
 */
export function matchesPropertySearch(
  property: Property,
  rawQuery: string,
  brokerLabel = ''
): boolean {
  const normalizeSearch = (s: string) =>
    s
      .toLowerCase()
      .replace(/(\d)\s*bhk/g, '$1bhk $1 bhk')
      .replace(/\bno\.\s*/g, ' ')
      .replace(/[.,/|-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const cleaned = normalizeSearch(rawQuery);
  if (!cleaned) return true;

  const stopWords = new Set(['in', 'at', 'for', 'near', 'the', 'of', 'and', 'to', 'a', 'on', 'no']);
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !stopWords.has(t));

  if (tokens.length === 0) return true;

  const haystack = normalizeSearch(
    [
      property.propertyCode || property.id,
      property.title,
      property.city,
      property.citySlug || '',
      property.locality,
      property.address,
      property.buildingName || '',
      property.projectName || '',
      property.developerName || '',
      property.category,
      property.categoryGroup || '',
      property.ownershipType || '',
      property.listingType === 'rent' ? 'rent lease rental' : 'buy sale purchase resale',
      property.bedrooms > 0 ? `${property.bedrooms}bhk ${property.bedrooms} bhk` : '',
      property.pinCode || '',
      property.furnishing || '',
      property.possessionStatus || '',
      property.description || '',
      (property.nearbyLandmarks || []).join(' '),
      brokerLabel,
    ].join(' ')
  );

  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    const alts = SEARCH_SYNONYMS[token];
    if (alts && alts.some((alt) => haystack.includes(alt))) return true;
    return false;
  });
}

/**
 * Matches exact property categories plus intuitive family groupings.
 */
export function matchesCategoryFilter(
  property: Pick<Property, 'category' | 'categoryGroup'>,
  selectedCategory: string
): boolean {
  if (!selectedCategory) return true;
  const pCat = property.category.toLowerCase();
  const sCat = selectedCategory.toLowerCase();
  if (pCat === sCat) return true;

  const officeFamily = [
    'office spaces',
    'corporate offices',
    'it parks & business centres',
    'furnished offices',
    'unfurnished offices',
    'coworking spaces',
    'commercial buildings',
  ];
  if (officeFamily.includes(sCat)) {
    return officeFamily.includes(pCat);
  }

  const apartmentFamily = ['residential flats & apartments', 'luxury penthouses'];
  if (sCat.includes('bhk') || sCat.includes('apartment') || sCat.includes('flat')) {
    return (
      pCat.includes('apartment') ||
      pCat.includes('flat') ||
      pCat.includes('bhk') ||
      apartmentFamily.includes(pCat)
    );
  }

  const plotFamily = ['residential plots', 'commercial plots', 'land investments'];
  if (plotFamily.includes(sCat)) {
    return plotFamily.includes(pCat);
  }

  const industrialFamily = ['warehouses', 'warehouses & logistics parks', 'industrial properties'];
  if (industrialFamily.includes(sCat)) {
    return industrialFamily.includes(pCat);
  }

  const villaFamily = ['luxury villas', 'bungalows', 'independent bungalows', 'independent houses'];
  if (villaFamily.includes(sCat)) {
    return villaFamily.includes(pCat);
  }

  const retailFamily = ['retail shops', 'showrooms', 'shopping malls'];
  if (retailFamily.includes(sCat)) {
    return retailFamily.includes(pCat);
  }

  return false;
}

export function getStampDutyRateByCity(city: string): { stampDutyPct: number; regPct: number; state: string } {
  const c = city.toLowerCase();
  if (c.includes('indore') || c.includes('bhopal')) {
    return { stampDutyPct: 7.5, regPct: 3.0, state: 'Madhya Pradesh' };
  }
  if (c.includes('mumbai') || c.includes('pune')) {
    return { stampDutyPct: 6.0, regPct: 1.0, state: 'Maharashtra' };
  }
  if (c.includes('bengaluru') || c.includes('bangalore')) {
    return { stampDutyPct: 5.6, regPct: 1.0, state: 'Karnataka' };
  }
  if (c.includes('hyderabad')) {
    return { stampDutyPct: 5.5, regPct: 0.5, state: 'Telangana' };
  }
  if (c.includes('chennai')) {
    return { stampDutyPct: 7.0, regPct: 2.0, state: 'Tamil Nadu' };
  }
  if (c.includes('ahmedabad') || c.includes('surat')) {
    return { stampDutyPct: 4.9, regPct: 1.0, state: 'Gujarat' };
  }
  if (c.includes('jaipur')) {
    return { stampDutyPct: 6.0, regPct: 1.0, state: 'Rajasthan' };
  }
  if (c.includes('gurugram') || c.includes('gurgaon')) {
    return { stampDutyPct: 7.0, regPct: 1.0, state: 'Haryana' };
  }
  if (c.includes('noida')) {
    return { stampDutyPct: 7.0, regPct: 1.0, state: 'Uttar Pradesh' };
  }
  if (c.includes('kolkata')) {
    return { stampDutyPct: 6.0, regPct: 1.0, state: 'West Bengal' };
  }
  if (c.includes('goa')) {
    return { stampDutyPct: 4.0, regPct: 2.0, state: 'Goa' };
  }
  if (c.includes('chandigarh')) {
    return { stampDutyPct: 6.0, regPct: 1.0, state: 'Chandigarh (UT)' };
  }
  return { stampDutyPct: 6.0, regPct: 1.0, state: 'Delhi NCR' };
}
