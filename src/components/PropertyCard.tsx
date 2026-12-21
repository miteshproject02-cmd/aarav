import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Briefcase,
  Calendar,
  Compass,
  Heart,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { Property } from '../types';
import {
  buildGoogleMapsDirectionsUrl,
  buildPropertyWhatsAppHref,
  formatINR,
  formatPricePerSqFt,
  formatPropertyPricing,
  formatSqFt,
  getDisplayPropertyId,
  isVerifiedBadgeEligible,
  normalizeVerificationStatus,
} from '../lib/format';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { useApp } from '../context/AppContext';
import { AI_LABEL, getPropertyDisplayMedia } from '../lib/propertyImages';

interface PropertyCardProps {
  property: Property;
  tone?: 'light' | 'dark';
  layout?: 'grid' | 'list';
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  tone = 'light',
  layout = 'grid',
}) => {
  const { favorites, toggleFavorite, compareList, toggleCompare, agents } = useApp();
  const [imgError, setImgError] = useState(false);
  const [showPhone, setShowPhone] = useState(false);

  const isFav = favorites.includes(property.id);
  const isCompared = compareList.includes(property.id);
  const media = getPropertyDisplayMedia(property);
  const coverImage = media.images[0];
  const pricing = formatPropertyPricing(property);
  const pricePerSqFt = formatPricePerSqFt(property);

  const advisor =
    agents.find((a) => a.id === property.agentId) ||
    agents.find((a) => a.city.toLowerCase() === property.city.toLowerCase()) ||
    agents[0];
  const contactPhone = OFFICIAL_DIRECTOR.phoneDisplay;
  const whatsappHref = buildPropertyWhatsAppHref(property);

  const directionsUrl = buildGoogleMapsDirectionsUrl(
    property.address,
    property.city,
    property.lat,
    property.lng,
    property.coordinatesVerified
  );

  const cardBg =
    tone === 'dark'
      ? 'bg-[#1F1F1F] border-white/10 text-[#F8F6F1]'
      : 'bg-white border-[#E9E7E2] text-[#171717]';

  const mutedText = tone === 'dark' ? 'text-[#F8F6F1]/65' : 'text-[#5C5C5C]';
  const dividerColor = tone === 'dark' ? 'border-white/10' : 'border-[#E9E7E2]';

  const verificationLabel = normalizeVerificationStatus(
    property.verificationStatus || (property.isSample ? 'Verification Pending' : 'Verified Listing')
  );
  const showVerifiedShield = isVerifiedBadgeEligible(verificationLabel);
  const verificationTone = showVerifiedShield
    ? 'text-emerald-700'
    : verificationLabel === 'Sold' ||
        verificationLabel === 'Rented' ||
        verificationLabel === 'Currently Unavailable'
      ? 'text-red-700'
      : 'text-[#A6864C]';
  const propertyId = getDisplayPropertyId(property);
  const coverSlide = media.slides[0];
  const coverIsReal = coverSlide?.kind === 'real-owner' || coverSlide?.kind === 'real-wikimedia';
  const coverImageLabel = coverIsReal
    ? coverSlide.label
    : coverSlide?.label || AI_LABEL;

  const isHorizontal = layout === 'list';

  return (
    <article
      className={`group flex ${
        isHorizontal ? 'flex-col md:flex-row' : 'flex-col'
      } border ${cardBg} transition-transform duration-200 hover:-translate-y-0.5`}
    >
      {/* Media Slot — Verified Photography OR Minimal Architectural Typographic Plate */}
      <div
        className={`relative overflow-hidden bg-[#171717] shrink-0 ${
          isHorizontal ? 'w-full md:w-[320px] lg:w-[360px] aspect-[4/3] md:aspect-auto' : 'aspect-[4/3] w-full'
        }`}
      >
        <Link to={`/property/${property.id}`} className="block w-full h-full">
          {coverImage && !imgError ? (
            <img
              src={coverImage}
              alt={`${property.title} in ${property.locality}, ${property.city}`}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div
              className={`w-full h-full p-5 sm:p-6 flex flex-col justify-between transition-colors ${
                tone === 'dark'
                  ? 'bg-[#141414] text-[#F8F6F1]'
                  : 'bg-[#F8F6F1] text-[#171717] group-hover:bg-[#F3EFE6]'
              }`}
            >
              <div className="border border-[#C6A66B]/45 h-full p-4 sm:p-5 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-2 pr-14">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#A6864C]">
                    {property.city}
                    {property.pinCode ? ` · ${property.pinCode}` : ''}
                  </span>
                </div>

                <div className="my-auto py-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#737373]">
                    {property.categoryGroup || 'Real Estate'} / {property.category}
                  </p>
                  <p className="mt-2 font-serif text-xl sm:text-2xl leading-[1.15] font-medium line-clamp-2">
                    {property.buildingName || property.projectName || property.title}
                  </p>
                  {property.developerName && (
                    <p className="mt-1.5 text-xs text-[#5C5C5C]">
                      By {property.developerName}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#C6A66B]/30 flex items-center justify-between gap-2 text-[10px] font-mono text-[#737373]">
                  <span className="truncate">{property.locality}</span>
                  <span className="shrink-0 uppercase tracking-[0.12em]">
                    Verified photos pending
                  </span>
                </div>
              </div>
            </div>
          )}
        </Link>

        {/* Top-Left RERA / Possession Strip */}
        {property.possessionStatus && property.possessionStatus !== 'Not Disclosed' && (
          <span className="absolute top-3.5 left-3.5 px-2.5 py-1 bg-[#171717]/90 text-[#F8F6F1] text-[10px] font-mono uppercase tracking-[0.12em]">
            {property.possessionStatus}
          </span>
        )}

        {/* Bottom-Left Photo Provenance Label */}
        {coverImage && !imgError && coverImageLabel && (
          <span
            className={`absolute bottom-3 left-3.5 max-w-[85%] truncate px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.08em] ${
              coverIsReal
                ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-400/35'
                : 'bg-[#171717]/85 text-[#C6A66B]'
            }`}
          >
            {coverImageLabel}
          </span>
        )}

        {/* Action Overlays: Compare & Save */}
        <div className="absolute top-3.5 right-3.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleCompare(property.id);
            }}
            aria-label={
              isCompared
                ? `Remove ${property.title} from comparison`
                : `Add ${property.title} to comparison`
            }
            aria-pressed={isCompared}
            title={isCompared ? 'In comparison' : 'Compare property'}
            className={`w-9 h-9 flex items-center justify-center transition-colors duration-150 ${
              isCompared
                ? 'bg-[#C6A66B] text-[#171717]'
                : 'bg-[#171717]/80 text-[#F8F6F1] hover:bg-[#171717]'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void toggleFavorite(property.id);
            }}
            aria-label={
              isFav
                ? `Remove ${property.title} from saved properties`
                : `Save ${property.title}`
            }
            aria-pressed={isFav}
            title={isFav ? 'Saved' : 'Save property'}
            className={`w-9 h-9 flex items-center justify-center transition-colors duration-150 ${
              isFav
                ? 'bg-[#C6A66B] text-[#171717]'
                : 'bg-[#171717]/80 text-[#F8F6F1] hover:bg-[#171717]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      {/* Card Body — Portal-Grade Specifications & Quick Actions */}
      <div className="flex-1 flex flex-col p-5 sm:p-6">
        <div className={`flex flex-wrap items-center justify-between gap-2 text-[12px] ${mutedText}`}>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] px-1.5 py-0.5 bg-[#F8F6F1] text-[#171717] border border-[#E9E7E2]">
              {propertyId}
            </span>
            <span className="font-semibold text-[#A6864C]">
              {property.listingType === 'buy' ? 'For Sale' : 'For Rent'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{property.category}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 ${tone === 'dark' ? 'text-[#C6A66B]' : verificationTone}`}>
              {showVerifiedShield && <ShieldCheck className="w-3.5 h-3.5" />}
              {verificationLabel}
            </span>
          </div>
          {property.reraNumber && property.reraNumber.toLowerCase() !== 'not disclosed' && (
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-700 border border-emerald-200 bg-emerald-50 px-2 py-0.5">
              RERA
            </span>
          )}
        </div>

        <Link to={`/property/${property.id}`} className="mt-2 block">
          <h3 className="font-serif text-[1.35rem] leading-[1.2] font-medium group-hover:text-[#A6864C] transition-colors">
            {property.title}
          </h3>
        </Link>

        <p className={`mt-1 text-sm ${mutedText}`}>
          {property.locality}, {property.city}
          {property.pinCode ? ` — ${property.pinCode}` : ''}
        </p>

        {/* Separated Buy vs Rent Pricing + Original Price Benchmark + ₹/sq.ft Rate */}
        <div className="mt-3.5 space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <p className="font-sans text-xl font-semibold tabular-nums tracking-tight">
                {pricing.primary}
              </p>
              {pricing.secondary && (
                <p className={`text-xs font-mono tabular-nums mt-0.5 ${mutedText}`}>
                  {pricing.secondary}
                </p>
              )}
            </div>
            {pricePerSqFt && (
              <span className={`text-xs font-mono tabular-nums ${mutedText}`}>
                {pricePerSqFt}
              </span>
            )}
          </div>

          {(property.originalPriceInr || property.priceRangeLabel || property.maintenanceMonthlyInr) && (
            <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums ${mutedText}`}>
              {property.originalPriceInr && property.originalPriceInr > 0 && (
                <span>
                  Original Base:{' '}
                  <strong className={tone === 'dark' ? 'text-[#C6A66B]' : 'text-[#171717]'}>
                    {formatINR(property.originalPriceInr, property.listingType)}
                  </strong>
                </span>
              )}
              {property.priceRangeLabel && (
                <span className="truncate">Band: {property.priceRangeLabel}</span>
              )}
              {property.maintenanceMonthlyInr && property.maintenanceMonthlyInr > 0 && (
                <span>
                  Maint: ₹{Math.round(property.maintenanceMonthlyInr).toLocaleString('en-IN')}/mo
                </span>
              )}
            </div>
          )}
        </div>

        {/* Structured Portal Spec Grid */}
        <div
          className={`mt-4 pt-3 border-t ${dividerColor} grid grid-cols-3 gap-2 text-[11px]`}
        >
          <div>
            <p className={`${mutedText} uppercase tracking-[0.1em] text-[10px]`}>Area</p>
            <p className="font-medium mt-0.5 tabular-nums truncate">
              {formatSqFt(property.carpetAreaSqFt || property.areaSqFt)}
            </p>
          </div>
          <div>
            <p className={`${mutedText} uppercase tracking-[0.1em] text-[10px]`}>
              {property.bedrooms > 0 ? 'Config' : 'Furnishing'}
            </p>
            <p className="font-medium mt-0.5 truncate">
              {property.bedrooms > 0
                ? `${property.bedrooms} BHK`
                : property.furnishing || 'Not Disclosed'}
            </p>
          </div>
          <div>
            <p className={`${mutedText} uppercase tracking-[0.1em] text-[10px]`}>Parking / Floor</p>
            <p className="font-medium mt-0.5 truncate">
              {property.parkingSpaces > 0 ? `${property.parkingSpaces} Park` : property.floorInfo}
            </p>
          </div>
        </div>

        {isHorizontal && property.description && (
          <p className={`mt-3 text-xs leading-relaxed line-clamp-2 ${mutedText}`}>
            {property.description}
          </p>
        )}

        {/* Real Broker Attribution Row */}
        {advisor && (
          <div
            className={`mt-3.5 pt-2.5 border-t ${dividerColor} flex flex-wrap items-center justify-between gap-2 text-[11px]`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <Briefcase className="w-3.5 h-3.5 text-[#A6864C] shrink-0" />
              <span className="truncate font-medium">
                {advisor.brokerageFirm || advisor.name}
              </span>
              {advisor.brokerType && (
                <span className={`hidden sm:inline truncate ${mutedText}`}>
                  · {advisor.brokerType}
                </span>
              )}
            </div>
            <Link
              to={`/properties?broker=${encodeURIComponent(advisor.id)}`}
              className="text-[#A6864C] hover:underline shrink-0 font-medium"
            >
              Broker Overview
            </Link>
          </div>
        )}

        {/* Portal Quick Actions: Call Director, WhatsApp, Book Visit, View Full Details */}
        <div
          className={`mt-auto pt-3.5 mt-3 border-t ${dividerColor} space-y-2.5 text-xs`}
        >
          <p className={`text-[11px] flex flex-wrap items-center justify-between gap-2 ${mutedText}`}>
            <span>
              Official Consultant:{' '}
              <strong className={tone === 'dark' ? 'text-[#F8F6F1]' : 'text-[#171717]'}>
                {OFFICIAL_DIRECTOR.name}
              </strong>
            </span>
            <a
              href={OFFICIAL_DIRECTOR.phoneTel}
              className="font-mono font-semibold text-[#A6864C] tabular-nums hover:underline"
            >
              {contactPhone}
            </a>
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {showPhone ? (
                <a
                  href={OFFICIAL_DIRECTOR.phoneTel}
                  className={`px-3 py-1.5 font-medium inline-flex items-center gap-1.5 transition-colors ${
                    tone === 'dark'
                      ? 'bg-[#C6A66B] text-[#171717] hover:bg-[#d5b87e]'
                      : 'bg-[#171717] text-[#F8F6F1] hover:bg-[#2a2a2a]'
                  }`}
                >
                  <Phone className="w-3 h-3" />
                  <span className="tabular-nums">{contactPhone}</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowPhone(true)}
                  className={`px-3 py-1.5 font-medium inline-flex items-center gap-1.5 transition-colors ${
                    tone === 'dark'
                      ? 'bg-[#C6A66B] text-[#171717] hover:bg-[#d5b77d]'
                      : 'bg-[#171717] text-[#F8F6F1] hover:bg-[#2a2a2a]'
                  }`}
                >
                  <Phone className="w-3 h-3" />
                  <span>Call Now</span>
                </button>
              )}

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`WhatsApp Arun Khandelwal for ${property.title}`}
                className={`px-2.5 py-1.5 border inline-flex items-center gap-1 transition-colors ${
                  tone === 'dark'
                    ? 'border-white/20 text-[#F8F6F1] hover:border-[#C6A66B]'
                    : 'border-[#E9E7E2] text-[#171717] hover:border-[#171717]'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#A6864C]" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>

              <Link
                to={`/property/${property.id}#visit`}
                className={`px-2.5 py-1.5 border inline-flex items-center gap-1 transition-colors ${
                  tone === 'dark'
                    ? 'border-white/20 text-[#F8F6F1] hover:border-[#C6A66B]'
                    : 'border-[#E9E7E2] text-[#171717] hover:border-[#171717]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-[#A6864C]" />
                <span>Visit</span>
              </Link>
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in Google Maps"
                className={`${mutedText} hover:text-[#A6864C]`}
              >
                <Compass className="w-3.5 h-3.5" />
              </a>
              <Link
                to={`/property/${property.id}`}
                className="inline-flex items-center gap-1 font-medium text-[#A6864C] hover:underline whitespace-nowrap shrink-0"
              >
                View Full Details
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
