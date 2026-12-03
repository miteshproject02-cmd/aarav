import { Timestamp } from 'firebase/firestore';
import { ListingType, Property } from '../types';

/**
 * Formats Indian Rupee amounts cleanly using Indian numbering system:
 * ₹25,000, ₹50,000, ₹1 Lakh, ₹25 Lakhs, ₹50 Lakhs, ₹1 Crore, ₹100 Crore
 */
export function formatINR(amount: number, listingType?: ListingType): string {
  if (!Number.isFinite(amount) || amount <= 0) return 'Contact for price';

  let formatted: string;
  if (amount >= 10000000) {
    const crores = amount / 10000000;
    const clean = Number.isInteger(crores)
      ? crores.toString()
      : crores >= 10
        ? crores.toFixed(1).replace(/\.0$/, '')
        : crores.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
    formatted = `₹${clean} Crore`;
  } else if (amount >= 100000) {
    const lakhs = amount / 100000;
    const clean = Number.isInteger(lakhs)
      ? lakhs.toString()
      : lakhs >= 10
        ? lakhs.toFixed(1).replace(/\.0$/, '')
        : lakhs.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
    formatted = `₹${clean} ${lakhs === 1 ? 'Lakh' : 'Lakhs'}`;
  } else {
    formatted = `₹${Math.round(amount).toLocaleString('en-IN')}`;
  }

  return listingType === 'rent' ? `${formatted} / month` : formatted;
}

/**
 * Resolves the authoritative numerical price for filtering/sorting while strictly
 * separating monthly rental prices from total purchase prices.
 */
export function getEffectivePrice(property: Pick<Property, 'listingType' | 'priceInr' | 'monthlyRentInr'>): number {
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
export function formatPropertyPricing(property: Pick<
  Property,
  'listingType' | 'priceInr' | 'monthlyRentInr' | 'securityDepositInr' | 'priceDisplayOverride'
>): { primary: string; secondary?: string } {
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
      return { primary: 'Contact for rent' };
    }
    const depositText =
      property.securityDepositInr && property.securityDepositInr > 0
        ? `Security Deposit: ${formatINR(property.securityDepositInr)}`
        : 'Security Deposit: Not disclosed';
    return {
      primary: formatINR(rent, 'rent'),
      secondary: depositText,
    };
  }

  const sale = getEffectivePrice(property);
  if (sale <= 0) {
    return { primary: 'Contact for price' };
  }
  return { primary: formatINR(sale, 'buy') };
}

export function formatSqFt(area?: number): string {
  if (!area || !Number.isFinite(area) || area <= 0) return 'Not disclosed';
  return `${Math.round(area).toLocaleString('en-IN')} sq. ft.`;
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
  const safeDigits = digits.length >= 10 ? digits : '919820000000';
  return `https://wa.me/${safeDigits}?text=${encodeURIComponent(message)}`;
}

export function buildGoogleMapsDirectionsUrl(address: string, city: string, lat?: number, lng?: number, verified?: boolean): string {
  if (verified && typeof lat === 'number' && typeof lng === 'number' && lat !== 0 && lng !== 0) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${lat},${lng}`)}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${address}, ${city}, India`)}`;
}

export function truncateText(str: string, maxLen: number): string {
  const trimmed = str.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AE';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const SALE_BUDGET_STEPS = [
  { label: '₹25 Lakhs', value: 2500000 },
  { label: '₹50 Lakhs', value: 5000000 },
  { label: '₹1 Crore', value: 10000000 },
  { label: '₹2.5 Crore', value: 25000000 },
  { label: '₹5 Crore', value: 50000000 },
  { label: '₹10 Crore', value: 100000000 },
  { label: '₹25 Crore', value: 250000000 },
  { label: '₹50 Crore', value: 500000000 },
  { label: '₹100 Crore', value: 1000000000 },
] as const;

export const RENT_BUDGET_STEPS = [
  { label: '₹25,000 / mo', value: 25000 },
  { label: '₹50,000 / mo', value: 50000 },
  { label: '₹1 Lakh / mo', value: 100000 },
  { label: '₹2.5 Lakhs / mo', value: 250000 },
  { label: '₹5 Lakhs / mo', value: 500000 },
  { label: '₹10 Lakhs / mo', value: 1000000 },
  { label: '₹25 Lakhs / mo', value: 2500000 },
  { label: '₹50 Lakhs / mo', value: 5000000 },
] as const;

export const OFFICE_BRANCHES = [
  'Indore Head Office — Vijay Nagar (AB Road)',
  'Mumbai Advisory Desk — Bandra Kurla Complex (BKC)',
  'Bengaluru Advisory Desk — Hebbal / Central Business District',
  'Pune Advisory Desk — Koregaon Park / Kharadi',
  'Gurugram & Delhi NCR Desk — Golf Course Extension Road',
  'Hyderabad Advisory Desk — HITEC City / Financial District',
  'Ahmedabad Advisory Desk — SG Highway / GIFT City',
  'Chennai Advisory Desk — Guindy / OMR',
  'Jaipur Advisory Desk — Malviya Nagar',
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

export function matchPropertiesForRequirement(
  req: {
    listingType: ListingType;
    city: string;
    categoryGroup?: string;
    category?: string;
    minBudgetInr: number;
    maxBudgetInr: number;
    bedrooms?: number;
  },
  properties: Property[]
): Property[] {
  return properties.filter((p) => {
    if (p.verificationStatus === 'Expired') return false;
    if (p.listingType !== req.listingType) return false;
    if (req.city && p.city.toLowerCase() !== req.city.toLowerCase()) return false;
    if (req.categoryGroup && p.categoryGroup && p.categoryGroup !== req.categoryGroup) return false;
    if (req.bedrooms && req.bedrooms > 0 && p.bedrooms > 0 && p.bedrooms < req.bedrooms) return false;

    const effective = getEffectivePrice(p);
    if (effective > 0) {
      if (req.minBudgetInr > 0 && effective < req.minBudgetInr * 0.75) return false;
      if (req.maxBudgetInr > 0 && effective > req.maxBudgetInr * 1.25) return false;
    }
    return true;
  });
}

const SEARCH_SYNONYMS: Record<string, string[]> = {
  bangalore: ['bengaluru'],
  bengaluru: ['bangalore'],
  gurgaon: ['gurugram'],
  gurugram: ['gurgaon'],
  bombay: ['mumbai'],
  mumbai: ['bombay'],
  bkc: ['bandra kurla', 'bandra'],
  ncr: ['delhi', 'gurugram', 'noida'],
  flat: ['apartment', 'apartments', 'bhk', 'residence'],
  flats: ['apartment', 'apartments', 'bhk', 'residence'],
  apartment: ['apartments', 'flat', 'bhk', 'residence'],
  apartments: ['apartment', 'flat', 'bhk', 'residence'],
  home: ['villa', 'apartment', 'house', 'bungalow', 'residence'],
  house: ['independent', 'villa', 'bungalow', 'residence'],
  villa: ['villas', 'bungalow', 'estate'],
  villas: ['villa', 'bungalow', 'estate'],
  office: ['offices', 'commercial', 'corporate', 'it park', 'business park', 'tower'],
  offices: ['office', 'commercial', 'corporate', 'it park', 'business park'],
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
 * Smart multi-word Indian real estate search matcher with synonym expansion
 * (e.g., "3 bhk indore", "bangalore villa", "bkc office", "vijay nagar rent").
 */
export function matchesPropertySearch(
  property: Property,
  rawQuery: string,
  brokerLabel = ''
): boolean {
  const cleaned = rawQuery
    .trim()
    .toLowerCase()
    .replace(/(\d)\s*bhk/g, '$1bhk $1 bhk')
    .replace(/[,/|-]+/g, ' ');
  if (!cleaned) return true;

  const stopWords = new Set(['in', 'at', 'for', 'near', 'the', 'of', 'and', 'to', 'a', 'on']);
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !stopWords.has(t));

  if (tokens.length === 0) return true;

  const haystack = [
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
    property.listingType === 'rent' ? 'rent lease rental' : 'buy sale purchase',
    property.bedrooms > 0 ? `${property.bedrooms}bhk ${property.bedrooms} bhk` : 'commercial office',
    property.pinCode || '',
    property.furnishing || '',
    property.possessionStatus || '',
    property.description || '',
    (property.nearbyLandmarks || []).join(' '),
    brokerLabel,
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((token) => {
    if (haystack.includes(token)) return true;
    const alts = SEARCH_SYNONYMS[token];
    if (alts && alts.some((alt) => haystack.includes(alt))) return true;
    return false;
  });
}

/**
 * Matches exact property categories plus intuitive family groupings
 * so selecting "Office Spaces" finds Corporate/Furnished/Unfurnished Offices
 * and "Residential Plots" also surfaces Land Investments.
 */
export function matchesCategoryFilter(
  property: Pick<Property, 'category' | 'categoryGroup'>,
  selectedCategory: string
): boolean {
  if (!selectedCategory) return true;
  if (property.category.toLowerCase() === selectedCategory.toLowerCase()) return true;

  if (selectedCategory === 'Office Spaces') {
    return [
      'Office Spaces',
      'Corporate Offices',
      'Furnished Offices',
      'Unfurnished Offices',
      'Coworking Spaces',
    ].includes(property.category);
  }
  if (selectedCategory === 'Residential Plots') {
    return property.category === 'Residential Plots' || property.category === 'Land Investments';
  }
  if (selectedCategory === 'Luxury Villas') {
    return (
      property.category === 'Luxury Villas' ||
      property.category === 'Bungalows' ||
      property.category === 'Independent Houses'
    );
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
  if (c.includes('ahmedabad')) {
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
  return { stampDutyPct: 6.0, regPct: 1.0, state: 'Delhi NCR' };
}

