import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  FileText,
  Globe,
  Heart,
  IndianRupee,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyMap } from '../components/PropertyMap';
import { PropertyCard } from '../components/PropertyCard';
import { EMICalculator } from '../components/EMICalculator';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { getPropertyDisplayMedia } from '../lib/propertyImages';
import {
  buildGoogleMapsDirectionsUrl,
  buildPropertyWhatsAppHref,
  formatINR,
  formatPricePerSqFt,
  formatPropertyPricing,
  formatSqFt,
  getDisplayPropertyId,
  getEffectivePrice,
  getStampDutyRateByCity,
  isClosedOrUnavailableStatus,
  isPubliclyHiddenStatus,
  isVerifiedBadgeEligible,
  normalizeVerificationStatus,
  sanitizeUrl,
} from '../lib/format';

export const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { hash } = useLocation();
  const {
    properties,
    publicProperties,
    isAdmin,
    agents,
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

  const property = useMemo(() => {
    const found = properties.find((p) => p.id === id);
    if (!found) return undefined;
    if (!isAdmin && isPubliclyHiddenStatus(found)) return undefined;
    return found;
  }, [properties, isAdmin, id]);

  const [activeImage, setActiveImage] = useState(0);
  const [sidebarTab, setSidebarTab] = useState<'enquiry' | 'visit'>(
    hash === '#visit' ? 'visit' : 'enquiry'
  );
  const [enquiryActionIntent, setEnquiryActionIntent] = useState<
    'details' | 'price' | 'callback' | 'brochure'
  >('details');
  const consultantCardRef = useRef<HTMLDivElement>(null);
  const enquiryFormRef = useRef<HTMLDivElement>(null);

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
      setEnquiryDone(false);
      setVisitDone(false);
      setEnquiryActionIntent('details');
      setMessage(
        `Hello Mr. ${OFFICIAL_DIRECTOR.name}, please share complete details, current pricing, floor plan, documentation, and availability for ${property.title} (${property.locality}, ${property.city}).`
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
    ? properties.filter(
        (p) => p.agentId === advisor.id && !isClosedOrUnavailableStatus(p.verificationStatus)
      ).length
    : 0;
  const safeAdvisorWebsite =
    advisor?.website &&
    (advisor.website.startsWith('https://') || advisor.website.startsWith('http://'))
      ? advisor.website
      : null;

  const safeMapsUrl = sanitizeUrl(property.googleMapsUrl);
  const safeBrochureUrl = sanitizeUrl(property.brochureUrl);
  const safeVideoUrls = (property.videoUrls || [])
    .map((u) => sanitizeUrl(u))
    .filter((u): u is string => Boolean(u));
  const directionsUrl =
    safeMapsUrl ||
    buildGoogleMapsDirectionsUrl(
      property.address,
      property.city,
      property.lat,
      property.lng,
      property.coordinatesVerified
    );
  const whatsappHref = buildPropertyWhatsAppHref(property);
  const propertyId = getDisplayPropertyId(property);

  const openDirectorAction = (
    target: 'consultant' | 'details' | 'price' | 'visit' | 'callback' | 'brochure'
  ) => {
    setFormError(null);
    if (target === 'consultant') {
      consultantCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (target === 'visit') {
      setVisitDone(false);
      setSidebarTab('visit');
      enquiryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    setEnquiryDone(false);
    setSidebarTab('enquiry');
    setEnquiryActionIntent(target);
    if (target === 'price') {
      setMessage(
        `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I would like the exact pricing sheet, payment schedule, negotiation scope, and all-inclusive charges for ${property.title} (ID: ${propertyId}, ${property.locality}, ${property.city}).`
      );
    } else if (target === 'callback') {
      setMessage(
        `Hello Mr. ${OFFICIAL_DIRECTOR.name}, please arrange a callback regarding ${property.title} (ID: ${propertyId}, ${property.locality}, ${property.city}, listed at ${pricing.primary}).`
      );
    } else if (target === 'brochure') {
      setMessage(
        `Hello Mr. ${OFFICIAL_DIRECTOR.name}, please share the official Property Brochure, floor plans, RERA documentation, and site layout for ${property.title} (ID: ${propertyId}, ${property.locality}, ${property.city}).`
      );
    } else {
      setMessage(
        `Hello Mr. ${OFFICIAL_DIRECTOR.name}, please share complete details, current pricing, floor plan, documentation, and availability for ${property.title} (ID: ${propertyId}, ${property.locality}, ${property.city}).`
      );
    }
    enquiryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const verificationLabel = normalizeVerificationStatus(property.verificationStatus);
  const isVerifiedListing = isVerifiedBadgeEligible(verificationLabel);

  const similarProperties = publicProperties
    .filter(
      (p) =>
        p.id !== property.id &&
        !isClosedOrUnavailableStatus(p.verificationStatus) &&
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
          {/* Verified Real Building Photo + Spec-Tailored AI Interior Concept Gallery */}
          {(() => {
            const media = getPropertyDisplayMedia(property);
            const activeSlide = media.slides[activeImage] || media.slides[0];
            const activeIsReal =
              activeSlide?.kind === 'real-owner' || activeSlide?.kind === 'real-wikimedia';
            return (
              <div className="space-y-3">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#171717] border border-[#E9E7E2]">
                  <img
                    src={activeSlide.src}
                    alt={`${property.title} — ${activeSlide.label}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute bottom-3.5 left-4 max-w-[90%] truncate px-3 py-1 text-[11px] font-mono uppercase tracking-[0.12em] ${
                      activeIsReal
                        ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-400/35'
                        : 'bg-[#171717]/85 text-[#C6A66B]'
                    }`}
                  >
                    {activeSlide.label}
                  </span>
                </div>
                {media.slides.length > 1 && (
                  <div className="flex gap-2.5 overflow-x-auto pb-1">
                    {media.slides.map((slide, idx) => {
                      const slideIsReal =
                        slide.kind === 'real-owner' || slide.kind === 'real-wikimedia';
                      return (
                        <button
                          key={`${slide.src}-${idx}`}
                          type="button"
                          onClick={() => setActiveImage(idx)}
                          className={`relative w-28 h-[4.5rem] shrink-0 border overflow-hidden ${
                            activeImage === idx
                              ? 'border-[#C6A66B] ring-1 ring-[#C6A66B]'
                              : 'border-[#E9E7E2] opacity-80 hover:opacity-100'
                          }`}
                        >
                          <img
                            src={slide.src}
                            alt={slide.label}
                            className="w-full h-full object-cover"
                          />
                          <span
                            className={`absolute bottom-0 inset-x-0 text-[9px] font-mono uppercase tracking-[0.06em] px-1 py-0.5 truncate text-center ${
                              slideIsReal
                                ? 'bg-emerald-950/90 text-emerald-200'
                                : 'bg-[#171717]/85 text-[#C6A66B]'
                            }`}
                          >
                            {slideIsReal ? 'Real Photo' : 'AI Interior'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#737373]">
                  <p>
                    {media.hasVerifiedRealExterior
                      ? `${media.realPhotoSourceNote} Additional slides show AI interior concepts tailored to workspace/flat specifications.`
                      : `Slides show AI interior concepts tailored to this listing's size, seating, pantry or storage specifications. Contact ${OFFICIAL_DIRECTOR.name} (${OFFICIAL_DIRECTOR.phoneDisplay}) for site-verified building photos.`}
                  </p>
                  {!media.hasVerifiedRealExterior && (
                    <a
                      href={media.realPhotoLookupUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#A6864C] hover:underline shrink-0"
                    >
                      Look Up Real Building Photos
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Title, Address, and Separated Pricing Header */}
          <div className="bg-white border border-[#E9E7E2] p-7 sm:p-8">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5C5C5C]">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em] px-2 py-0.5 bg-[#F8F6F1] border border-[#E9E7E2] text-[#171717]">
                ID: {propertyId}
              </span>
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
              <span>
                {property.address}
                {property.state ? `, ${property.state}` : ''}
              </span>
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

            {/* Direct Action Triggers (opens / scrolls to Official Director Contact Card & Form) */}
            <div className="mt-6 pt-5 border-t border-[#E9E7E2] flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => openDirectorAction('consultant')}
                className="px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#2a2a2a] transition-colors inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#C6A66B]" />
                Contact Owner
              </button>
              <button
                type="button"
                onClick={() => openDirectorAction('details')}
                className="px-4 py-2.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#d5b77d] transition-colors inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                Enquire Now
              </button>
              <button
                type="button"
                onClick={() => openDirectorAction('price')}
                className="px-4 py-2.5 border border-[#171717] bg-white text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#F8F6F1] transition-colors inline-flex items-center gap-1.5"
              >
                <IndianRupee className="w-3.5 h-3.5 text-[#A6864C]" />
                Request Price
              </button>
              <button
                type="button"
                onClick={() => openDirectorAction('visit')}
                className="px-4 py-2.5 border border-[#C6A66B] bg-[#F8F6F1] text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#C6A66B]/20 transition-colors inline-flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-[#A6864C]" />
                Schedule a Visit
              </button>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 border border-[#E9E7E2] bg-white text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] hover:border-[#171717] transition-colors inline-flex items-center gap-1.5 ml-auto"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#A6864C]" />
                WhatsApp Director
              </a>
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
                  {property.buildingName || property.projectName || 'Contact AURELIA ESTATES for complete details'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Developer</p>
                <p className="mt-1 text-sm font-semibold">
                  {property.developerName || 'Contact AURELIA ESTATES for complete details'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Ownership Type</p>
                <p className="mt-1 text-sm font-semibold">
                  {property.ownershipType || 'Freehold / Leasehold (Verify on Request)'}
                </p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373]">Parking &amp; Timeline</p>
                <p className="mt-1 text-sm font-semibold tabular-nums">
                  {property.parkingSpaces > 0 ? `${property.parkingSpaces} Reserved` : 'On request'}
                  {property.possessionDate ? ` · ${property.possessionDate}` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Category-Specific Technical Specifications (Villa / Office / Warehouse / Apartment) */}
          {(property.villaSpecs || property.officeSpecs || property.warehouseSpecs || property.apartmentSpecs) && (
            <div className="bg-white border border-[#E9E7E2] p-7 sm:p-8 space-y-5">
              <div className="pb-4 border-b border-[#E9E7E2]">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                  Technical Asset Dossier
                </p>
                <h2 className="mt-1 font-serif text-2xl">
                  {property.category} Specifications
                </h2>
              </div>

              {property.warehouseSpecs && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  {property.warehouseSpecs.totalWarehouseAreaSqFt && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Total Warehouse Area</p>
                      <p className="mt-1 font-semibold tabular-nums">{formatSqFt(property.warehouseSpecs.totalWarehouseAreaSqFt)}</p>
                    </div>
                  )}
                  {property.warehouseSpecs.availableStorageAreaSqFt && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Available Storage Area</p>
                      <p className="mt-1 font-semibold tabular-nums">{formatSqFt(property.warehouseSpecs.availableStorageAreaSqFt)}</p>
                    </div>
                  )}
                  {property.warehouseSpecs.clearCeilingHeightFt && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Clear Ceiling Height</p>
                      <p className="mt-1 font-semibold tabular-nums">{property.warehouseSpecs.clearCeilingHeightFt} ft</p>
                    </div>
                  )}
                  {property.warehouseSpecs.loadingDocks !== undefined && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Loading Docks</p>
                      <p className="mt-1 font-semibold tabular-nums">{property.warehouseSpecs.loadingDocks} Bays</p>
                    </div>
                  )}
                  {property.warehouseSpecs.truckAccessibility && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Truck Accessibility</p>
                      <p className="mt-1 font-semibold">{property.warehouseSpecs.truckAccessibility}</p>
                    </div>
                  )}
                  {property.warehouseSpecs.floorLoadCapacity && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Floor Load Capacity</p>
                      <p className="mt-1 font-semibold">{property.warehouseSpecs.floorLoadCapacity}</p>
                    </div>
                  )}
                  {property.warehouseSpecs.industrialElectricity && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Industrial Electricity</p>
                      <p className="mt-1 font-semibold">{property.warehouseSpecs.industrialElectricity}</p>
                    </div>
                  )}
                  {property.warehouseSpecs.fireSafety && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Fire Safety</p>
                      <p className="mt-1 font-semibold">{property.warehouseSpecs.fireSafety}</p>
                    </div>
                  )}
                  {property.warehouseSpecs.highwayConnectivity && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Highway Connectivity</p>
                      <p className="mt-1 font-semibold">{property.warehouseSpecs.highwayConnectivity}</p>
                    </div>
                  )}
                  {property.warehouseSpecs.permittedUse && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Permitted Use</p>
                      <p className="mt-1 font-semibold">{property.warehouseSpecs.permittedUse}</p>
                    </div>
                  )}
                </div>
              )}

              {property.officeSpecs && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  {property.officeSpecs.floorNumber && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Floor Number</p>
                      <p className="mt-1 font-semibold">{property.officeSpecs.floorNumber}</p>
                    </div>
                  )}
                  {property.officeSpecs.workstations !== undefined && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Workstations</p>
                      <p className="mt-1 font-semibold tabular-nums">{property.officeSpecs.workstations} Seats</p>
                    </div>
                  )}
                  {property.officeSpecs.directorCabins !== undefined && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Director Cabins</p>
                      <p className="mt-1 font-semibold tabular-nums">{property.officeSpecs.directorCabins}</p>
                    </div>
                  )}
                  {property.officeSpecs.conferenceRooms !== undefined && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Conference Rooms</p>
                      <p className="mt-1 font-semibold tabular-nums">{property.officeSpecs.conferenceRooms}</p>
                    </div>
                  )}
                  {property.officeSpecs.powerBackup && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Power Backup</p>
                      <p className="mt-1 font-semibold">{property.officeSpecs.powerBackup}</p>
                    </div>
                  )}
                  {property.officeSpecs.liftAndParking && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Lifts &amp; Parking</p>
                      <p className="mt-1 font-semibold">{property.officeSpecs.liftAndParking}</p>
                    </div>
                  )}
                </div>
              )}

              {property.villaSpecs && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  {property.villaSpecs.plotSizeSqFt && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Plot Area</p>
                      <p className="mt-1 font-semibold tabular-nums">{formatSqFt(property.villaSpecs.plotSizeSqFt)}</p>
                    </div>
                  )}
                  {property.villaSpecs.totalFloors && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Floors</p>
                      <p className="mt-1 font-semibold">{property.villaSpecs.totalFloors} Levels</p>
                    </div>
                  )}
                  {property.villaSpecs.privateParking && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Private Parking</p>
                      <p className="mt-1 font-semibold">{property.villaSpecs.privateParking}</p>
                    </div>
                  )}
                  {property.villaSpecs.securityFacilities && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Security &amp; Gating</p>
                      <p className="mt-1 font-semibold">{property.villaSpecs.securityFacilities}</p>
                    </div>
                  )}
                </div>
              )}

              {property.apartmentSpecs && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                  {property.apartmentSpecs.bhkConfig && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">BHK Configuration</p>
                      <p className="mt-1 font-semibold">{property.apartmentSpecs.bhkConfig}</p>
                    </div>
                  )}
                  {property.apartmentSpecs.floorNumber && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Unit Floor</p>
                      <p className="mt-1 font-semibold">{property.apartmentSpecs.floorNumber}</p>
                    </div>
                  )}
                  {property.apartmentSpecs.balconies !== undefined && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Balconies</p>
                      <p className="mt-1 font-semibold tabular-nums">{property.apartmentSpecs.balconies}</p>
                    </div>
                  )}
                  {property.apartmentSpecs.societyMaintenanceNote && (
                    <div className="p-3.5 bg-[#F8F6F1] border border-[#E9E7E2]">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">Society Maintenance</p>
                      <p className="mt-1 font-semibold">{property.apartmentSpecs.societyMaintenanceNote}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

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

          {/* Dedicated Floor Plan, Brochure, Videos & Documentation Section */}
          <div className="bg-white border border-[#E9E7E2] p-7 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                  Architectural Layout &amp; Documentation
                </p>
                <h2 className="mt-1 font-serif text-2xl">Floor Plan, Brochure &amp; Media</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {safeBrochureUrl && (
                  <a
                    href={safeBrochureUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#C6A66B]" />
                    Open Official Brochure
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => openDirectorAction('brochure')}
                  className="px-4 py-2 border border-[#171717] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#171717] hover:text-[#F8F6F1] transition-colors"
                >
                  Request Brochure &amp; Floor Plan
                </button>
              </div>
            </div>
            {property.floorPlanUrl ? (
              <div className="border border-[#E9E7E2] bg-[#F8F6F1] p-4">
                <img
                  src={property.floorPlanUrl}
                  alt={`${property.title} verified floor plan`}
                  referrerPolicy="no-referrer"
                  className="w-full max-h-[420px] object-contain mx-auto"
                />
              </div>
            ) : (
              <p className="text-xs sm:text-sm text-[#5C5C5C]">
                Verified CAD / developer floor plan sheet available upon request — contact AURELIA ESTATES for complete unit dimensions and layout.
              </p>
            )}
            {(safeVideoUrls.length > 0 || (property.ownershipDocuments || []).length > 0) && (
              <div className="pt-4 border-t border-[#E9E7E2] grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {safeVideoUrls.length > 0 && (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373] mb-2">
                      Property Walkthrough Videos
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {safeVideoUrls.map((vUrl, idx) => (
                        <a
                          key={vUrl}
                          href={vUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 bg-[#F8F6F1] border border-[#E9E7E2] hover:border-[#171717] inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3 text-[#A6864C]" />
                          Video {idx + 1}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
                {(property.ownershipDocuments || []).length > 0 && (
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#737373] mb-2">
                      Ownership &amp; Compliance Records On File
                    </p>
                    <ul className="space-y-1 text-[#525252]">
                      {(property.ownershipDocuments || []).map((docName) => (
                        <li key={docName} className="inline-flex items-center gap-1.5 mr-3">
                          <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>{docName}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Verification & Source Provenance Card (§20 Accuracy Compliance) */}
          <div className="bg-[#F8F6F1] border border-[#C6A66B]/45 p-6 sm:p-7">
            <div className="flex items-start gap-3">
              {isVerifiedListing ? (
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              ) : (
                <ShieldAlert className="w-5 h-5 text-[#A6864C] shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#171717]">
                  Verification Status: {verificationLabel}
                </p>
                <p className="mt-1.5 text-xs text-[#525252] leading-relaxed">
                  {isVerifiedListing
                    ? 'Details and live market availability for this property have been audited by AURELIA ESTATES.'
                    : verificationLabel === 'Project Information Only'
                      ? 'Listed as an official project research record. Live unit availability, exact floor plate, pricing, and marketing authorisation require confirmation prior to transaction.'
                      : 'This record is sourced from a verified directory or advisory intake. Live unit availability, exact floor plate, and final transaction pricing are confirmed through our advisory desk.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[#5C5C5C]">
                  <span>ID: {propertyId}</span>
                  <span>Source: {property.sourceName || 'AURELIA Advisory'}</span>
                  <span>Last Checked: {property.lastCheckedDate || '2026-12-17'}</span>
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

        {/* Right: Official Director Consultant Card, Brokerage Overview, Enquiry & Site Visit Scheduler */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="sticky top-24 space-y-6">
            {/* Official Real Estate Consultant Card — Arun Khandelwal */}
            <div
              id="consultant-card"
              ref={consultantCardRef}
              className="bg-[#171717] text-[#F8F6F1] p-6 sm:p-7 border border-[#C6A66B]/50 shadow-xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A66B] font-medium">
                    {OFFICIAL_DIRECTOR.consultantHeading}
                  </p>
                  <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-normal text-[#F8F6F1] leading-tight">
                    {OFFICIAL_DIRECTOR.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#F8F6F1]/80">
                    {OFFICIAL_DIRECTOR.role}
                  </p>
                </div>
                <span className="w-11 h-11 shrink-0 border border-[#C6A66B]/60 bg-[#1F1F1F] text-[#C6A66B] font-serif text-sm flex items-center justify-center">
                  AK
                </span>
              </div>

              <div className="bg-white/5 border border-white/10 px-4 py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#C6A66B]">
                    Official Contact
                  </p>
                  <a
                    href={OFFICIAL_DIRECTOR.phoneTel}
                    className="mt-0.5 inline-block font-mono text-base font-semibold text-[#F8F6F1] tabular-nums hover:text-[#C6A66B]"
                  >
                    {OFFICIAL_DIRECTOR.phoneDisplay}
                  </a>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#F8F6F1]/60">
                  {property.city} &amp; Pan-India
                </span>
              </div>

              <p className="text-xs text-[#F8F6F1]/80 leading-relaxed">
                {OFFICIAL_DIRECTOR.consultantNote}
              </p>

              {/* 7 Functional Official Director Actions */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={OFFICIAL_DIRECTOR.phoneTel}
                    className="py-2.5 px-3 bg-[#F8F6F1] text-[#171717] hover:bg-white text-xs font-semibold uppercase tracking-[0.1em] text-center inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#A6864C]" />
                    Call Director
                  </a>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3 bg-[#C6A66B] text-[#171717] hover:bg-[#d5b77d] text-xs font-semibold uppercase tracking-[0.1em] text-center inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp Director
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => openDirectorAction('details')}
                  className="w-full py-2.5 px-3 border border-white/25 bg-white/5 hover:border-[#C6A66B] hover:text-[#C6A66B] text-xs font-medium text-[#F8F6F1] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-[#C6A66B]" />
                  Get Full Property Details
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openDirectorAction('price')}
                    className="py-2.5 px-2.5 border border-white/20 hover:border-[#C6A66B] text-[11px] font-medium text-[#F8F6F1] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <IndianRupee className="w-3.5 h-3.5 text-[#C6A66B]" />
                    Request Exact Price
                  </button>
                  <button
                    type="button"
                    onClick={() => openDirectorAction('visit')}
                    className="py-2.5 px-2.5 border border-white/20 hover:border-[#C6A66B] text-[11px] font-medium text-[#F8F6F1] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#C6A66B]" />
                    Schedule Site Visit
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openDirectorAction('callback')}
                    className="py-2.5 px-2.5 border border-white/20 hover:border-[#C6A66B] text-[11px] font-medium text-[#F8F6F1] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-[#C6A66B]" />
                    Request Callback
                  </button>
                  <button
                    type="button"
                    onClick={() => openDirectorAction('brochure')}
                    className="py-2.5 px-2.5 border border-white/20 hover:border-[#C6A66B] text-[11px] font-medium text-[#F8F6F1] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#C6A66B]" />
                    Request Property Brochure
                  </button>
                </div>
              </div>

              <p className="pt-3 border-t border-white/10 text-[10px] text-[#F8F6F1]/60 leading-relaxed">
                {OFFICIAL_DIRECTOR.advisoryDisclosure}
              </p>
            </div>

            {/* Enquiry & Site Visit Tabs */}
            <div id="visit" ref={enquiryFormRef} className="bg-white border border-[#E9E7E2]">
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
                  {enquiryActionIntent === 'callback'
                    ? 'Request Callback'
                    : enquiryActionIntent === 'price'
                      ? 'Request Exact Price'
                      : enquiryActionIntent === 'brochure'
                        ? 'Request Brochure'
                        : 'Get Full Details'}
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
                        {submittingEnquiry
                          ? 'Submitting...'
                          : enquiryActionIntent === 'callback'
                            ? 'Request Callback from Arun Khandelwal'
                            : enquiryActionIntent === 'price'
                              ? 'Request Exact Official Pricing'
                              : enquiryActionIntent === 'brochure'
                                ? 'Request Official Property Brochure'
                                : 'Get Full Property Details'}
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

            {/* Listing Brokerage Partner Overview (uses Official Contact Desk) */}
            {advisor && (
              <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                    {advisor.brokerType || 'RERA Market Partner'}
                  </p>
                  {typeof advisor.rating === 'number' && advisor.rating > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#171717]">
                      <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" />
                      {advisor.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-serif text-xl leading-snug text-[#171717]">
                    {advisor.brokerageFirm || advisor.name}
                  </h3>
                  <p className="text-xs text-[#5C5C5C] mt-0.5">
                    {advisor.name !== (advisor.brokerageFirm || '')
                      ? `${advisor.name} · ${advisor.title}`
                      : advisor.title}
                  </p>
                </div>

                {advisor.reraNumber && (
                  <p className="text-[11px] font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-start gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{advisor.reraNumber}</span>
                  </p>
                )}

                <div className="space-y-1.5 text-xs text-[#525252]">
                  {advisor.specialty && (
                    <p className="flex items-start gap-2">
                      <Briefcase className="w-3.5 h-3.5 text-[#A6864C] shrink-0 mt-0.5" />
                      <span>{advisor.specialty}</span>
                    </p>
                  )}
                  {advisor.officeAddress && (
                    <p className="flex items-start gap-2">
                      <Building2 className="w-3.5 h-3.5 text-[#A6864C] shrink-0 mt-0.5" />
                      <span>{advisor.officeAddress}</span>
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#E9E7E2] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link
                    to={`/properties?broker=${encodeURIComponent(advisor.id)}`}
                    className="text-[#A6864C] hover:underline font-medium inline-flex items-center gap-1"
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
                        className="text-[#5C5C5C] hover:text-[#A6864C] inline-flex items-center gap-1"
                      >
                        <Globe className="w-3 h-3" />
                        Site
                      </a>
                    )}
                    <Link
                      to="/brokers"
                      className="text-[#171717] hover:text-[#A6864C] underline"
                    >
                      All Brokers
                    </Link>
                  </div>
                </div>
              </div>
            )}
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
