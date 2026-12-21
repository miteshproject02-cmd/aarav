import React, { useState } from 'react';
import { Globe, Sparkles, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALL_PROPERTY_CATEGORIES,
  PROPERTY_CATEGORY_GROUPS,
} from '../data/sampleData';
import { ImageUploader } from './ImageUploader';
import {
  ApartmentSpecs,
  AvailabilityStatus,
  CategoryGroup,
  FurnishingStatus,
  ListingType,
  OfficeSpecs,
  PossessionStatus,
  Property,
  VerificationStatus,
  VillaSpecs,
  WarehouseSpecs,
} from '../types';
import {
  ADMIN_PROPERTY_STATUSES,
  hasVerificationEvidence,
  isVerifiedBadgeEligible,
  normalizeVerificationStatus,
  slugifyCity,
} from '../lib/format';

interface PropertyFormModalProps {
  initialProperty?: Property | null;
  prefillDraft?: Partial<Property> | null;
  onClose: () => void;
}

const IMAGE_PROVENANCE_LABELS = [
  'Building Exterior',
  'Property Interior',
  'Office Interior',
  'Warehouse Interior',
  'Floor Plan',
  'Architectural Render',
  'Representative Image',
] as const;

export const PropertyFormModal: React.FC<PropertyFormModalProps> = ({
  initialProperty,
  prefillDraft,
  onClose,
}) => {
  const { agents, cities, isAdmin, saveProperty } = useApp();
  const seed = initialProperty || prefillDraft || undefined;

  const [propertyCode, setPropertyCode] = useState(seed?.propertyCode || '');
  const [title, setTitle] = useState(seed?.title || '');
  const [city, setCity] = useState(seed?.city || cities[0]?.name || 'Indore');
  const [stateName, setStateName] = useState(
    seed?.state ||
      cities.find((c) => c.name === (seed?.city || 'Indore'))?.state ||
      'Madhya Pradesh'
  );
  const [locality, setLocality] = useState(seed?.locality || '');
  const [address, setAddress] = useState(seed?.address || '');
  const [pinCode, setPinCode] = useState(seed?.pinCode || '');
  const [googleMapsUrl, setGoogleMapsUrl] = useState(seed?.googleMapsUrl || '');
  const [buildingName, setBuildingName] = useState(seed?.buildingName || '');
  const [projectName, setProjectName] = useState(seed?.projectName || '');
  const [developerName, setDeveloperName] = useState(seed?.developerName || '');

  const [listingType, setListingType] = useState<ListingType>(
    seed?.listingType || 'buy'
  );
  const [priceInr, setPriceInr] = useState(String(seed?.priceInr || 0));
  const [monthlyRentInr, setMonthlyRentInr] = useState(
    String(seed?.monthlyRentInr || 0)
  );
  const [securityDepositInr, setSecurityDepositInr] = useState(
    String(seed?.securityDepositInr || 0)
  );
  const [maintenanceMonthlyInr, setMaintenanceMonthlyInr] = useState(
    String(seed?.maintenanceMonthlyInr || 0)
  );
  const [priceDisplayOverride, setPriceDisplayOverride] = useState(
    seed?.priceDisplayOverride || ''
  );
  const [ownershipType, setOwnershipType] = useState(seed?.ownershipType || '');

  const [categoryGroup, setCategoryGroup] = useState<CategoryGroup>(
    seed?.categoryGroup || 'Residential'
  );
  const [category, setCategory] = useState(
    seed?.category || ALL_PROPERTY_CATEGORIES[0]
  );

  const [bedrooms, setBedrooms] = useState(String(seed?.bedrooms ?? 0));
  const [bathrooms, setBathrooms] = useState(String(seed?.bathrooms ?? 2));
  const [carpetAreaSqFt, setCarpetAreaSqFt] = useState(
    String(seed?.carpetAreaSqFt || '')
  );
  const [builtUpAreaSqFt, setBuiltUpAreaSqFt] = useState(
    String(seed?.builtUpAreaSqFt || seed?.areaSqFt || '')
  );
  const [parkingSpaces, setParkingSpaces] = useState(
    String(seed?.parkingSpaces ?? 2)
  );
  const [floorInfo, setFloorInfo] = useState(seed?.floorInfo || 'Not Disclosed');
  const [furnishing, setFurnishing] = useState<FurnishingStatus>(
    seed?.furnishing || 'Not Disclosed'
  );
  const [possessionStatus, setPossessionStatus] = useState<PossessionStatus>(
    seed?.possessionStatus || 'Ready to Move'
  );
  const [possessionDate, setPossessionDate] = useState(seed?.possessionDate || '');
  const [reraNumber, setReraNumber] = useState(seed?.reraNumber || 'Not disclosed');

  const [availability, setAvailability] = useState<AvailabilityStatus>(
    seed?.availability || 'Verification Pending'
  );
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    normalizeVerificationStatus(seed?.verificationStatus)
  );
  const [featured, setFeatured] = useState(Boolean(seed?.featured));
  const [exclusive, setExclusive] = useState(Boolean(seed?.exclusive));

  const [sourceName, setSourceName] = useState(
    seed?.sourceName || 'AURELIA Advisory Desk'
  );
  const [sourceUrl, setSourceUrl] = useState(seed?.sourceUrl || '');
  const [verificationEvidence, setVerificationEvidence] = useState(
    seed?.verificationEvidence || ''
  );
  const [ownershipDocumentsText, setOwnershipDocumentsText] = useState(
    (seed?.ownershipDocuments || []).join(', ')
  );
  const [lastCheckedDate, setLastCheckedDate] = useState(
    seed?.lastCheckedDate || new Date().toISOString().slice(0, 10)
  );

  const [description, setDescription] = useState(seed?.description || '');
  const [amenitiesText, setAmenitiesText] = useState(
    (seed?.amenities || []).join(', ')
  );
  const [landmarksText, setLandmarksText] = useState(
    (seed?.nearbyLandmarks || []).join(', ')
  );
  const [images, setImages] = useState<string[]>(seed?.images || []);
  const [imageLabels, setImageLabels] = useState<string[]>(seed?.imageLabels || []);
  const [videoUrlsText, setVideoUrlsText] = useState(
    (seed?.videoUrls || []).join(', ')
  );
  const [brochureUrl, setBrochureUrl] = useState(seed?.brochureUrl || '');
  const [floorPlanUrl, setFloorPlanUrl] = useState(seed?.floorPlanUrl || '');

  // Category-specific specification state
  const [whTotalArea, setWhTotalArea] = useState(
    String(seed?.warehouseSpecs?.totalWarehouseAreaSqFt || '')
  );
  const [whAvailArea, setWhAvailArea] = useState(
    String(seed?.warehouseSpecs?.availableStorageAreaSqFt || '')
  );
  const [whCeilingHt, setWhCeilingHt] = useState(
    String(seed?.warehouseSpecs?.clearCeilingHeightFt || '')
  );
  const [whDocks, setWhDocks] = useState(
    seed?.warehouseSpecs?.loadingDocks !== undefined
      ? String(seed.warehouseSpecs.loadingDocks)
      : ''
  );
  const [whTruck, setWhTruck] = useState(seed?.warehouseSpecs?.truckAccessibility || '');
  const [whFloorLoad, setWhFloorLoad] = useState(seed?.warehouseSpecs?.floorLoadCapacity || '');
  const [whPower, setWhPower] = useState(seed?.warehouseSpecs?.industrialElectricity || '');
  const [whFire, setWhFire] = useState(seed?.warehouseSpecs?.fireSafety || '');
  const [whHighway, setWhHighway] = useState(seed?.warehouseSpecs?.highwayConnectivity || '');
  const [whUse, setWhUse] = useState(seed?.warehouseSpecs?.permittedUse || '');

  const [ofcFloor, setOfcFloor] = useState(seed?.officeSpecs?.floorNumber || '');
  const [ofcSeats, setOfcSeats] = useState(
    seed?.officeSpecs?.workstations !== undefined ? String(seed.officeSpecs.workstations) : ''
  );
  const [ofcCabins, setOfcCabins] = useState(
    seed?.officeSpecs?.directorCabins !== undefined ? String(seed.officeSpecs.directorCabins) : ''
  );
  const [ofcConf, setOfcConf] = useState(
    seed?.officeSpecs?.conferenceRooms !== undefined ? String(seed.officeSpecs.conferenceRooms) : ''
  );
  const [ofcPower, setOfcPower] = useState(seed?.officeSpecs?.powerBackup || '');
  const [ofcLift, setOfcLift] = useState(seed?.officeSpecs?.liftAndParking || '');

  const [vlPlotSize, setVlPlotSize] = useState(
    String(seed?.villaSpecs?.plotSizeSqFt || '')
  );
  const [vlFloors, setVlFloors] = useState(String(seed?.villaSpecs?.totalFloors || ''));
  const [vlParking, setVlParking] = useState(seed?.villaSpecs?.privateParking || '');
  const [vlSecurity, setVlSecurity] = useState(seed?.villaSpecs?.securityFacilities || '');

  const [aptBhk, setAptBhk] = useState(seed?.apartmentSpecs?.bhkConfig || '');
  const [aptFloor, setAptFloor] = useState(seed?.apartmentSpecs?.floorNumber || '');
  const [aptBalconies, setAptBalconies] = useState(
    seed?.apartmentSpecs?.balconies !== undefined ? String(seed.apartmentSpecs.balconies) : ''
  );
  const [aptMaintNote, setAptMaintNote] = useState(
    seed?.apartmentSpecs?.societyMaintenanceNote || ''
  );

  const defaultCityObj = cities.find((c) => c.name === city) || cities[0];
  const [lat, setLat] = useState(String(seed?.lat ?? defaultCityObj?.lat ?? 22.7533));
  const [lng, setLng] = useState(String(seed?.lng ?? defaultCityObj?.lng ?? 75.8937));
  const [coordinatesVerified, setCoordinatesVerified] = useState(
    Boolean(seed?.coordinatesVerified)
  );
  const [agentId, setAgentId] = useState(
    seed?.agentId || agents[0]?.id || 'broker_aurelia_indore'
  );

  const [researchLoading, setResearchLoading] = useState(false);
  const [researchNote, setResearchNote] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catLower = category.toLowerCase();
  const showWarehouseSection =
    catLower.includes('warehouse') || catLower.includes('industrial');
  const showOfficeSection =
    catLower.includes('office') ||
    catLower.includes('it park') ||
    catLower.includes('coworking') ||
    catLower.includes('showroom') ||
    catLower.includes('commercial building');
  const showVillaSection =
    catLower.includes('villa') ||
    catLower.includes('bungalow') ||
    catLower.includes('house') ||
    catLower.includes('farmhouse');
  const showApartmentSection =
    catLower.includes('apartment') ||
    catLower.includes('flat') ||
    catLower.includes('bhk') ||
    catLower.includes('penthouse');

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const match = cities.find((c) => c.name === nextCity);
    if (match) {
      setStateName(match.state);
      if (!coordinatesVerified) {
        setLat(String(match.lat));
        setLng(String(match.lng));
      }
    }
  };

  const handleImagesChange = (nextImgs: string[]) => {
    setImages(nextImgs);
    setImageLabels((prev) =>
      nextImgs.map((_, idx) => prev[idx] || 'Building Exterior')
    );
  };

  const handleGoogleResearchLookup = async () => {
    const query = (projectName || buildingName || title).trim();
    if (!query || query.length < 2) {
      setError('Enter a Property Title, Building Name, or Project Name first to verify via Google Search.');
      return;
    }
    setError(null);
    setResearchNote(null);
    setResearchLoading(true);
    try {
      const resp = await fetch('/api/research/property', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, city, category }),
      });
      const data = (await resp.json()) as {
        error?: string;
        summary?: string;
        sources?: Array<{ url: string; title?: string }>;
        suggestedFields?: {
          projectName?: string;
          developerName?: string;
          city?: string;
          locality?: string;
          address?: string;
          reraNumber?: string;
          configurations?: string;
          priceNote?: string;
        };
        checkedAt?: string;
      };
      if (!resp.ok || data.error) {
        setError(data.error || 'Research lookup failed.');
        return;
      }
      const sf = data.suggestedFields || {};
      if (sf.projectName && !projectName) setProjectName(sf.projectName);
      if (sf.developerName && !developerName) setDeveloperName(sf.developerName);
      if (sf.locality && !locality) setLocality(sf.locality);
      if (sf.address && !address) setAddress(sf.address);
      if (sf.reraNumber && (!reraNumber || reraNumber === 'Not disclosed')) {
        setReraNumber(sf.reraNumber);
      }
      if (data.sources && data.sources[0]?.url && !sourceUrl) {
        setSourceUrl(data.sources[0].url);
        setSourceName(data.sources[0].title || 'Google Search Grounding');
      }
      if (data.checkedAt) setLastCheckedDate(data.checkedAt);
      if (data.summary) setResearchNote(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach property research service.');
    } finally {
      setResearchLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const builtUp = Number(builtUpAreaSqFt) || Number(carpetAreaSqFt) || 0;

      const warehouseSpecs: WarehouseSpecs | undefined = showWarehouseSection
        ? {
            ...(whTotalArea ? { totalWarehouseAreaSqFt: Number(whTotalArea) || 0 } : {}),
            ...(whAvailArea ? { availableStorageAreaSqFt: Number(whAvailArea) || 0 } : {}),
            ...(whCeilingHt ? { clearCeilingHeightFt: Number(whCeilingHt) || 0 } : {}),
            ...(whDocks !== '' ? { loadingDocks: Number(whDocks) || 0 } : {}),
            ...(whTruck ? { truckAccessibility: whTruck } : {}),
            ...(whFloorLoad ? { floorLoadCapacity: whFloorLoad } : {}),
            ...(whPower ? { industrialElectricity: whPower } : {}),
            ...(whFire ? { fireSafety: whFire } : {}),
            ...(whHighway ? { highwayConnectivity: whHighway } : {}),
            ...(whUse ? { permittedUse: whUse } : {}),
          }
        : undefined;

      const officeSpecs: OfficeSpecs | undefined = showOfficeSection
        ? {
            ...(ofcFloor ? { floorNumber: ofcFloor } : {}),
            ...(ofcSeats !== '' ? { workstations: Number(ofcSeats) || 0 } : {}),
            ...(ofcCabins !== '' ? { directorCabins: Number(ofcCabins) || 0 } : {}),
            ...(ofcConf !== '' ? { conferenceRooms: Number(ofcConf) || 0 } : {}),
            ...(ofcPower ? { powerBackup: ofcPower } : {}),
            ...(ofcLift ? { liftAndParking: ofcLift } : {}),
          }
        : undefined;

      const villaSpecs: VillaSpecs | undefined = showVillaSection
        ? {
            ...(vlPlotSize ? { plotSizeSqFt: Number(vlPlotSize) || 0 } : {}),
            ...(vlFloors ? { totalFloors: Number(vlFloors) || 0 } : {}),
            ...(vlParking ? { privateParking: vlParking } : {}),
            ...(vlSecurity ? { securityFacilities: vlSecurity } : {}),
          }
        : undefined;

      const apartmentSpecs: ApartmentSpecs | undefined = showApartmentSection
        ? {
            ...(aptBhk ? { bhkConfig: aptBhk } : {}),
            ...(aptFloor ? { floorNumber: aptFloor } : {}),
            ...(aptBalconies !== '' ? { balconies: Number(aptBalconies) || 0 } : {}),
            ...(aptMaintNote ? { societyMaintenanceNote: aptMaintNote } : {}),
          }
        : undefined;

      const parsedOwnershipDocs = ownershipDocumentsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedVideoUrls = videoUrlsText
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

      if (
        isVerifiedBadgeEligible(verificationStatus) &&
        !hasVerificationEvidence({
          sourceName,
          sourceUrl,
          verificationEvidence,
          ownershipDocuments: parsedOwnershipDocs,
        })
      ) {
        setError(
          'Evidence Required: Provide Source Name + Verification Evidence Notes, Source URL, or Ownership Documents before saving as Verified / Published.'
        );
        setSaving(false);
        return;
      }

      await saveProperty(
        {
          propertyCode,
          title,
          city,
          state: stateName,
          citySlug: slugifyCity(city),
          locality,
          address,
          pinCode,
          googleMapsUrl,
          buildingName,
          projectName,
          developerName,
          listingType,
          priceInr: listingType === 'buy' ? Number(priceInr) || 0 : 0,
          monthlyRentInr: listingType === 'rent' ? Number(monthlyRentInr) || 0 : 0,
          securityDepositInr: listingType === 'rent' ? Number(securityDepositInr) || 0 : 0,
          maintenanceMonthlyInr: Number(maintenanceMonthlyInr) || 0,
          priceDisplayOverride,
          ownershipType,
          categoryGroup,
          category,
          bedrooms: Number(bedrooms) || 0,
          bathrooms: Number(bathrooms) || 0,
          areaSqFt: builtUp,
          carpetAreaSqFt: Number(carpetAreaSqFt) || 0,
          builtUpAreaSqFt: builtUp,
          parkingSpaces: Number(parkingSpaces) || 0,
          floorInfo,
          furnishing,
          possessionStatus,
          possessionDate,
          reraNumber,
          ownershipDocuments: parsedOwnershipDocs,
          availability,
          verificationStatus,
          featured,
          exclusive,
          isSample: false,
          description,
          amenities: amenitiesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          nearbyLandmarks: landmarksText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          images,
          imageLabels: images.map((_, i) => imageLabels[i] || 'Building Exterior'),
          videoUrls: parsedVideoUrls,
          brochureUrl,
          floorPlanUrl,
          lat: Number(lat) || defaultCityObj?.lat || 22.7533,
          lng: Number(lng) || defaultCityObj?.lng || 75.8937,
          coordinatesVerified,
          sourceName,
          sourceUrl,
          verificationEvidence,
          lastCheckedDate,
          agentId,
          warehouseSpecs,
          officeSpecs,
          villaSpecs,
          apartmentSpecs,
        },
        initialProperty?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save property listing.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#171717]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#F8F6F1] border border-[#C6A66B]/40 w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-[#171717] text-[#F8F6F1] px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C6A66B]">
              AURELIA ESTATES · Guided Listing Editor
            </p>
            <h2 className="font-serif text-2xl font-normal">
              {initialProperty ? 'Edit Property Listing' : 'Add Verified Property Listing'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={researchLoading}
              onClick={() => void handleGoogleResearchLookup()}
              className="px-3.5 py-2 border border-[#C6A66B] text-[#C6A66B] hover:bg-[#C6A66B] hover:text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{researchLoading ? 'Searching Web...' : 'Verify via Google Search'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 text-[#F8F6F1]/70 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {researchNote && (
            <div className="p-4 bg-white border border-[#C6A66B]/60 space-y-2 text-xs text-[#171717]">
              <p className="font-mono uppercase tracking-[0.14em] text-[#A6864C] inline-flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Google Search Verification Summary (Empty fields auto-populated)
              </p>
              <p className="whitespace-pre-line leading-relaxed text-[#3A3A3A]">{researchNote}</p>
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525252] mb-1">Property Title *</label>
                <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. NRK Business Park — 2,400 sq. ft. Furnished Office" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Property ID / Code</label>
                <input type="text" value={propertyCode} onChange={(e) => setPropertyCode(e.target.value)} placeholder="e.g. IND-COM-010" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Building Name</label>
              <input type="text" value={buildingName} onChange={(e) => setBuildingName(e.target.value)} placeholder="e.g. NRK Business Park" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Project / Township Name</label>
              <input type="text" value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g. Apollo DB City" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Developer / Builder</label>
              <input type="text" value={developerName} onChange={(e) => setDeveloperName(e.target.value)} placeholder="e.g. NRK Group, Apollo Creations" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">
                City ({cities.length} Markets) *
              </label>
              <select value={city} onChange={(e) => handleCityChange(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm">
                {cities.map((c) => (
                  <option key={c.slug} value={c.name}>{c.name}, {c.state}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">State *</label>
              <input required type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="e.g. Madhya Pradesh" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Locality *</label>
              <input required type="text" value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="e.g. Scheme No. 54, Vijay Nagar" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">PIN Code (Only if verified)</label>
              <input type="text" value={pinCode} onChange={(e) => setPinCode(e.target.value)} placeholder="e.g. 452010" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm font-mono" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#525252] mb-1">Complete Verified Address *</label>
              <input required type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#525252] mb-1">Google Maps Location URL</label>
              <input type="url" value={googleMapsUrl} onChange={(e) => setGoogleMapsUrl(e.target.value)} placeholder="https://maps.google.com/?q=..." className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
          </div>

          {/* Strict Buy vs Rent Pricing Section */}
          <div className="p-5 bg-white border border-[#C6A66B]/40 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A6864C]">
                Transaction &amp; Pricing (Buy vs Rent Strictly Separated)
              </p>
              <div className="inline-flex border border-[#171717]">
                <button
                  type="button"
                  onClick={() => setListingType('buy')}
                  className={`px-4 py-1.5 text-xs font-semibold ${
                    listingType === 'buy' ? 'bg-[#171717] text-[#F8F6F1]' : 'text-[#171717]'
                  }`}
                >
                  For Sale
                </button>
                <button
                  type="button"
                  onClick={() => setListingType('rent')}
                  className={`px-4 py-1.5 text-xs font-semibold ${
                    listingType === 'rent' ? 'bg-[#171717] text-[#F8F6F1]' : 'text-[#171717]'
                  }`}
                >
                  For Rent / Lease
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {listingType === 'buy' ? (
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    Total Sale Price (INR ₹, 0 if Price on Request)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={10000000000}
                    value={priceInr}
                    onChange={(e) => setPriceInr(e.target.value)}
                    placeholder="Up to 1000000000 (₹100 Cr)"
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Monthly Rent (INR ₹ / month)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={monthlyRentInr}
                      onChange={(e) => setMonthlyRentInr(e.target.value)}
                      placeholder="e.g. 85000"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Security Deposit (INR ₹ — Separate)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={securityDepositInr}
                      onChange={(e) => setSecurityDepositInr(e.target.value)}
                      placeholder="e.g. 255000"
                      className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  Monthly Maintenance / CAM (INR ₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={maintenanceMonthlyInr}
                  onChange={(e) => setMaintenanceMonthlyInr(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  Price Override Label (Optional)
                </label>
                <input
                  type="text"
                  value={priceDisplayOverride}
                  onChange={(e) => setPriceDisplayOverride(e.target.value)}
                  placeholder='e.g. "Price on Request"'
                  className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  Ownership Type
                </label>
                <input
                  type="text"
                  value={ownershipType}
                  onChange={(e) => setOwnershipType(e.target.value)}
                  placeholder="Freehold / Leasehold / Company Lease"
                  className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                />
              </div>
            </div>
          </div>

          {/* Categories & Core Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Segment</label>
              <select
                value={categoryGroup}
                onChange={(e) => {
                  const g = e.target.value as CategoryGroup;
                  setCategoryGroup(g);
                  setCategory(PROPERTY_CATEGORY_GROUPS[g][0]);
                }}
                className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm"
              >
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Investment">Investment</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm">
                {PROPERTY_CATEGORY_GROUPS[categoryGroup].map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
                {!PROPERTY_CATEGORY_GROUPS[categoryGroup].includes(category) && (
                  <option value={category}>{category}</option>
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">RERA Number</label>
              <input type="text" value={reraNumber} onChange={(e) => setReraNumber(e.target.value)} placeholder="Not disclosed" className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Carpet Area (sq. ft.)</label>
              <input type="number" min={0} value={carpetAreaSqFt} onChange={(e) => setCarpetAreaSqFt(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Built-Up Area (sq. ft.)</label>
              <input type="number" min={0} value={builtUpAreaSqFt} onChange={(e) => setBuiltUpAreaSqFt(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Floor Info</label>
              <input type="text" value={floorInfo} onChange={(e) => setFloorInfo(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm" />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Bedrooms</label>
              <input type="number" min={0} max={30} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Bathrooms</label>
              <input type="number" min={0} max={30} value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Parking Spaces</label>
              <input type="number" min={0} value={parkingSpaces} onChange={(e) => setParkingSpaces(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Furnishing</label>
              <select value={furnishing} onChange={(e) => setFurnishing(e.target.value as FurnishingStatus)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm">
                <option value="Furnished">Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
                <option value="Warm Shell">Warm Shell</option>
                <option value="Bare Shell">Bare Shell</option>
                <option value="Not Disclosed">Not Disclosed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Possession Status</label>
              <select value={possessionStatus} onChange={(e) => setPossessionStatus(e.target.value as PossessionStatus)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm">
                <option value="Ready to Move">Ready to Move</option>
                <option value="Under Construction">Under Construction</option>
                <option value="New Launch">New Launch</option>
                <option value="Project Information Only">Project Information Only</option>
                <option value="Not Disclosed">Not Disclosed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Possession Date / Timeline</label>
              <input type="text" value={possessionDate} onChange={(e) => setPossessionDate(e.target.value)} placeholder="Immediate / Dec 2027" className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Availability</label>
              <select value={availability} onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm">
                <option value="Draft">Draft</option>
                <option value="Verification Pending">Verification Pending</option>
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Sold">Sold</option>
                <option value="Leased">Leased</option>
                <option value="Rented">Rented</option>
                <option value="Unavailable">Unavailable</option>
                <option value="Currently Unavailable">Currently Unavailable</option>
                <option value="Archived">Archived</option>
              </select>
            </div>
          </div>

          {/* Category-Specific Technical Specifications */}
          {showWarehouseSection && (
            <div className="p-5 bg-white border border-[#C6A66B]/45 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A6864C]">
                Warehouse &amp; Industrial Specifications
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Total Area (sq. ft.)</label>
                  <input type="number" min={0} value={whTotalArea} onChange={(e) => setWhTotalArea(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Available Storage (sq. ft.)</label>
                  <input type="number" min={0} value={whAvailArea} onChange={(e) => setWhAvailArea(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Clear Ceiling Height (ft)</label>
                  <input type="number" min={0} value={whCeilingHt} onChange={(e) => setWhCeilingHt(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Loading Docks / Bays</label>
                  <input type="number" min={0} value={whDocks} onChange={(e) => setWhDocks(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Truck Accessibility</label>
                  <input type="text" value={whTruck} onChange={(e) => setWhTruck(e.target.value)} placeholder="40-ft container access" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Floor Load Capacity</label>
                  <input type="text" value={whFloorLoad} onChange={(e) => setWhFloorLoad(e.target.value)} placeholder="5 Tonnes / sq.m FM-2" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Industrial Electricity</label>
                  <input type="text" value={whPower} onChange={(e) => setWhPower(e.target.value)} placeholder="3-Phase 100 KVA" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Fire Safety</label>
                  <input type="text" value={whFire} onChange={(e) => setWhFire(e.target.value)} placeholder="Hydrants & NOC" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Highway Connectivity</label>
                  <input type="text" value={whHighway} onChange={(e) => setWhHighway(e.target.value)} placeholder="AB Road / NH-52" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] text-[#525252] mb-1">Permitted Use</label>
                  <input type="text" value={whUse} onChange={(e) => setWhUse(e.target.value)} placeholder="FMCG, Cold Storage, E-Commerce Fulfilment, Light Manufacturing" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
              </div>
            </div>
          )}

          {showOfficeSection && (
            <div className="p-5 bg-white border border-[#C6A66B]/45 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A6864C]">
                Office / Commercial Floor Specifications
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Floor Number</label>
                  <input type="text" value={ofcFloor} onChange={(e) => setOfcFloor(e.target.value)} placeholder="4th Floor" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Workstations</label>
                  <input type="number" min={0} value={ofcSeats} onChange={(e) => setOfcSeats(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Director Cabins</label>
                  <input type="number" min={0} value={ofcCabins} onChange={(e) => setOfcCabins(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Conference Rooms</label>
                  <input type="number" min={0} value={ofcConf} onChange={(e) => setOfcConf(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Power Backup</label>
                  <input type="text" value={ofcPower} onChange={(e) => setOfcPower(e.target.value)} placeholder="100% DG Backup" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Lifts &amp; Parking</label>
                  <input type="text" value={ofcLift} onChange={(e) => setOfcLift(e.target.value)} placeholder="4 High-Speed Lifts + Basement" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
              </div>
            </div>
          )}

          {showVillaSection && (
            <div className="p-5 bg-white border border-[#C6A66B]/45 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A6864C]">
                Villa / Bungalow / Farmhouse Specifications
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Plot Area (sq. ft.)</label>
                  <input type="number" min={0} value={vlPlotSize} onChange={(e) => setVlPlotSize(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Total Floors / Levels</label>
                  <input type="number" min={1} value={vlFloors} onChange={(e) => setVlFloors(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Private Parking</label>
                  <input type="text" value={vlParking} onChange={(e) => setVlParking(e.target.value)} placeholder="4-Car Porch & Driveway" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Security &amp; Gating</label>
                  <input type="text" value={vlSecurity} onChange={(e) => setVlSecurity(e.target.value)} placeholder="Gated 24x7 CCTV Security" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
              </div>
            </div>
          )}

          {showApartmentSection && (
            <div className="p-5 bg-white border border-[#C6A66B]/45 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A6864C]">
                Residential Apartment / Penthouse Specifications
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">BHK Configuration</label>
                  <input type="text" value={aptBhk} onChange={(e) => setAptBhk(e.target.value)} placeholder="e.g. 4 BHK + Servant" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Unit Floor</label>
                  <input type="text" value={aptFloor} onChange={(e) => setAptFloor(e.target.value)} placeholder="e.g. 8th of 14 Floors" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Balconies</label>
                  <input type="number" min={0} value={aptBalconies} onChange={(e) => setAptBalconies(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono" />
                </div>
                <div>
                  <label className="block text-[11px] text-[#525252] mb-1">Society Maintenance Note</label>
                  <input type="text" value={aptMaintNote} onChange={(e) => setAptMaintNote(e.target.value)} placeholder="₹3.5/sq.ft or Verify at Society Office" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
                </div>
              </div>
            </div>
          )}

          {/* Source Attribution & Verification */}
          <div className="p-5 bg-white border border-[#E9E7E2] space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5C5C]">
              Source Provenance &amp; Verification Metadata
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Source Name</label>
                <input type="text" value={sourceName} onChange={(e) => setSourceName(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Original Source URL</label>
                <input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Last Checked Date</label>
                <input type="date" value={lastCheckedDate} onChange={(e) => setLastCheckedDate(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono" />
              </div>
              {isAdmin && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">
                      Workflow Status (10 Official States)
                    </label>
                    <select value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                      {ADMIN_PROPERTY_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                      <option value="Verified Listing">Verified Listing (Legacy)</option>
                      <option value="Availability Confirmed">Availability Confirmed (Legacy)</option>
                      <option value="Price on Request">Price on Request</option>
                      <option value="Project Information Only">Project Information Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1">Assigned Advisor</label>
                    <select value={agentId} onChange={(e) => setAgentId(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                      {agents.map((ag) => (
                        <option key={ag.id} value={ag.id}>{ag.name} ({ag.city})</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-4 pt-5 text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                      Featured
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input type="checkbox" checked={exclusive} onChange={(e) => setExclusive(e.target.checked)} />
                      Exclusive
                    </label>
                  </div>
                </>
              )}
              <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    Verification Evidence Notes (Required before Verified/Published)
                  </label>
                  <input
                    type="text"
                    value={verificationEvidence}
                    onChange={(e) => setVerificationEvidence(e.target.value)}
                    placeholder="e.g. Verified via MP RERA record & owner letter dated..."
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1">
                    Ownership Documents (comma separated titles or links)
                  </label>
                  <input
                    type="text"
                    value={ownershipDocumentsText}
                    onChange={(e) => setOwnershipDocumentsText(e.target.value)}
                    placeholder="Title Deed Ref, MP RERA Certificate, Allotment Letter"
                    className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Description, Amenities, Landmarks & Coordinates */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Description *</label>
              <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Amenities (comma separated)</label>
                <input type="text" value={amenitiesText} onChange={(e) => setAmenitiesText(e.target.value)} placeholder="Power Backup, Basement Parking, Elevators" className="w-full px-3.5 py-2 bg-white border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Nearby Landmarks (comma separated)</label>
                <input type="text" value={landmarksText} onChange={(e) => setLandmarksText(e.target.value)} placeholder="Vijay Nagar Square, AB Road, Orbit Mall" className="w-full px-3.5 py-2 bg-white border border-[#E9E7E2] text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Latitude</label>
                <input type="number" step="0.0001" value={lat} onChange={(e) => setLat(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">Longitude</label>
                <input type="number" step="0.0001" value={lng} onChange={(e) => setLng(e.target.value)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm font-mono" />
              </div>
              <label className="inline-flex items-center gap-2 text-xs pt-5 cursor-pointer">
                <input type="checkbox" checked={coordinatesVerified} onChange={(e) => setCoordinatesVerified(e.target.checked)} />
                Exact parcel GPS coordinates verified
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <ImageUploader
              images={images}
              onChange={handleImagesChange}
              maxImages={8}
              label="Genuine Verified Photographs (Leave empty to display Minimal Architectural Spec Plate)"
            />

            {images.length > 0 && (
              <div className="p-4 bg-white border border-[#E9E7E2] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5C5C5C]">
                  Photo Provenance Labels (Per Uploaded Image)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {images.map((_, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      <span className="font-mono text-[#737373] shrink-0">Photo #{idx + 1}:</span>
                      <select
                        value={imageLabels[idx] || 'Building Exterior'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setImageLabels((prev) => {
                            const copy = [...prev];
                            copy[idx] = val;
                            return copy;
                          });
                        }}
                        className="flex-1 px-2.5 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs"
                      >
                        {IMAGE_PROVENANCE_LABELS.map((lbl) => (
                          <option key={lbl} value={lbl}>{lbl}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  Video Tour URLs (comma separated)
                </label>
                <input
                  type="text"
                  value={videoUrlsText}
                  onChange={(e) => setVideoUrlsText(e.target.value)}
                  placeholder="https://youtube.com/..., https://..."
                  className="w-full px-3.5 py-2 bg-white border border-[#E9E7E2] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1">
                  Project Brochure PDF URL (Optional)
                </label>
                <input
                  type="url"
                  value={brochureUrl}
                  onChange={(e) => setBrochureUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2 bg-white border border-[#E9E7E2] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">
                Verified Floor Plan Image / CAD URL (Optional)
              </label>
              <input
                type="url"
                value={floorPlanUrl}
                onChange={(e) => setFloorPlanUrl(e.target.value)}
                placeholder="https://... (Leave blank unless a verified floor plan sheet is available)"
                className="w-full px-3.5 py-2 bg-white border border-[#E9E7E2] text-sm"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E9E7E2]">
            <button type="button" onClick={onClose} className="px-5 py-2.5 border border-[#E9E7E2] bg-white text-xs font-medium">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#2a2a2a] disabled:opacity-50"
            >
              {saving ? 'Saving...' : initialProperty ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
