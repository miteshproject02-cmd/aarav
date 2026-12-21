import { CategoryGroup, Property } from '../types';

export interface GallerySlide {
  src: string;
  label: string;
  kind: 'real-owner' | 'real-wikimedia' | 'ai-interior';
}

export interface ResolvedPropertyMedia {
  slides: GallerySlide[];
  images: string[];
  labels: string[];
  hasVerifiedRealExterior: boolean;
  isRepresentativeAiVisual: boolean;
  realPhotoSourceNote?: string;
  realPhotoLookupUrl: string;
}

/**
 * Verified CC-licensed real Indian building & commercial corridor photographs
 * downloaded locally from Wikimedia Commons into /public/assets/real/.
 */
const REAL_BUILDING_PHOTOS: {
  match: string[];
  src: string;
  label: string;
  sourceNote: string;
}[] = [
  {
    match: ['apollo premier'],
    src: '/assets/real/apollo_premier_indore.jpg',
    label: 'Real Building · Apollo Premier, Indore',
    sourceNote: 'Verified real photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['surat diamond bourse'],
    src: '/assets/real/surat_diamond_bourse.jpg',
    label: 'Real Building · Surat Diamond Bourse',
    sourceNote: 'Verified real aerial photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['world trade park'],
    src: '/assets/real/world_trade_park_jaipur.jpg',
    label: 'Real Building · World Trade Park, Jaipur',
    sourceNote: 'Verified real photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['dlf cybercity chennai', 'dlf it park chennai'],
    src: '/assets/real/dlf_cybercity_chennai.jpg',
    label: 'Real Building · DLF Cybercity, Chennai',
    sourceNote: 'Verified real photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['c21', 'malhar mega', 'apollo arcade'],
    src: '/assets/real/malls_indore.jpg',
    label: 'Real Corridor · Indore Retail Belt',
    sourceNote: 'Verified real corridor photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['parinee crescenzo', 'bandra kurla', 'bkc'],
    src: '/assets/real/bkc_mumbai.jpg',
    label: 'Real District · BKC, Mumbai',
    sourceNote: 'Verified real commercial district photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['gowra palladium', 'hitec city', 'cyber towers'],
    src: '/assets/real/cyber_towers_hyderabad.jpg',
    label: 'Real District · HITEC City, Hyderabad',
    sourceNote: 'Verified real photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['sector v', 'salt lake'],
    src: '/assets/real/salt_lake_kolkata.jpg',
    label: 'Real District · Salt Lake Sector V, Kolkata',
    sourceNote: 'Verified real skyline photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['aipl business club', 'dlf cyber city'],
    src: '/assets/real/dlf_cybercity_gurugram.jpg',
    label: 'Real District · Cyber City, Gurugram',
    sourceNote: 'Verified real photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['stellar it park', 'ats pristine'],
    src: '/assets/real/noida_skyline.jpg',
    label: 'Real Skyline · Noida Corridor',
    sourceNote: 'Verified real photograph via Wikimedia Commons (CC-licensed).',
  },
  {
    match: ['magarpatta'],
    src: '/assets/real/magarpatta_pune.jpg',
    label: 'Real District · Magarpatta CyberCity, Pune',
    sourceNote: 'Verified real photograph via Wikimedia Commons (CC-licensed).',
  },
];

const REAL_CITY_CORRIDOR_PHOTOS: Record<
  string,
  { src: string; label: string; sourceNote: string }
> = {
  mumbai: {
    src: '/assets/real/bkc_mumbai.jpg',
    label: 'Real Corridor · BKC, Mumbai',
    sourceNote: 'Real commercial corridor photo (Wikimedia Commons). Specific unit photos on request.',
  },
  hyderabad: {
    src: '/assets/real/cyber_towers_hyderabad.jpg',
    label: 'Real Corridor · HITEC City, Hyderabad',
    sourceNote: 'Real commercial corridor photo (Wikimedia Commons). Specific unit photos on request.',
  },
  kolkata: {
    src: '/assets/real/salt_lake_kolkata.jpg',
    label: 'Real Corridor · Sector V, Kolkata',
    sourceNote: 'Real commercial corridor photo (Wikimedia Commons). Specific unit photos on request.',
  },
  gurugram: {
    src: '/assets/real/dlf_cybercity_gurugram.jpg',
    label: 'Real Corridor · Cyber City, Gurugram',
    sourceNote: 'Real commercial corridor photo (Wikimedia Commons). Specific unit photos on request.',
  },
  chennai: {
    src: '/assets/real/dlf_cybercity_chennai.jpg',
    label: 'Real Corridor · DLF Cybercity, Chennai',
    sourceNote: 'Real commercial corridor photo (Wikimedia Commons). Specific unit photos on request.',
  },
  jaipur: {
    src: '/assets/real/world_trade_park_jaipur.jpg',
    label: 'Real Landmark · World Trade Park, Jaipur',
    sourceNote: 'Real landmark photo (Wikimedia Commons). Specific unit photos on request.',
  },
  surat: {
    src: '/assets/real/surat_diamond_bourse.jpg',
    label: 'Real Landmark · Surat Diamond Bourse',
    sourceNote: 'Real landmark photo (Wikimedia Commons). Specific unit photos on request.',
  },
  pune: {
    src: '/assets/real/magarpatta_pune.jpg',
    label: 'Real Corridor · Magarpatta, Pune',
    sourceNote: 'Real commercial corridor photo (Wikimedia Commons). Specific unit photos on request.',
  },
  noida: {
    src: '/assets/real/noida_skyline.jpg',
    label: 'Real Skyline · Noida',
    sourceNote: 'Real skyline photo (Wikimedia Commons). Specific unit photos on request.',
  },
  bengaluru: {
    src: '/assets/real/bengaluru_skyline.jpg',
    label: 'Real Skyline · Bengaluru',
    sourceNote: 'Real skyline photo (Wikimedia Commons). Specific unit photos on request.',
  },
};

/**
 * High-resolution AI interior concept visuals tailored to space specifications:
 * seating bays, executive pantry, conference/director cabin, warehouse racking,
 * luxury flat living/dining, modular kitchen, retail interior & estate grounds.
 */
const AI_INTERIOR_ASSETS = {
  officeWorkstations: '/src/assets/images/office_workstations_seating_1797825396771.jpg',
  officePantry: '/src/assets/images/office_executive_pantry_1797825396291.jpg',
  officeBoardroom: '/src/assets/images/office_director_boardroom_1797825395664.jpg',
  officeExecutiveSuite: '/src/assets/images/corporate_office_interior_1797824666889.jpg',
  warehouseRacking: '/src/assets/images/warehouse_interior_racking_1797825396904.jpg',
  warehouseExteriorConcept: '/src/assets/images/industrial_warehouse_logistics_1797824666517.jpg',
  retailShowroom: '/src/assets/images/retail_showroom_plaza_1797824667330.jpg',
  flatLivingDining: '/src/assets/images/luxury_flat_living_dining_1797825399014.jpg',
  flatModularKitchen: '/src/assets/images/luxury_flat_modular_kitchen_1797825400211.jpg',
  villaCourtyard: '/src/assets/images/villa_bengaluru_courtyard_1796185510582.jpg',
  luxuryVilla: '/src/assets/images/hero_luxury_villa_1796185507658.jpg',
  grandEstate: '/src/assets/images/estate_delhi_lutyens_1796185510057.jpg',
  penthouseSky: '/src/assets/images/penthouse_mumbai_sea_1796185508813.jpg',
  luxuryApartmentTower: '/src/assets/images/luxury_apartment_tower_1797824667101.jpg',
  hotelResort: '/src/assets/images/boutique_hotel_resort_1797824668649.jpg',
  plottedCommunity: '/src/assets/images/premium_plotted_development_1797824669112.jpg',
} as const;

export const AI_LABEL = 'AI Interior Concept';

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function buildRealPhotoLookupUrl(name: string, city: string): string {
  const query = `${name} ${city} building exterior photo`.trim();
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(query)}`;
}

function findRealBuildingPhoto(
  buildingName: string,
  title: string,
  city: string,
  categoryGroup?: string
): { src: string; label: string; sourceNote: string; exactBuilding: boolean } | null {
  const haystack = `${buildingName} ${title}`.toLowerCase();
  for (const entry of REAL_BUILDING_PHOTOS) {
    if (entry.match.some((m) => haystack.includes(m))) {
      return { src: entry.src, label: entry.label, sourceNote: entry.sourceNote, exactBuilding: true };
    }
  }
  const cityKey = city.trim().toLowerCase();
  if (categoryGroup === 'Commercial' || categoryGroup === 'Investment') {
    const cityFallback = REAL_CITY_CORRIDOR_PHOTOS[cityKey];
    if (cityFallback) {
      return { ...cityFallback, exactBuilding: false };
    }
  }
  return null;
}

function buildAiInteriorSlides(property?: Partial<Property>, category = '', categoryGroup = ''): GallerySlide[] {
  const cat = `${category || property?.category || ''} ${categoryGroup || property?.categoryGroup || ''}`.toLowerCase();
  const office = property?.officeSpecs;
  const wh = property?.warehouseSpecs;
  const seats = office?.workstations;
  const cabins = office?.directorCabins;
  const conf = office?.conferenceRooms;
  const areaLabel = property?.carpetAreaSqFt || property?.areaSqFt
    ? `${Math.round(property.carpetAreaSqFt || property.areaSqFt || 0).toLocaleString('en-IN')} sq.ft`
    : '';

  // Warehouses & Industrial
  if (
    cat.includes('warehouse') ||
    cat.includes('logistics') ||
    cat.includes('industrial') ||
    cat.includes('cold storage') ||
    cat.includes('distribution') ||
    cat.includes('manufacturing') ||
    cat.includes('shed')
  ) {
    const heightLabel = wh?.clearCeilingHeightFt ? `${wh.clearCeilingHeightFt} ft Clear Height · ` : '';
    const dockLabel = wh?.loadingDocks ? `${wh.loadingDocks} Docks · ` : '';
    return [
      {
        src: AI_INTERIOR_ASSETS.warehouseRacking,
        label: `AI Interior · ${heightLabel}High-Bay Racking Floor`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.warehouseExteriorConcept,
        label: `AI Concept · ${dockLabel}Logistics Yard & Bays`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.officeWorkstations,
        label: 'AI Interior · Admin & Dispatch Office',
        kind: 'ai-interior',
      },
    ];
  }

  // Hospitality
  if (cat.includes('hotel') || cat.includes('resort') || cat.includes('hospitality')) {
    return [
      {
        src: AI_INTERIOR_ASSETS.hotelResort,
        label: 'AI Concept · Resort Courtyard & Pool',
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.flatLivingDining,
        label: 'AI Interior · Suite Lounge Concept',
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.officePantry,
        label: 'AI Interior · Guest Cafe & Lounge',
        kind: 'ai-interior',
      },
    ];
  }

  // Retail / Showrooms / Malls
  if (cat.includes('showroom') || cat.includes('retail') || cat.includes('shop') || cat.includes('mall')) {
    return [
      {
        src: AI_INTERIOR_ASSETS.retailShowroom,
        label: `AI Concept · Double-Height Showroom${areaLabel ? ` (${areaLabel})` : ''}`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.officeExecutiveSuite,
        label: 'AI Interior · Client Lounge & Finish',
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.officePantry,
        label: 'AI Interior · Staff Pantry & Refreshment Bar',
        kind: 'ai-interior',
      },
    ];
  }

  // Corporate Offices, IT Parks, Furnished/Unfurnished, Coworking, Pre-Leased Commercial
  if (
    cat.includes('office') ||
    cat.includes('corporate') ||
    cat.includes('it park') ||
    cat.includes('business centre') ||
    cat.includes('coworking') ||
    cat.includes('commercial building') ||
    cat.includes('pre-leased') ||
    cat.includes('commercial investment') ||
    cat.includes('rental income') ||
    categoryGroup === 'Commercial'
  ) {
    const seatCaption = seats ? `${seats}-Seat ` : '';
    const boardCaption =
      cabins || conf
        ? `${cabins ? `${cabins} Cabin` : ''}${cabins && conf ? ' · ' : ''}${conf ? `${conf} Conf.` : ''} `
        : '';
    return [
      {
        src: AI_INTERIOR_ASSETS.officeWorkstations,
        label: `AI Interior · ${seatCaption}Workstations & Seating${areaLabel ? ` (${areaLabel})` : ''}`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.officePantry,
        label: `AI Interior · ${office?.pantry ? 'Dedicated ' : ''}Pantry & Breakout Cafe`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.officeBoardroom,
        label: `AI Interior · ${boardCaption}Director Cabin & Boardroom`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.officeExecutiveSuite,
        label: 'AI Interior · Reception & Executive Suite',
        kind: 'ai-interior',
      },
    ];
  }

  // Plots & Land
  if (cat.includes('plot') || cat.includes('land') || cat.includes('gated')) {
    return [
      {
        src: AI_INTERIOR_ASSETS.plottedCommunity,
        label: 'AI Concept · Master-Planned Enclave View',
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.villaCourtyard,
        label: 'AI Concept · Sample Villa Build-Out',
        kind: 'ai-interior',
      },
    ];
  }

  // Penthouses
  if (cat.includes('penthouse')) {
    return [
      {
        src: AI_INTERIOR_ASSETS.penthouseSky,
        label: 'AI Concept · Sky Terrace & Panoramic Deck',
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.flatLivingDining,
        label: `AI Interior · Living & Dining Salon${areaLabel ? ` (${areaLabel})` : ''}`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.flatModularKitchen,
        label: 'AI Interior · Modular Kitchen & Island',
        kind: 'ai-interior',
      },
    ];
  }

  // Villas, Bungalows, Farmhouses, Independent Houses, Duplexes
  if (
    cat.includes('villa') ||
    cat.includes('bungalow') ||
    cat.includes('farmhouse') ||
    cat.includes('independent house') ||
    cat.includes('duplex')
  ) {
    const heroChoices = [
      AI_INTERIOR_ASSETS.luxuryVilla,
      AI_INTERIOR_ASSETS.villaCourtyard,
      AI_INTERIOR_ASSETS.grandEstate,
    ];
    const seed = hashString(property?.id || property?.title || category);
    return [
      {
        src: AI_INTERIOR_ASSETS.flatLivingDining,
        label: `AI Interior · Living & Dining Hall${property?.bedrooms ? ` (${property.bedrooms} BHK)` : ''}`,
        kind: 'ai-interior',
      },
      {
        src: AI_INTERIOR_ASSETS.flatModularKitchen,
        label: 'AI Interior · Modular Kitchen & Dining Counter',
        kind: 'ai-interior',
      },
      {
        src: heroChoices[seed % heroChoices.length],
        label: 'AI Concept · Courtyard & Residence Style',
        kind: 'ai-interior',
      },
    ];
  }

  // Flats & Apartments (default residential)
  return [
    {
      src: AI_INTERIOR_ASSETS.flatLivingDining,
      label: `AI Interior · ${property?.bedrooms ? `${property.bedrooms} BHK ` : ''}Living & Dining${areaLabel ? ` (${areaLabel})` : ''}`,
      kind: 'ai-interior',
    },
    {
      src: AI_INTERIOR_ASSETS.flatModularKitchen,
      label: 'AI Interior · Modular Kitchen & Island',
      kind: 'ai-interior',
    },
    {
      src: AI_INTERIOR_ASSETS.luxuryApartmentTower,
      label: 'AI Concept · Residential Courtyard & Amenities',
      kind: 'ai-interior',
    },
  ];
}

/**
 * Returns real verified building photo(s) FIRST (owner-uploaded > Wikimedia CC-licensed),
 * followed by spec-tailored AI interior concepts (seating, pantry, boardroom, warehouse
 * racking, living/dining, modular kitchen). Never mislabels AI visuals as real exteriors.
 */
export function getPropertyDisplayMedia(property: Property): ResolvedPropertyMedia {
  const realLookupName = property.buildingName || property.projectName || property.title;
  const realPhotoLookupUrl = buildRealPhotoLookupUrl(realLookupName, property.city);
  const aiInteriors = buildAiInteriorSlides(property, property.category, property.categoryGroup);

  if (Array.isArray(property.images) && property.images.length > 0) {
    const ownerSlides: GallerySlide[] = property.images.map((src, idx) => ({
      src,
      label: property.imageLabels?.[idx] || 'Verified Owner Photo',
      kind: 'real-owner',
    }));
    const slides = [...ownerSlides, ...aiInteriors];
    return {
      slides,
      images: slides.map((s) => s.src),
      labels: slides.map((s) => s.label),
      hasVerifiedRealExterior: true,
      isRepresentativeAiVisual: false,
      realPhotoSourceNote: 'Includes owner/advisory-uploaded building photographs.',
      realPhotoLookupUrl,
    };
  }

  const realMatch = findRealBuildingPhoto(
    property.buildingName || property.projectName || '',
    property.title,
    property.city,
    property.categoryGroup
  );

  const slides: GallerySlide[] = realMatch
    ? [
        {
          src: realMatch.src,
          label: realMatch.label,
          kind: 'real-wikimedia',
        },
        ...aiInteriors,
      ]
    : aiInteriors;

  return {
    slides,
    images: slides.map((s) => s.src),
    labels: slides.map((s) => s.label),
    hasVerifiedRealExterior: Boolean(realMatch),
    isRepresentativeAiVisual: !realMatch,
    realPhotoSourceNote: realMatch?.sourceNote,
    realPhotoLookupUrl,
  };
}

/**
 * Resolves the cover photo for a Landmark Project card — prioritises verified real
 * Wikimedia Commons photos whenever available; otherwise shows a tailored interior concept.
 */
export function getCategoryVisualGallery(
  category: string,
  categoryGroup?: string,
  seed = '',
  projectName = '',
  city = ''
): { images: string[]; labels: string[]; isReal: boolean } {
  const realMatch = projectName
    ? findRealBuildingPhoto(projectName, projectName, city, categoryGroup)
    : null;
  if (realMatch) {
    return {
      images: [realMatch.src],
      labels: [realMatch.label],
      isReal: true,
    };
  }

  const aiSlides = buildAiInteriorSlides(
    {
      id: seed,
      title: projectName,
      category,
      categoryGroup: categoryGroup as CategoryGroup | undefined,
    },
    category,
    categoryGroup
  );
  return {
    images: aiSlides.map((s) => s.src),
    labels: aiSlides.map((s) => s.label),
    isReal: false,
  };
}
