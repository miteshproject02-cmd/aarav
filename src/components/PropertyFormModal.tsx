import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALL_PROPERTY_CATEGORIES,
  CITY_MARKETS,
  PROPERTY_CATEGORY_GROUPS,
} from '../data/sampleData';
import { ImageUploader } from './ImageUploader';
import {
  AvailabilityStatus,
  CategoryGroup,
  FurnishingStatus,
  ListingType,
  PossessionStatus,
  Property,
  VerificationStatus,
} from '../types';
import { slugifyCity } from '../lib/format';

interface PropertyFormModalProps {
  initialProperty?: Property | null;
  onClose: () => void;
}

export const PropertyFormModal: React.FC<PropertyFormModalProps> = ({
  initialProperty,
  onClose,
}) => {
  const { agents, isAdmin, saveProperty } = useApp();

  const [title, setTitle] = useState(initialProperty?.title || '');
  const [city, setCity] = useState(initialProperty?.city || 'Indore');
  const [locality, setLocality] = useState(initialProperty?.locality || '');
  const [address, setAddress] = useState(initialProperty?.address || '');
  const [pinCode, setPinCode] = useState(initialProperty?.pinCode || '');
  const [buildingName, setBuildingName] = useState(initialProperty?.buildingName || '');
  const [projectName, setProjectName] = useState(initialProperty?.projectName || '');
  const [developerName, setDeveloperName] = useState(initialProperty?.developerName || '');

  const [listingType, setListingType] = useState<ListingType>(
    initialProperty?.listingType || 'buy'
  );
  const [priceInr, setPriceInr] = useState(String(initialProperty?.priceInr || 0));
  const [monthlyRentInr, setMonthlyRentInr] = useState(
    String(initialProperty?.monthlyRentInr || 0)
  );
  const [securityDepositInr, setSecurityDepositInr] = useState(
    String(initialProperty?.securityDepositInr || 0)
  );
  const [priceDisplayOverride, setPriceDisplayOverride] = useState(
    initialProperty?.priceDisplayOverride || ''
  );

  const [categoryGroup, setCategoryGroup] = useState<CategoryGroup>(
    initialProperty?.categoryGroup || 'Residential'
  );
  const [category, setCategory] = useState(
    initialProperty?.category || ALL_PROPERTY_CATEGORIES[0]
  );

  const [bedrooms, setBedrooms] = useState(String(initialProperty?.bedrooms ?? 0));
  const [bathrooms, setBathrooms] = useState(String(initialProperty?.bathrooms ?? 2));
  const [carpetAreaSqFt, setCarpetAreaSqFt] = useState(
    String(initialProperty?.carpetAreaSqFt || '')
  );
  const [builtUpAreaSqFt, setBuiltUpAreaSqFt] = useState(
    String(initialProperty?.builtUpAreaSqFt || initialProperty?.areaSqFt || '')
  );
  const [parkingSpaces, setParkingSpaces] = useState(
    String(initialProperty?.parkingSpaces ?? 2)
  );
  const [floorInfo, setFloorInfo] = useState(initialProperty?.floorInfo || 'Not Disclosed');
  const [furnishing, setFurnishing] = useState<FurnishingStatus>(
    initialProperty?.furnishing || 'Not Disclosed'
  );
  const [possessionStatus, setPossessionStatus] = useState<PossessionStatus>(
    initialProperty?.possessionStatus || 'Ready to Move'
  );
  const [reraNumber, setReraNumber] = useState(initialProperty?.reraNumber || 'Not disclosed');

  const [availability, setAvailability] = useState<AvailabilityStatus>(
    initialProperty?.availability || 'Verification Pending'
  );
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    initialProperty?.verificationStatus || 'Pending'
  );
  const [featured, setFeatured] = useState(Boolean(initialProperty?.featured));
  const [exclusive, setExclusive] = useState(Boolean(initialProperty?.exclusive));

  const [sourceName, setSourceName] = useState(
    initialProperty?.sourceName || 'AURELIA Advisory Desk'
  );
  const [sourceUrl, setSourceUrl] = useState(initialProperty?.sourceUrl || '');
  const [lastCheckedDate, setLastCheckedDate] = useState(
    initialProperty?.lastCheckedDate || new Date().toISOString().slice(0, 10)
  );

  const [description, setDescription] = useState(initialProperty?.description || '');
  const [amenitiesText, setAmenitiesText] = useState(
    (initialProperty?.amenities || []).join(', ')
  );
  const [landmarksText, setLandmarksText] = useState(
    (initialProperty?.nearbyLandmarks || []).join(', ')
  );
  const [images, setImages] = useState<string[]>(initialProperty?.images || []);

  const defaultCityObj = CITY_MARKETS.find((c) => c.name === city) || CITY_MARKETS[0];
  const [lat, setLat] = useState(String(initialProperty?.lat ?? defaultCityObj.lat));
  const [lng, setLng] = useState(String(initialProperty?.lng ?? defaultCityObj.lng));
  const [coordinatesVerified, setCoordinatesVerified] = useState(
    Boolean(initialProperty?.coordinatesVerified)
  );
  const [agentId, setAgentId] = useState(
    initialProperty?.agentId || agents[0]?.id || 'broker_square_yards_indore'
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    const match = CITY_MARKETS.find((c) => c.name === nextCity);
    if (match && !coordinatesVerified) {
      setLat(String(match.lat));
      setLng(String(match.lng));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const builtUp = Number(builtUpAreaSqFt) || Number(carpetAreaSqFt) || 0;
      await saveProperty(
        {
          title,
          city,
          citySlug: slugifyCity(city),
          locality,
          address,
          pinCode,
          buildingName,
          projectName,
          developerName,
          listingType,
          priceInr: listingType === 'buy' ? Number(priceInr) || 0 : 0,
          monthlyRentInr: listingType === 'rent' ? Number(monthlyRentInr) || 0 : 0,
          securityDepositInr: listingType === 'rent' ? Number(securityDepositInr) || 0 : 0,
          priceDisplayOverride,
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
          reraNumber,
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
          lat: Number(lat) || defaultCityObj.lat,
          lng: Number(lng) || defaultCityObj.lng,
          coordinatesVerified,
          sourceName,
          sourceUrl,
          lastCheckedDate,
          agentId,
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
        <div className="sticky top-0 z-10 bg-[#171717] text-[#F8F6F1] px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C6A66B]">
              AURELIA ESTATES · Guided Listing Editor
            </p>
            <h2 className="font-serif text-2xl font-normal">
              {initialProperty ? 'Edit Property Listing' : 'Add Verified Property Listing'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-[#F8F6F1]/70 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#525252] mb-1">Property Title *</label>
              <input required type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. NRK Business Park — 2,400 sq. ft. Furnished Office" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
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
              <input type="text" value={developerName} onChange={(e) => setDeveloperName(e.target.value)} placeholder="e.g. Embassy Group, Panchshil Realty" className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">City (12 Markets) *</label>
              <select value={city} onChange={(e) => handleCityChange(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm">
                {CITY_MARKETS.map((c) => (
                  <option key={c.slug} value={c.name}>{c.name}, {c.state}</option>
                ))}
              </select>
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
              <label className="block text-xs font-medium text-[#525252] mb-1">Verified Public Address *</label>
              <input required type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm" />
            </div>
          </div>

          {/* Strict Buy vs Rent Pricing Section */}
          <div className="p-5 bg-white border border-[#C6A66B]/40 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A6864C]">
                Transaction & Pricing (Buy vs Rent Strictly Separated)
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
                    Total Sale Price (INR ₹, 0 if undisclosed)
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
                  Price Override Label (Optional)
                </label>
                <input
                  type="text"
                  value={priceDisplayOverride}
                  onChange={(e) => setPriceDisplayOverride(e.target.value)}
                  placeholder='e.g. "Contact for price"'
                  className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                />
              </div>
            </div>
          </div>

          {/* Categories & Specs */}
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
              <label className="block text-xs font-medium text-[#525252] mb-1">Possession</label>
              <select value={possessionStatus} onChange={(e) => setPossessionStatus(e.target.value as PossessionStatus)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm">
                <option value="Ready to Move">Ready to Move</option>
                <option value="Under Construction">Under Construction</option>
                <option value="New Launch">New Launch</option>
                <option value="Not Disclosed">Not Disclosed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1">Availability</label>
              <select value={availability} onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)} className="w-full px-3 py-2 bg-white border border-[#E9E7E2] text-sm">
                <option value="Verification Pending">Verification Pending</option>
                <option value="Available">Available</option>
                <option value="Reserved">Reserved</option>
                <option value="Sold">Sold</option>
                <option value="Leased">Leased</option>
              </select>
            </div>
          </div>

          {/* Source Attribution & Verification */}
          <div className="p-5 bg-white border border-[#E9E7E2] space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5C5C5C]">
              Source Provenance & Verification Metadata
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
                    <label className="block text-xs font-medium text-[#525252] mb-1">Verification Status</label>
                    <select value={verificationStatus} onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                      <option value="Pending">Pending</option>
                      <option value="Verified">Verified</option>
                      <option value="Needs Rechecking">Needs Rechecking</option>
                      <option value="Expired">Expired</option>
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

          <ImageUploader
            images={images}
            onChange={setImages}
            maxImages={8}
            label="Genuine Verified Photographs (Leave empty to display Minimal Architectural Spec Plate)"
          />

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
