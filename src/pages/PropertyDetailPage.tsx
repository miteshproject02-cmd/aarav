import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  Compass,
  ExternalLink,
  Globe,
  Heart,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyMap } from '../components/PropertyMap';
import { PropertyCard } from '../components/PropertyCard';
import { EMICalculator } from '../components/EMICalculator';
import {
  buildGoogleMapsDirectionsUrl,
  buildWhatsAppHref,
  formatINR,
  formatPricePerSqFt,
  formatPropertyPricing,
  formatSqFt,
  getEffectivePrice,
  getStampDutyRateByCity,
} from '../lib/format';

export const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { hash } = useLocation();
  const {
    properties,
    agents,
    siteContent,
    favorites,
    compareList,
    toggleFavorite,
    toggleCompare,
    recordPropertyVisit,
    firebaseUser,
    userProfile,
    submitEnquiry,
    scheduleSiteVisit,
  } = useApp();

  const property = useMemo(() => properties.find((p) => p.id === id), [properties, id]);

  const [activeImage, setActiveImage] = useState(0);
  const [sidebarTab, setSidebarTab] = useState<'enquiry' | 'visit'>(
    hash === '#visit' ? 'visit' : 'enquiry'
  );

  // Enquiry Form
  const [senderName, setSenderName] = useState(userProfile?.name || '');
  const [senderEmail, setSenderEmail] = useState(userProfile?.email || firebaseUser?.email || '');
  const [senderPhone, setSenderPhone] = useState(userProfile?.phone || '');
  const [message, setMessage] = useState('');
  const [submittingEnquiry, setSubmittingEnquiry] = useState(false);
  const [enquiryDone, setEnquiryDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Site Visit Scheduler Form
  const [visitDate, setVisitDate] = useState('');
  const [visitTimeSlot, setVisitTimeSlot] = useState('11:00 AM — 12:00 PM');
  const [visitNotes, setVisitNotes] = useState('');
  const [submittingVisit, setSubmittingVisit] = useState(false);
  const [visitDone, setVisitDone] = useState(false);

  useEffect(() => {
    if (property) {
      void recordPropertyVisit(property.id);
      setActiveImage(0);
      setMessage(
        `I would like verified availability, current pricing, and documentation details for ${property.title} (${property.locality}, ${property.city}).`
      );
    }
  }, [property?.id]);

  useEffect(() => {
    if (userProfile) {
      if (!senderName) setSenderName(userProfile.name);
      if (!senderEmail) setSenderEmail(userProfile.email);
      if (!senderPhone && userProfile.phone) setSenderPhone(userProfile.phone);
    }
  }, [userProfile]);

  if (!property) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-24 text-center">
        <p className="font-serif text-3xl">Property Not Found</p>
        <p className="mt-3 text-sm text-[#5C5C5C]">
          This listing may have been removed or marked expired.
        </p>
        <Link
          to="/properties"
          className="mt-6 inline-block px-6 py-3 bg-[#171717] text-[#F8F6F1] text-sm"
        >
          Browse Marketplace
        </Link>
      </main>
    );
  }

  const advisor =
    agents.find((a) => a.id === property.agentId) ||
    agents.find((a) => a.city.toLowerCase() === property.city.toLowerCase()) ||
    agents[0];

  const isFav = favorites.includes(property.id);
  const isCompared = compareList.includes(property.id);
  const pricing = formatPropertyPricing(property);
  const effectivePrice = getEffectivePrice(property);
  const originalBasePrice = property.originalPriceInr || 0;
  const stampInfo = getStampDutyRateByCity(property.city);
  const stampDutyInr =
    property.listingType === 'buy' && effectivePrice > 0
      ? Math.round((effectivePrice * stampInfo.stampDutyPct) / 100)
      : 0;
  const regFeeInr =
    property.listingType === 'buy' && effectivePrice > 0
      ? Math.round((effectivePrice * stampInfo.regPct) / 100)
      : 0;
  const allInclusiveBuyInr = effectivePrice + stampDutyInr + regFeeInr;
  const moveInRentOutlay =
    property.listingType === 'rent' && effectivePrice > 0
      ? effectivePrice + (property.securityDepositInr || 0)
      : 0;
  const brokerListingCount = advisor
    ? properties.filter((p) => p.agentId === advisor.id && p.verificationStatus !== 'Expired').length
    : 0;
  const safeAdvisorWebsite =
    advisor?.website &&
    (advisor.website.startsWith('https://') || advisor.website.startsWith('http://'))
      ? advisor.website
      : null;

  const directionsUrl = buildGoogleMapsDirectionsUrl(
    property.address,
    property.city,
    property.lat,
    property.lng,
    property.coordinatesVerified
  );
  const whatsappHref = buildWhatsAppHref(
    advisor?.whatsapp || siteContent.whatsappNumber,
    `Hello AURELIA ESTATES, I am enquiring about ${property.title} in ${property.locality}, ${property.city}.`
  );

  const verificationLabel = property.verificationStatus || 'Pending';

  const similarProperties = properties
    .filter(
      (p) =>
        p.id !== property.id &&
        p.verificationStatus !== 'Expired' &&
        (p.city === property.city || p.categoryGroup === property.categoryGroup)
    )
    .slice(0, 3);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittingEnquiry(true);
    try {
      await submitEnquiry({
        type: 'property',
        propertyId: property.id,
        propertyTitle: property.title,
        agentUid: advisor?.uid || property.ownerUid,
        senderName,
        senderEmail,
        senderPhone,
        message,
      });
      setEnquiryDone(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmittingEnquiry(false);
    }
  };

  const handleVisitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!visitDate) {
      setFormError('Please select a preferred visit date.');
      return;
    }
    setSubmittingVisit(true);
    try {
      await scheduleSiteVisit({
        propertyId: property.id,
        propertyTitle: property.title,
        city: property.city,
        agentUid: advisor?.uid || property.ownerUid,
        agentName: advisor?.name || 'AURELIA Advisory Desk',
        visitorName: senderName,
        visitorEmail: senderEmail,
        visitorPhone: senderPhone,
        visitDate,
        visitTimeSlot,
        notes: visitNotes,
      });
      setVisitDone(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to schedule site visit.');
    } finally {
      setSubmittingVisit(false);
    }
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      {/* Breadcrumb & Top Utility */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#E9E7E2]">
        <div className="flex items-center gap-3 text-xs text-[#5C5C5C]">
          <Link to="/properties" className="inline-flex items-center gap-1 hover:text-[#171717]">
            <ArrowLeft className="w-3.5 h-3.5" />
            All Properties
          </Link>
          <span>/</span>
          <Link
            to={`/city/${property.citySlug || property.city.toLowerCase()}`}
            className="hover:text-[#A6864C]"
          >
            {property.city}
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-medium truncate max-w-[220px]">
            {property.buildingName || property.title}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 border border-[#E9E7E2] bg-white text-xs font-medium hover:border-[#171717] inline-flex items-center gap-1.5"
          >
            <Compass className="w-3.5 h-3.5 text-[#A6864C]" />
            Get Directions
          </a>
          <button
            type="button"
            onClick={() => toggleCompare(property.id)}
            className={`px-3.5 py-2 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              isCompared
                ? 'bg-[#C6A66B] text-[#171717] border-[#C6A66B]'
                : 'bg-white border-[#E9E7E2] text-[#171717] hover:border-[#171717]'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            {isCompared ? 'Comparing' : 'Compare'}
          </button>
          <button
            type="button"
            onClick={() => void toggleFavorite(property.id)}
            className={`px-3.5 py-2 border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              isFav
                ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                : 'bg-white border-[#E9E7E2] text-[#171717] hover:border-[#171717]'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current text-[#C6A66B]' : ''}`} />
            {isFav ? 'Saved' : 'Save Property'}
          </button>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Visual / Spec Plate & Full Property Details */}
        <div className="lg:col-span-8 space-y-10">
          {/* Verified Gallery OR Architectural Typographic Specification Plate */}
          {property.images && property.images.length > 0 ? (
            <div className="space-y-3">
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#171717] border border-[#E9E7E2]">
                <img
                  src={property.images[activeImage] || property.images[0]}
                  alt={`${property.title} verified photograph`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              {property.images.length > 1 && (
                <div className="flex gap-2.5 overflow-x-auto pb-1">
                  {property.images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveImage(idx)}
                      className={`w-24 h-16 shrink-0 border overflow-hidden ${
                        activeImage === idx ? 'border-[#C6A66B] ring-1 ring-[#C6A66B]' : 'border-[#E9E7E2] opacity-75'
                      }`}
                    >
                      <img src={img} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="bg-[#171717] text-[#F8F6F1] p-8 sm:p-12 border border-[#C6A66B]/40">
              <div className="border border-[#C6A66B]/45 p-8 sm:p-10">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono uppercase tracking-[0.2em] text-[#C6A66B]">
                  <span>
                    {property.city}
                    {property.pinCode ? ` · PIN ${property.pinCode}` : ''}
                  </span>
                  <span>Architectural Specification Plate</span>
                </div>
                <p className="mt-8 font-serif text-3xl sm:text-5xl font-normal leading-tight">
                  {property.buildingName || property.projectName || property.title}
                </p>
                {property.developerName && (
                  <p className="mt-3 text-sm text-[#F8F6F1]/75">
                    Developer: <span className="text-[#F8F6F1] font-medium">{property.developerName}</span>
                  </p>
                )}
                <p className="mt-4 text-sm text-[#F8F6F1]/70 max-w-2xl leading-relaxed">
                  {property.address}
                </p>
                <div className="mt-8 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-[#F8F6F1]/60">
                  <span>{property.categoryGroup || 'Real Estate'} / {property.category}</span>
                  <span>Owner-verified photography pending upload</span>
                </div>
              </div>
            </div>
          )}

          {/* Title, Address, and Separated Pricing Header */}
          <div className="bg-white border border-[#E9E7E2] p-7 sm:p-8">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C5C5C]">
              <span className="font-semibold text-[#A6864C] uppercase tracking-[0.14em]">
                {property.listingType === 'buy' ? 'For Sale' : 'For Lease / Rent'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{property.categoryGroup || 'Real Estate'}</span>
              <span aria-hidden="true">·</span>
              <span>{property.category}</span>
              <span aria-hidden="true">·</span>
              <span>{property.availability}</span>
            </div>

            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-normal text-[#171717]">
              {property.title}
            </h1>

            <p className="mt-2 text-sm text-[#525252] flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#A6864C] shrink-0 mt-0.5" />
              <span>{property.address}</span>
            </p>

            {/* Strict Separated Price Display */}
            <div className="mt-6 pt-6 border-t border-[#E9E7E2] flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#737373]">
                  {property.listingType === 'rent' ? 'Monthly Rental Rate' : 'Total Property Price'}
                </p>
                <p className="mt-1 font-serif text-3xl sm:text-4xl font-medium tabular-nums text-[#171717]">
                  {pricing.primary}
                </p>
                {pricing.secondary && (
                  <p className="mt-1 font-mono text-xs tabular-nums text-[#5C5C5C]">
                    {pricing.secondary}
                  </p>
                )}
              </div>

              <div className="text-left sm:text-right text-xs font-mono text-[#5C5C5C] space-y-1">
                <p>
                  RERA:{' '}
                  <span className="text-[#171717]">
                    {property.reraNumber || 'Not disclosed'}
                  </span>
                </p>
                <p>
                  Possession:{' '}
                  <span className="text-[#171717]">
                    {property.possessionStatus || 'Not Disclosed'}
                  </span>
                </p>
              </div>
            </div>

            {/* Specifications Grid */}
            <div className="mt-8 pt-6 border-t border-[#E9E7E2] grid grid-cols-2 sm:grid-cols-4 gap-5">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Carpet Area</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {formatSqFt(property.carpetAreaSqFt)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Built-Up Area</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {formatSqFt(property.builtUpAreaSqFt || property.areaSqFt)}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Furnishing</p>
                <p className="mt-1 text-sm font-semibold">
                  {property.furnishing || 'Not Disclosed'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Floor / Config</p>
                <p className="mt-1 text-sm font-semibold">
                  {property.bedrooms > 0
                    ? `${property.bedrooms} BHK · ${property.bathrooms} Bath`
                    : property.floorInfo}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Building / Project</p>
                <p className="mt-1 text-sm font-semibold">
                  {property.buildingName || property.projectName || 'Not disclosed'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Developer</p>
                <p className="mt-1 text-sm font-semibold">
                  {property.developerName || 'Not disclosed'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">PIN Code</p>
                <p className="mt-1 text-sm font-mono tabular-nums font-semibold">
                  {property.pinCode || 'Not disclosed'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Parking</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {property.parkingSpaces > 0 ? `${property.parkingSpaces} Reserved` : 'On request'}
                </p>
              </div>
            </div>
          </div>

          {/* Original Price & All-Inclusive Cost Breakdown */}
          <div className="bg-white border border-[#E9E7E2] p-7 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E9E7E2]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C] inline-flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5" />
                  Transparent Indian Market Valuation
                </p>
                <h2 className="mt-1 font-serif text-2xl">
                  Original Price &amp; All-Inclusive Cost Breakdown
                </h2>
              </div>
              {formatPricePerSqFt(property) && (
                <span className="px-3 py-1 bg-[#F8F6F1] border border-[#E9E7E2] font-mono text-xs font-semibold tabular-nums text-[#171717]">
                  {formatPricePerSqFt(property)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div className="p-4 bg-[#F8F6F1] border border-[#E9E7E2]">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                  Current Listed Price
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#171717]">
                  {pricing.primary}
                </p>
                <p className="mt-0.5 text-[11px] text-[#5C5C5C]">
                  {property.listingType === 'rent' ? 'Monthly base lease' : 'Developer / owner ask'}
                </p>
              </div>

              <div className="p-4 bg-[#F8F6F1] border border-[#E9E7E2]">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                  Original Base / Benchmark Price
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#A6864C]">
                  {originalBasePrice > 0
                    ? formatINR(originalBasePrice, property.listingType)
                    : pricing.primary}
                </p>
                <p className="mt-0.5 text-[11px] text-[#5C5C5C]">
                  {property.priceRangeLabel || 'Verified locality circle/market benchmark'}
                </p>
              </div>

              <div className="p-4 bg-[#F8F6F1] border border-[#E9E7E2]">
                <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                  Monthly CAM / Maintenance
                </p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-[#171717]">
                  {property.maintenanceMonthlyInr && property.maintenanceMonthlyInr > 0
                    ? `₹${Math.round(property.maintenanceMonthlyInr).toLocaleString('en-IN')} / mo`
                    : 'Actuals'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#5C5C5C] truncate">
                  {property.brokerageFeeNote || 'Standard Indian brokerage terms'}
                </p>
              </div>
            </div>

            {property.listingType === 'buy' && effectivePrice > 0 ? (
              <div className="border-t border-[#E9E7E2] pt-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5C5C]">Base Agreement Value</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatINR(effectivePrice)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5C5C]">
                    Est. {stampInfo.state} Stamp Duty ({stampInfo.stampDutyPct}%)
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatINR(stampDutyInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5C5C]">
                    Est. Registration Charges ({stampInfo.regPct}%)
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatINR(regFeeInr)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#E9E7E2] text-base font-semibold text-[#171717]">
                  <span>Estimated All-Inclusive Acquisition Cost</span>
                  <span className="font-mono tabular-nums text-[#A6864C]">
                    {formatINR(allInclusiveBuyInr)}
                  </span>
                </div>
              </div>
            ) : property.listingType === 'rent' && effectivePrice > 0 ? (
              <div className="border-t border-[#E9E7E2] pt-4 space-y-2.5 text-xs sm:text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5C5C]">Monthly Lease Rent</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatINR(effectivePrice, 'rent')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#5C5C5C]">Refundable Security Deposit</span>
                  <span className="font-mono font-medium tabular-nums">
                    {property.securityDepositInr && property.securityDepositInr > 0
                      ? formatINR(property.securityDepositInr)
                      : 'As per lease terms'}
                  </span>
                </div>
                {property.maintenanceMonthlyInr && property.maintenanceMonthlyInr > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#5C5C5C]">Monthly Building CAM / Maintenance</span>
                    <span className="font-mono font-medium tabular-nums">
                      ₹{Math.round(property.maintenanceMonthlyInr).toLocaleString('en-IN')} / month
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-3 border-t border-[#E9E7E2] text-base font-semibold text-[#171717]">
                  <span>Estimated Move-In Cash Outlay (1st Mo + Deposit)</span>
                  <span className="font-mono tabular-nums text-[#A6864C]">
                    {formatINR(moveInRentOutlay)}
                  </span>
                </div>
              </div>
            ) : null}
          </div>

          {/* Overview, Amenities & Nearby Landmarks */}
          <div className="bg-white border border-[#E9E7E2] p-7 sm:p-8 space-y-8">
            <div>
              <h2 className="font-serif text-2xl">Property Overview</h2>
              <p className="mt-3 text-sm sm:text-base text-[#525252] leading-relaxed">
                {property.description}
              </p>
            </div>

            {property.amenities.length > 0 && (
              <div className="pt-6 border-t border-[#E9E7E2]">
                <h3 className="font-serif text-xl">Key Amenities</h3>
                <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#171717]">
                  {property.amenities.map((am) => (
                    <li key={am} className="flex items-center gap-2.5">
                      <Check className="w-4 h-4 text-[#A6864C] shrink-0" />
                      <span>{am}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {property.nearbyLandmarks && property.nearbyLandmarks.length > 0 && (
              <div className="pt-6 border-t border-[#E9E7E2]">
                <h3 className="font-serif text-xl">Nearby Landmarks & Connectivity</h3>
                <div className="mt-4 flex flex-wrap gap-2">
                  {property.nearbyLandmarks.map((lm) => (
                    <span
                      key={lm}
                      className="px-3 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] text-xs text-[#171717]"
                    >
                      {lm}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Verification & Source Provenance Card (§20 Accuracy Compliance) */}
          <div className="bg-[#F8F6F1] border border-[#C6A66B]/45 p-6 sm:p-7">
            <div className="flex items-start gap-3">
              {verificationLabel === 'Verified' ? (
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#A6864C] shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#171717]">
                  Verification Status: {verificationLabel}
                </p>
                <p className="mt-1.5 text-xs text-[#525252] leading-relaxed">
                  {verificationLabel === 'Verified'
                    ? 'Details and live market availability for this property have been audited by AURELIA ESTATES.'
                    : 'This record is sourced from a public real estate directory or developer reference. Live unit availability, exact floor plate, and final price require confirmation through our advisory desk.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[#5C5C5C]">
                  <span>Source: {property.sourceName || 'AURELIA Advisory'}</span>
                  <span>Last Checked: {property.lastCheckedDate || '2026-12-01'}</span>
                  {property.sourceUrl && (
                    <a
                      href={property.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#171717] underline hover:text-[#A6864C]"
                    >
                      Original Reference <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Home Loan EMI & Indian Stamp Duty Estimator (Buy listings) */}
          {property.listingType === 'buy' && (
            <EMICalculator
              propertyPriceInr={getEffectivePrice(property)}
              city={property.city}
            />
          )}

          {/* Interactive Location Map */}
          <div className="bg-white border border-[#E9E7E2] p-7 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="font-serif text-2xl">Location & Directions</h2>
              {formatPricePerSqFt(property) && (
                <span className="font-mono text-xs text-[#5C5C5C]">
                  Indicative Rate: <strong className="text-[#171717]">{formatPricePerSqFt(property)}</strong>
                </span>
              )}
            </div>
            <PropertyMap
              lat={property.lat}
              lng={property.lng}
              title={property.buildingName || property.title}
              address={property.address}
              city={property.city}
              coordinatesVerified={property.coordinatesVerified}
            />
          </div>
        </div>

        {/* Right: Advisory Contact, Enquiry & Site Visit Scheduler */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="sticky top-24 space-y-6">
            {/* Full Broker Overview Card */}
            {advisor && (
              <div className="bg-[#171717] text-[#F8F6F1] p-6 border border-[#C6A66B]/30 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A66B]">
                    {advisor.brokerType || 'RERA Market Advisor'}
                  </p>
                  {typeof advisor.rating === 'number' && advisor.rating > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#F8F6F1]">
                      <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" />
                      {advisor.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <div>
                  <h2 className="font-serif text-2xl leading-snug">
                    {advisor.brokerageFirm || advisor.name}
                  </h2>
                  <p className="text-xs text-[#F8F6F1]/70 mt-1">
                    {advisor.name !== (advisor.brokerageFirm || '')
                      ? `${advisor.name} · ${advisor.title}`
                      : advisor.title}
                  </p>
                </div>

                {advisor.reraNumber && (
                  <p className="text-[11px] font-mono text-emerald-300 bg-white/5 border border-white/10 px-3 py-2 flex items-start gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{advisor.reraNumber}</span>
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 border-y border-white/10 py-3 text-center">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#C6A66B] tabular-nums">
                      {advisor.experienceYears} yrs
                    </p>
                    <p className="text-[10px] text-[#F8F6F1]/60">Experience</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#F8F6F1] tabular-nums">
                      {advisor.dealsClosed
                        ? `${advisor.dealsClosed.toLocaleString('en-IN')}+`
                        : 'Verified'}
                    </p>
                    <p className="text-[10px] text-[#F8F6F1]/60">Deals Closed</p>
                  </div>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#F8F6F1] tabular-nums">
                      {brokerListingCount}
                    </p>
                    <p className="text-[10px] text-[#F8F6F1]/60">Mandates</p>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-[#F8F6F1]/80">
                  {advisor.specialty && (
                    <p className="flex items-start gap-2">
                      <Briefcase className="w-3.5 h-3.5 text-[#C6A66B] shrink-0 mt-0.5" />
                      <span>{advisor.specialty}</span>
                    </p>
                  )}
                  {advisor.officeAddress && (
                    <p className="flex items-start gap-2">
                      <Building2 className="w-3.5 h-3.5 text-[#C6A66B] shrink-0 mt-0.5" />
                      <span>{advisor.officeAddress}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <a
                    href={`tel:${(advisor.publicPhone || siteContent.contactPhone).replace(/\s+/g, '')}`}
                    className="py-2.5 px-3 bg-white/10 hover:bg-white/15 text-xs font-medium text-center inline-flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#C6A66B]" />
                    Call Desk
                  </a>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3 bg-[#C6A66B] text-[#171717] hover:bg-[#d5b77d] text-xs font-semibold text-center inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp
                  </a>
                </div>

                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link
                    to={`/properties?broker=${encodeURIComponent(advisor.id)}`}
                    className="text-[#C6A66B] hover:underline font-medium inline-flex items-center gap-1"
                  >
                    Broker&apos;s Listings ({brokerListingCount})
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                  <div className="flex items-center gap-3">
                    {safeAdvisorWebsite && (
                      <a
                        href={safeAdvisorWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#F8F6F1]/80 hover:text-[#C6A66B] inline-flex items-center gap-1"
                      >
                        <Globe className="w-3 h-3" />
                        Site
                      </a>
                    )}
                    <Link
                      to="/brokers"
                      className="text-[#F8F6F1] hover:text-[#C6A66B] underline"
                    >
                      All Brokers
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {/* Enquiry & Site Visit Tabs */}
            <div className="bg-white border border-[#E9E7E2]">
              <div className="grid grid-cols-2 border-b border-[#E9E7E2]">
                <button
                  type="button"
                  onClick={() => {
                    setSidebarTab('enquiry');
                    setFormError(null);
                  }}
                  className={`py-3.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors ${
                    sidebarTab === 'enquiry'
                      ? 'bg-[#171717] text-[#F8F6F1]'
                      : 'bg-[#F8F6F1] text-[#525252] hover:text-[#171717]'
                  }`}
                >
                  Send Enquiry
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSidebarTab('visit');
                    setFormError(null);
                  }}
                  className={`py-3.5 text-xs font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center justify-center gap-1.5 ${
                    sidebarTab === 'visit'
                      ? 'bg-[#171717] text-[#F8F6F1]'
                      : 'bg-[#F8F6F1] text-[#525252] hover:text-[#171717]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5 text-[#C6A66B]" />
                  Site Visit
                </button>
              </div>

              <div className="p-6">
                {!firebaseUser && (
                  <div className="mb-4 p-3.5 bg-[#F8F6F1] border border-[#C6A66B]/40 text-xs text-[#525252]">
                    Please{' '}
                    <Link to="/login" className="font-semibold text-[#171717] underline">
                      sign in with Google or email
                    </Link>{' '}
                    to submit enquiries or book confirmed site visits.
                  </div>
                )}

                {formError && (
                  <p className="mb-4 text-xs text-red-700 bg-red-50 border border-red-200 p-3">
                    {formError}
                  </p>
                )}

                {sidebarTab === 'enquiry' ? (
                  enquiryDone ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="font-serif text-2xl text-[#171717]">Enquiry Submitted</p>
                      <p className="text-xs text-[#5C5C5C]">
                        Track your enquiry status anytime inside your Client Account.
                      </p>
                      <Link
                        to="/account"
                        className="mt-3 inline-block text-xs font-semibold text-[#A6864C] underline"
                      >
                        View in Account
                      </Link>
                    </div>
                  ) : (
                    <form onSubmit={handleEnquirySubmit} className="space-y-3.5">
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                          Full Name
                        </label>
                        <input
                          required
                          type="text"
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                          Email
                        </label>
                        <input
                          required
                          type="email"
                          value={senderEmail}
                          onChange={(e) => setSenderEmail(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                          Phone / WhatsApp
                        </label>
                        <input
                          required
                          type="tel"
                          value={senderPhone}
                          onChange={(e) => setSenderPhone(e.target.value)}
                          placeholder="+91 98..."
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                          Message
                        </label>
                        <textarea
                          required
                          rows={4}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submittingEnquiry}
                        className="w-full py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#2a2a2a] disabled:opacity-50"
                      >
                        {submittingEnquiry ? 'Submitting...' : 'Request Verified Dossier'}
                      </button>
                    </form>
                  )
                ) : visitDone ? (
                  <div className="py-6 text-center space-y-2">
                    <p className="font-serif text-2xl text-[#171717]">Site Visit Requested</p>
                    <p className="text-xs text-[#5C5C5C]">
                      Our {property.city} advisor will confirm your appointment for {visitDate} ({visitTimeSlot}).
                    </p>
                    <Link
                      to="/account"
                      className="mt-3 inline-block text-xs font-semibold text-[#A6864C] underline"
                    >
                      Manage Visits in Account
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={handleVisitSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                        Visitor Name
                      </label>
                      <input
                        required
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                          Email
                        </label>
                        <input
                          required
                          type="email"
                          value={senderEmail}
                          onChange={(e) => setSenderEmail(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                          Phone
                        </label>
                        <input
                          required
                          type="tel"
                          value={senderPhone}
                          onChange={(e) => setSenderPhone(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                        Preferred Date
                      </label>
                      <input
                        required
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                        Time Slot
                      </label>
                      <select
                        value={visitTimeSlot}
                        onChange={(e) => setVisitTimeSlot(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      >
                        <option value="10:00 AM — 11:00 AM">10:00 AM — 11:00 AM</option>
                        <option value="11:00 AM — 12:00 PM">11:00 AM — 12:00 PM</option>
                        <option value="02:30 PM — 03:30 PM">02:30 PM — 03:30 PM</option>
                        <option value="04:30 PM — 05:30 PM">04:30 PM — 05:30 PM</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                        Notes (Optional)
                      </label>
                      <textarea
                        rows={2}
                        value={visitNotes}
                        onChange={(e) => setVisitNotes(e.target.value)}
                        placeholder="Corporate team visit, floor plan review..."
                        className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submittingVisit}
                      className="w-full py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#2a2a2a] disabled:opacity-50"
                    >
                      {submittingVisit ? 'Scheduling...' : 'Schedule Site Visit'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Similar Properties */}
      {similarProperties.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#E9E7E2]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
            Related Portfolio
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal mb-8">
            Comparable Opportunities
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {similarProperties.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
};
