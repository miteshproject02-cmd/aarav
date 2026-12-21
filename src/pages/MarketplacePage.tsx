import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  ClipboardList,
  LayoutGrid,
  List,
  RotateCcw,
  Scale,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';
import { NationwideDirectorStrip } from '../components/NationwideDirectorStrip';
import {
  ALL_PROPERTY_CATEGORIES,
  PROPERTY_CATEGORY_GROUPS,
} from '../data/sampleData';
import {
  citiesMatchStrictly,
  getEffectivePrice,
  isClosedOrUnavailableStatus,
  isVerifiedBadgeEligible,
  matchesCategoryFilter,
  matchesPropertySearch,
  normalizeVerificationStatus,
  OFFICIAL_VERIFICATION_STATUSES,
  RENT_BUDGET_STEPS,
  SALE_BUDGET_STEPS,
  scorePropertiesForRequirement,
} from '../lib/format';
import { CategoryGroup } from '../types';

interface MarketplacePageProps {
  defaultMode: 'all' | 'buy' | 'rent';
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({ defaultMode }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { publicProperties, cities, agents, compareList } = useApp();

  const [mode, setMode] = useState<'all' | 'buy' | 'rent'>(defaultMode);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [queryText, setQueryText] = useState(searchParams.get('q') || '');
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || '');
  const [localityFilter, setLocalityFilter] = useState(searchParams.get('locality') || '');
  const [categoryGroup, setCategoryGroup] = useState<string>(searchParams.get('categoryGroup') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [brokerFilter, setBrokerFilter] = useState(searchParams.get('broker') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('min') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max') || '');
  const [bedrooms, setBedrooms] = useState(searchParams.get('beds') || '');
  const [minArea, setMinArea] = useState(searchParams.get('minArea') || '');
  const [furnishing, setFurnishing] = useState('');
  const [possession, setPossession] = useState('');
  const [verificationFilter, setVerificationFilter] = useState('');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'newest');
  const [showAdvanced, setShowAdvanced] = useState(true);

  const searchParamsKey = searchParams.toString();

  // Keep filter state synchronized whenever route (/buy, /rent, /properties) or URL search params change
  useEffect(() => {
    const params = new URLSearchParams(searchParamsKey);
    setMode(defaultMode);
    setQueryText(params.get('q') || '');
    setCityFilter(params.get('city') || '');
    setLocalityFilter(params.get('locality') || '');
    setCategoryGroup(params.get('categoryGroup') || '');
    setCategory(params.get('category') || '');
    setBrokerFilter(params.get('broker') || '');
    setMinPrice(params.get('min') || '');
    setMaxPrice(params.get('max') || '');
    setBedrooms(params.get('beds') || '');
    setMinArea(params.get('minArea') || '');
    setSortBy(params.get('sort') || 'newest');
    setFurnishing('');
    setPossession('');
    setVerificationFilter('');
  }, [defaultMode, searchParamsKey]);

  const agentsById = useMemo(() => {
    const map = new Map<string, (typeof agents)[number]>();
    for (const a of agents) {
      map.set(a.id, a);
    }
    return map;
  }, [agents]);

  const activeBroker = useMemo(
    () => (brokerFilter ? agentsById.get(brokerFilter) || null : null),
    [brokerFilter, agentsById]
  );

  const selectedCityObj = useMemo(
    () => cities.find((c) => c.name.toLowerCase() === cityFilter.toLowerCase()),
    [cities, cityFilter]
  );

  const availableCategories = useMemo(() => {
    if (categoryGroup && categoryGroup in PROPERTY_CATEGORY_GROUPS) {
      return PROPERTY_CATEGORY_GROUPS[categoryGroup as CategoryGroup];
    }
    return ALL_PROPERTY_CATEGORIES;
  }, [categoryGroup]);

  const budgetPresets = mode === 'rent' ? RENT_BUDGET_STEPS : SALE_BUDGET_STEPS;

  const filteredProperties = useMemo(() => {
    const minVal = minPrice ? Number(minPrice) : 0;
    const maxVal = maxPrice ? Number(maxPrice) : 0;
    const minBeds = bedrooms ? Number(bedrooms) : 0;
    const minSq = minArea ? Number(minArea) : 0;
    const normCity = cityFilter.trim().toLowerCase();

    const results = publicProperties.filter((p) => {
      const normStatus = normalizeVerificationStatus(p.verificationStatus);
      const explicitlyFilteringClosed =
        verificationFilter === 'Sold' ||
        verificationFilter === 'Rented' ||
        verificationFilter === 'Currently Unavailable';

      if (!explicitlyFilteringClosed && isClosedOrUnavailableStatus(p.verificationStatus)) {
        return false;
      }
      if (mode !== 'all' && p.listingType !== mode) return false;
      if (brokerFilter && p.agentId !== brokerFilter) return false;

      if (normCity && !citiesMatchStrictly(normCity, p.city, p.citySlug)) {
        return false;
      }

      if (
        localityFilter &&
        !p.locality.toLowerCase().includes(localityFilter.toLowerCase()) &&
        !p.address.toLowerCase().includes(localityFilter.toLowerCase())
      ) {
        return false;
      }
      if (categoryGroup && p.categoryGroup !== categoryGroup) return false;
      if (category && !matchesCategoryFilter(p, category)) return false;
      if (furnishing && p.furnishing !== furnishing) return false;
      if (possession && p.possessionStatus !== possession) return false;
      if (verificationFilter === '__VERIFIED__') {
        if (!isVerifiedBadgeEligible(normStatus)) return false;
      } else if (verificationFilter && normStatus !== verificationFilter) {
        return false;
      }
      if (minBeds > 0 && (p.bedrooms || 0) < minBeds) return false;
      if (minSq > 0 && (p.areaSqFt || 0) < minSq) return false;

      // Strict Buy vs Rent Price Filtering (never mix monthly rent with sale total; keep Price on Request visible)
      const effectivePrice = getEffectivePrice(p);
      if (minVal > 0 && effectivePrice > 0 && effectivePrice < minVal) return false;
      if (maxVal > 0 && effectivePrice > 0 && effectivePrice > maxVal) return false;

      if (queryText.trim()) {
        const assignedBroker = agentsById.get(p.agentId);
        const brokerLabel = assignedBroker
          ? `${assignedBroker.name} ${assignedBroker.brokerageFirm || ''} ${assignedBroker.brokerType || ''} ${assignedBroker.reraNumber || ''}`
          : '';
        if (!matchesPropertySearch(p, queryText, brokerLabel)) return false;
      }
      return true;
    });

    return [...results].sort((a, b) => {
      if (sortBy === 'price_asc') {
        const pa = getEffectivePrice(a) || Number.MAX_SAFE_INTEGER;
        const pb = getEffectivePrice(b) || Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      if (sortBy === 'price_desc') {
        return getEffectivePrice(b) - getEffectivePrice(a);
      }
      if (sortBy === 'area_desc') {
        return (b.areaSqFt || 0) - (a.areaSqFt || 0);
      }
      return 0;
    });
  }, [
    publicProperties,
    agentsById,
    mode,
    brokerFilter,
    queryText,
    cityFilter,
    localityFilter,
    categoryGroup,
    category,
    minPrice,
    maxPrice,
    bedrooms,
    minArea,
    furnishing,
    possession,
    verificationFilter,
    sortBy,
  ]);

  const closestAlternatives = useMemo(() => {
    if (filteredProperties.length > 0) return [];
    const effectiveListingType = mode === 'rent' ? 'rent' : 'buy';
    return scorePropertiesForRequirement(
      {
        listingType: effectiveListingType,
        city: cityFilter,
        localities: localityFilter || queryText,
        categoryGroup: categoryGroup || undefined,
        category: category || undefined,
        minBudgetInr: minPrice ? Number(minPrice) : 0,
        maxBudgetInr: maxPrice ? Number(maxPrice) : 0,
        minAreaSqFt: minArea ? Number(minArea) : 0,
        bedrooms: bedrooms ? Number(bedrooms) : 0,
      },
      publicProperties
    ).slice(0, 6);
  }, [
    filteredProperties.length,
    mode,
    cityFilter,
    localityFilter,
    queryText,
    categoryGroup,
    category,
    minPrice,
    maxPrice,
    minArea,
    bedrooms,
    publicProperties,
  ]);

  const handleReset = () => {
    setMode(defaultMode);
    setQueryText('');
    setCityFilter('');
    setLocalityFilter('');
    setCategoryGroup('');
    setCategory('');
    setBrokerFilter('');
    setMinPrice('');
    setMaxPrice('');
    setBedrooms('');
    setMinArea('');
    setFurnishing('');
    setPossession('');
    setVerificationFilter('');
    setSortBy('newest');
    setSearchParams({});
  };

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E9E7E2]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
            AURELIA ESTATES · Pan-India Discovery Engine
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-normal">
            {mode === 'buy'
              ? 'Properties for Sale'
              : mode === 'rent'
                ? 'Commercial & Residential Leases'
                : 'Complete Property Marketplace'}
          </h1>
          <p className="mt-2 text-sm text-[#5C5C5C]">
            {mode === 'rent'
              ? 'Monthly rentals starting from ₹25,000/month with separately itemized security deposits.'
              : `Properties from ₹25,000 to ₹100 Crore across ${cities.length} Indian cities — strictly separated from monthly rental rates.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {(['all', 'buy', 'rent'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setMinPrice('');
                setMaxPrice('');
              }}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                mode === m
                  ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                  : 'bg-white text-[#171717] border-[#E9E7E2] hover:border-[#171717]'
              }`}
            >
              {m === 'all' ? 'All' : m === 'buy' ? 'Buy' : 'Rent'}
            </button>
          ))}
          {compareList.length > 0 && (
            <Link
              to="/compare"
              className="px-4 py-2 text-xs font-semibold bg-[#C6A66B] text-[#171717] inline-flex items-center gap-1.5"
            >
              <Scale className="w-3.5 h-3.5" />
              Compare ({compareList.length})
            </Link>
          )}
        </div>
      </div>

      {/* Advanced Search & Filter Panel */}
      <section className="mt-8 bg-white border border-[#E9E7E2] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#171717]"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#A6864C]" />
            <span>{showAdvanced ? 'Hide Filters' : 'Show Advanced Filters'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-mono tabular-nums text-[#5C5C5C]">
              {filteredProperties.length} {filteredProperties.length === 1 ? 'property' : 'properties'} found
            </span>
            <div className="inline-flex border border-[#E9E7E2]">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`px-2.5 py-1.5 text-xs inline-flex items-center gap-1 ${
                  viewMode === 'list' ? 'bg-[#171717] text-[#F8F6F1]' : 'bg-white text-[#525252]'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`px-2.5 py-1.5 text-xs inline-flex items-center gap-1 ${
                  viewMode === 'grid' ? 'bg-[#171717] text-[#F8F6F1]' : 'bg-white text-[#525252]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Grid
              </button>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs text-[#A6864C] hover:underline"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset All
            </button>
          </div>
        </div>

        {/* 99acres / MagicBricks Style One-Tap Quick Filters */}
        <div className="mb-5 pb-4 border-b border-[#E9E7E2] flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[11px] uppercase tracking-[0.14em] text-[#737373] mr-1">
            Quick Filters:
          </span>
          {[
            {
              label: 'Ready to Move',
              active: possession === 'Ready to Move',
              onClick: () => setPossession((v) => (v === 'Ready to Move' ? '' : 'Ready to Move')),
            },
            {
              label: 'Verified Only',
              active: verificationFilter === '__VERIFIED__',
              onClick: () =>
                setVerificationFilter((v) => (v === '__VERIFIED__' ? '' : '__VERIFIED__')),
            },
            {
              label: '3+ BHK',
              active: bedrooms === '3',
              onClick: () => setBedrooms((v) => (v === '3' ? '' : '3')),
            },
            {
              label: '4+ BHK',
              active: bedrooms === '4',
              onClick: () => setBedrooms((v) => (v === '4' ? '' : '4')),
            },
            {
              label: 'Luxury Villas',
              active: category === 'Luxury Villas',
              onClick: () => setCategory((v) => (v === 'Luxury Villas' ? '' : 'Luxury Villas')),
            },
            {
              label: 'Office Spaces',
              active: category === 'Office Spaces',
              onClick: () => setCategory((v) => (v === 'Office Spaces' ? '' : 'Office Spaces')),
            },
            {
              label: 'Plots & Land',
              active: category === 'Residential Plots',
              onClick: () =>
                setCategory((v) => (v === 'Residential Plots' ? '' : 'Residential Plots')),
            },
            {
              label: 'Indore',
              active: cityFilter === 'Indore',
              onClick: () => setCityFilter((v) => (v === 'Indore' ? '' : 'Indore')),
            },
            {
              label: 'Mumbai',
              active: cityFilter === 'Mumbai',
              onClick: () => setCityFilter((v) => (v === 'Mumbai' ? '' : 'Mumbai')),
            },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={chip.onClick}
              className={`px-3 py-1.5 border transition-colors ${
                chip.active
                  ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                  : 'bg-[#F8F6F1] text-[#3A3A3A] border-[#E9E7E2] hover:border-[#171717]'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>

        {activeBroker && (
          <div className="mb-5 p-3.5 bg-[#171717] text-[#F8F6F1] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <Briefcase className="w-4 h-4 text-[#C6A66B] shrink-0" />
              <div className="min-w-0">
                <p className="font-semibold text-[#F8F6F1] truncate">
                  Showing listings managed by {activeBroker.brokerageFirm || activeBroker.name}
                </p>
                <p className="text-[11px] text-[#F8F6F1]/70 truncate">
                  {activeBroker.brokerType || 'RERA Advisory'} · {activeBroker.reraNumber || activeBroker.city}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link to="/brokers" className="text-[#C6A66B] hover:underline font-medium">
                Broker Overview →
              </Link>
              <button
                type="button"
                onClick={() => {
                  setBrokerFilter('');
                  const next = new URLSearchParams(searchParams);
                  next.delete('broker');
                  setSearchParams(next);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 border border-white/20 text-[#F8F6F1] hover:border-[#C6A66B]"
              >
                <X className="w-3 h-3" />
                Clear
              </button>
            </div>
          </div>
        )}

        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Keyword: Building, Project, Locality, Broker */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Building, Locality, BHK or Broker
              </label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="3 BHK Indore, BKC office, JLL, ANAROCK..."
                  className="w-full pl-8 pr-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            {/* City */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                City ({cities.length} Markets)
              </label>
              <select
                value={cityFilter}
                onChange={(e) => {
                  setCityFilter(e.target.value);
                  setLocalityFilter('');
                }}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">All {cities.length} Cities</option>
                {cities.map((c) => (
                  <option key={c.slug} value={c.name}>
                    {c.name}, {c.state}
                  </option>
                ))}
              </select>
            </div>

            {/* Locality */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Locality / Micro-Market
              </label>
              {selectedCityObj ? (
                <select
                  value={localityFilter}
                  onChange={(e) => setLocalityFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
                >
                  <option value="">All {selectedCityObj.name} Localities</option>
                  {selectedCityObj.localities.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={localityFilter}
                  onChange={(e) => setLocalityFilter(e.target.value)}
                  placeholder="Vijay Nagar, BKC, Hebbal..."
                  className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
                />
              )}
            </div>

            {/* Segment Group */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Segment
              </label>
              <select
                value={categoryGroup}
                onChange={(e) => {
                  setCategoryGroup(e.target.value);
                  setCategory('');
                }}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">Residential, Commercial & Investment</option>
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
                <option value="Investment">Investment</option>
              </select>
            </div>

            {/* Specific Category */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Property Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">All Categories</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Min Price */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                {mode === 'rent' ? 'Min Monthly Rent (₹25k+)' : 'Min Price (INR)'}
              </label>
              <select
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums focus:outline-none focus:border-[#171717]"
              >
                <option value="">Any Minimum</option>
                {budgetPresets.map((step) => (
                  <option key={step.value} value={step.value}>
                    {step.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Max Price */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                {mode === 'rent' ? 'Max Monthly Rent' : 'Max Price (Up to ₹100 Cr)'}
              </label>
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums focus:outline-none focus:border-[#171717]"
              >
                <option value="">Up to ₹100 Crore</option>
                {budgetPresets.map((step) => (
                  <option key={step.value} value={step.value}>
                    {step.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Bedrooms */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Bedrooms (Residential)
              </label>
              <select
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">Any Configuration</option>
                <option value="1">1+ BHK</option>
                <option value="2">2+ BHK</option>
                <option value="3">3+ BHK</option>
                <option value="4">4+ BHK</option>
                <option value="5">5+ BHK</option>
              </select>
            </div>

            {/* Min Area */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Minimum Area (sq. ft.)
              </label>
              <input
                type="number"
                min={0}
                value={minArea}
                onChange={(e) => setMinArea(e.target.value)}
                placeholder="e.g. 1200"
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums focus:outline-none focus:border-[#171717]"
              />
            </div>

            {/* Furnishing */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Furnishing
              </label>
              <select
                value={furnishing}
                onChange={(e) => setFurnishing(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">Any Furnishing</option>
                <option value="Furnished">Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
                <option value="Warm Shell">Warm Shell</option>
                <option value="Bare Shell">Bare Shell</option>
              </select>
            </div>

            {/* Possession */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Possession Status
              </label>
              <select
                value={possession}
                onChange={(e) => setPossession(e.target.value)}
                className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">Any Status</option>
                <option value="Ready to Move">Ready to Move</option>
                <option value="Under Construction">Under Construction</option>
                <option value="New Launch">New Launch</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1">
                Sort & Verification
              </label>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-2.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs focus:outline-none focus:border-[#171717]"
                >
                  <option value="newest">Newest</option>
                  <option value="price_asc">Lowest Price</option>
                  <option value="price_desc">Highest Price</option>
                  <option value="area_desc">Largest Area</option>
                </select>
                <select
                  value={verificationFilter}
                  onChange={(e) => setVerificationFilter(e.target.value)}
                  className="px-2.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs focus:outline-none focus:border-[#171717]"
                >
                  <option value="">All Status</option>
                  <option value="__VERIFIED__">Verified Only</option>
                  {OFFICIAL_VERIFICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="mt-6">
        <NationwideDirectorStrip
          contextLabel={
            [cityFilter, category || categoryGroup].filter(Boolean).join(' · ') ||
            'All Property Categories Nationwide'
          }
          compact
        />
      </div>

      {/* Results Grid / Horizontal List View */}
      {filteredProperties.length === 0 ? (
        closestAlternatives.length > 0 ? (
          <div className="mt-10 space-y-6">
            <div className="bg-white border border-[#E9E7E2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                  Related Properties ({closestAlternatives.length})
                </p>
                <p className="mt-1 text-sm text-[#525252]">
                  Showing the closest related properties matching your requirement across nearby options.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium whitespace-nowrap"
                >
                  Reset Filters
                </button>
                <Link
                  to="/requirements"
                  className="px-4 py-2 border border-[#C6A66B] bg-[#C6A66B]/15 text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Post Requirement
                </Link>
              </div>
            </div>
            <div className={viewMode === 'list' ? 'space-y-6' : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7'}>
              {closestAlternatives.map(({ property: p }) => (
                <PropertyCard key={p.id} property={p} layout={viewMode} />
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-12 bg-white border border-[#E9E7E2] p-12 text-center space-y-4">
            <p className="font-serif text-3xl text-[#171717]">Share Your Requirement</p>
            <p className="text-sm text-[#5C5C5C] max-w-md mx-auto">
              Reset filters to browse our active catalog or post your requirement for off-market options.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleReset}
                className="px-6 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
              >
                Reset All Filters
              </button>
              <Link
                to="/requirements"
                className="px-6 py-2.5 border border-[#C6A66B] bg-[#C6A66B]/15 text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                Post Your Requirement
              </Link>
            </div>
          </div>
        )
      ) : viewMode === 'list' ? (
        <div className="mt-10 space-y-6">
          {filteredProperties.map((p) => (
            <PropertyCard key={p.id} property={p} layout="list" />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProperties.map((p) => (
            <PropertyCard key={p.id} property={p} layout="grid" />
          ))}
        </div>
      )}

      {/* Requirement Capture Strip (MagicBricks / 99acres style bottom CTA) */}
      <section className="mt-14 bg-[#171717] text-[#F8F6F1] p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A66B]">
            Didn&apos;t Find Your Exact Unit?
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-normal">
            Post Your Property Requirement or Visit Our Office Desk
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#F8F6F1]/75 max-w-2xl">
            Submit your budget, city, and configuration once—our regional advisors match both live catalog inventory and verified off-market mandates.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to="/requirements"
            className="px-5 py-3 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#d5b87e]"
          >
            Post Requirement
          </Link>
          <Link
            to="/office-visitors"
            className="px-5 py-3 border border-white/25 text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] hover:border-[#C6A66B]"
          >
            Book Office Visit
          </Link>
        </div>
      </section>
    </main>
  );
};
