import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  ClipboardList,
  Factory,
  MessageCircle,
  Phone,
  Scale,
  Search,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { EMICalculator } from '../components/EMICalculator';
import { PropertyCard } from '../components/PropertyCard';
import { MeetDirectorSection } from '../components/MeetDirectorSection';
import { NationwideDirectorStrip } from '../components/NationwideDirectorStrip';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { AI_LABEL, getCategoryVisualGallery } from '../lib/propertyImages';
import {
  ALL_PROPERTY_CATEGORIES,
  EDITORIAL_BRAND_IMAGES,
  LANDMARK_PROJECTS,
} from '../data/sampleData';
import {
  buildDirectorWhatsAppHref,
  formatBudgetRange,
  formatTimestamp,
  isClosedOrUnavailableStatus,
  RENT_BUDGET_STEPS,
  SALE_BUDGET_STEPS,
} from '../lib/format';
import { ListingType } from '../types';

type SearchIntent = 'buy' | 'rent' | 'commercial' | 'investment' | 'projects' | 'plots';

const BUDGET_EXPLORERS = [
  { label: 'Under ₹50 Lakhs', sub: 'Plots, starter homes & compact offices', to: '/buy?max=5000000' },
  { label: '₹50 L — ₹1.5 Cr', sub: '2–3 BHK apartments & retail shops', to: '/buy?min=5000000&max=15000000' },
  { label: '₹1.5 Cr — ₹5 Cr', sub: 'Luxury apartments, villas & showrooms', to: '/buy?min=15000000&max=50000000' },
  { label: '₹5 Cr — ₹25 Cr', sub: 'Signature estates, corporate floors & sheds', to: '/buy?min=50000000&max=250000000' },
  { label: '₹25 Cr — ₹100 Cr', sub: 'Full buildings, parks & institutional assets', to: '/buy?min=250000000&max=1000000000' },
  { label: 'Leases ₹25k+/mo', sub: 'Corporate, retail & warehouse rentals', to: '/rent?min=25000' },
];

const PROPERTY_TYPE_EXPLORERS = [
  {
    group: 'Residential',
    desc: 'Luxury villas, bungalows, apartments, penthouses, duplexes, farmhouses & plots',
    to: '/properties?categoryGroup=Residential',
    items: ['Luxury Villas', '3 BHK Apartments', 'Luxury Penthouses', 'Residential Plots'],
  },
  {
    group: 'Commercial',
    desc: 'Corporate offices, IT parks, coworking hubs, retail shops, showrooms & malls',
    to: '/properties?categoryGroup=Commercial',
    items: ['Corporate Offices', 'Office Spaces', 'Showrooms', 'Commercial Buildings'],
  },
  {
    group: 'Industrial',
    desc: 'Warehouses, logistics parks, manufacturing units, sheds, cold storage & plots',
    to: '/properties?category=Warehouses',
    items: ['Warehouses', 'Warehouses & Logistics Parks', 'Industrial Properties', 'Industrial Plots'],
  },
  {
    group: 'Investment',
    desc: 'Pre-leased commercial assets, rental income portfolios & development land',
    to: '/properties?categoryGroup=Investment',
    items: ['Pre-Leased Properties', 'Rental Income Properties', 'Commercial Investments', 'Resale Properties'],
  },
];

const TRENDING_CORRIDORS = [
  { label: 'Vijay Nagar, Indore', city: 'Indore', q: 'Vijay Nagar' },
  { label: 'Super Corridor, Indore', city: 'Indore', q: 'Super Corridor' },
  { label: 'Dewas Naka Logistics, Indore', city: 'Indore', q: 'Dewas Naka' },
  { label: 'BKC, Mumbai', city: 'Mumbai', q: 'Bandra Kurla' },
  { label: 'Hebbal, Bengaluru', city: 'Bengaluru', q: 'Hebbal' },
  { label: 'Kharadi, Pune', city: 'Pune', q: 'Kharadi' },
  { label: 'Salt Lake, Kolkata', city: 'Kolkata', q: 'Salt Lake' },
  { label: 'Vesu, Surat', city: 'Surat', q: 'Vesu' },
];

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    publicProperties,
    cities,
    agents,
    siteContent,
    publicRequirements,
    officeDeskFeed,
    allRequirements,
    allOfficeVisitors,
    isAdmin,
    isAgent,
  } = useApp();

  const [intent, setIntent] = useState<SearchIntent>('buy');
  const [cityQuery, setCityQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [category, setCategory] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  const mode: ListingType = intent === 'rent' ? 'rent' : 'buy';
  const budgetOptions = mode === 'rent' ? RENT_BUDGET_STEPS : SALE_BUDGET_STEPS;

  const handleIntentChange = (nextIntent: SearchIntent) => {
    setIntent(nextIntent);
    setMinPrice('');
    setMaxPrice('');
    if (nextIntent === 'plots') {
      setCategory('Residential Plots');
    } else {
      setCategory('');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (intent === 'projects') {
      navigate('/projects');
      return;
    }
    const params = new URLSearchParams();
    if (cityQuery) params.set('city', cityQuery);
    if (locationQuery.trim()) params.set('q', locationQuery.trim());
    if (intent === 'commercial') {
      params.set('categoryGroup', 'Commercial');
    }
    if (intent === 'investment') {
      params.set('categoryGroup', 'Investment');
    }
    if (category) params.set('category', category);
    if (minPrice) params.set('min', minPrice);
    if (maxPrice) params.set('max', maxPrice);
    const route =
      intent === 'rent'
        ? '/rent'
        : intent === 'commercial' || intent === 'investment' || intent === 'plots'
          ? '/properties'
          : '/buy';
    navigate(`${route}${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const activeProperties = useMemo(
    () => publicProperties.filter((p) => !isClosedOrUnavailableStatus(p.verificationStatus)),
    [publicProperties]
  );

  const featuredProperties = useMemo(
    () => activeProperties.filter((p) => p.featured).slice(0, 6),
    [activeProperties]
  );

  const luxuryVillas = useMemo(
    () =>
      activeProperties
        .filter(
          (p) =>
            p.category === 'Luxury Villas' ||
            p.category === 'Bungalows' ||
            p.category === 'Independent Bungalows'
        )
        .slice(0, 3),
    [activeProperties]
  );

  const premiumApartments = useMemo(
    () =>
      activeProperties
        .filter(
          (p) =>
            p.category.includes('Apartment') ||
            p.category === 'Luxury Penthouses'
        )
        .slice(0, 3),
    [activeProperties]
  );

  const commercialOffices = useMemo(
    () =>
      activeProperties
        .filter((p) => p.categoryGroup === 'Commercial')
        .slice(0, 6),
    [activeProperties]
  );

  const newlyListed = useMemo(() => activeProperties.slice(0, 3), [activeProperties]);

  const industrialWarehouses = useMemo(
    () =>
      activeProperties
        .filter((p) => {
          const cat = p.category.toLowerCase();
          return (
            cat.includes('warehouse') ||
            cat.includes('logistics') ||
            cat.includes('industrial') ||
            cat.includes('cold storage') ||
            cat.includes('distribution') ||
            cat.includes('manufacturing')
          );
        })
        .slice(0, 3),
    [activeProperties]
  );

  const readyToMoveProperties = useMemo(
    () =>
      activeProperties
        .filter((p) => {
          const status = (p.possessionStatus || '').toLowerCase();
          return status.includes('ready') || status.includes('immediate');
        })
        .slice(0, 3),
    [activeProperties]
  );

  const investmentOpportunities = useMemo(
    () =>
      activeProperties
        .filter(
          (p) =>
            p.categoryGroup === 'Investment' ||
            p.category === 'Pre-Leased Properties' ||
            p.category === 'Commercial Investments'
        )
        .slice(0, 3),
    [activeProperties]
  );

  const cityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of activeProperties) {
      const key = p.city.toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
    }
    return counts;
  }, [activeProperties]);

  return (
    <main>
      {/* HERO SECTION */}
      <section className="relative min-h-[84vh] flex items-end bg-[#171717] text-[#F8F6F1] overflow-hidden">
        <img
          src={siteContent.bannerImageUrl || EDITORIAL_BRAND_IMAGES.heroVilla}
          alt="AURELIA ESTATES architectural showcase"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/65 to-[#171717]/25" />

        <div className="relative z-10 max-w-[1440px] mx-auto w-full px-4 sm:px-6 lg:px-10 pt-24 pb-14 lg:pb-20">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-3xl"
          >
            <p className="text-[11px] uppercase tracking-[0.26em] text-[#C6A66B]">
              AURELIA ESTATES · Pan-India Luxury & Commercial Advisory
            </p>
            <h1 className="mt-4 font-serif text-4xl sm:text-5xl lg:text-[4rem] leading-[1.06] font-normal tracking-tight">
              {siteContent.heroHeading}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#F8F6F1]/80 max-w-2xl leading-relaxed">
              {siteContent.heroSubheading}
            </p>
            {siteContent.bannerCtaLabel && (
              <div className="mt-6">
                <Link
                  to={siteContent.bannerCtaLink || '/properties'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#d5b77d]"
                >
                  {siteContent.bannerCtaLabel}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </motion.div>

          {/* MagicBricks / 99acres Style Multi-Tab Portal Search Console */}
          <form
            onSubmit={handleSearch}
            className="mt-10 bg-[#F8F6F1] text-[#171717] border border-[#C6A66B]/40 p-5 sm:p-6 shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E9E7E2]">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'buy', label: 'Buy' },
                    { id: 'rent', label: 'Rent / Lease' },
                    { id: 'commercial', label: 'Commercial' },
                    { id: 'investment', label: 'Investment' },
                    { id: 'projects', label: 'New Projects' },
                    { id: 'plots', label: 'Plots & Land' },
                  ] as const
                ).map((tabItem) => (
                  <button
                    key={tabItem.id}
                    type="button"
                    onClick={() => handleIntentChange(tabItem.id)}
                    className={`px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] border transition-colors ${
                      intent === tabItem.id
                        ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                        : 'bg-white text-[#171717] border-[#D8D5CE] hover:border-[#171717]'
                    }`}
                  >
                    {tabItem.label}
                  </button>
                ))}
                <Link
                  to="/requirements"
                  className="px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] border border-[#C6A66B] bg-[#C6A66B]/15 text-[#171717] hover:bg-[#C6A66B] transition-colors"
                >
                  Post Requirement →
                </Link>
              </div>
              <p className="text-xs text-[#5C5C5C] font-mono tabular-nums">
                {mode === 'buy'
                  ? 'Purchase Scale: ₹25,000 — ₹100 Crore'
                  : 'Monthly Lease Scale: ₹25,000/mo — ₹50 Lakhs/mo'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                  City
                </label>
                <select
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#D8D5CE] text-sm focus:outline-none focus:border-[#171717]"
                >
                  <option value="">All {cities.length} Cities</option>
                  {cities.map((c) => (
                    <option key={c.slug} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                  Locality, Project or Building
                </label>
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder="Vijay Nagar, BKC, NRK Business Park..."
                  className="w-full px-3.5 py-2.5 bg-white border border-[#D8D5CE] text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                  Property Type
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#D8D5CE] text-sm focus:outline-none focus:border-[#171717]"
                >
                  <option value="">All Categories</option>
                  {ALL_PROPERTY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                  {mode === 'rent' ? 'Min Rent / Mo' : 'Min Budget'}
                </label>
                <select
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#D8D5CE] text-sm font-mono tabular-nums focus:outline-none focus:border-[#171717]"
                >
                  <option value="">Any</option>
                  {budgetOptions.map((step) => (
                    <option key={step.value} value={step.value}>
                      {step.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                  {mode === 'rent' ? 'Max Rent / Mo' : 'Max Budget'}
                </label>
                <select
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#D8D5CE] text-sm font-mono tabular-nums focus:outline-none focus:border-[#171717]"
                >
                  <option value="">Up to ₹100 Cr</option>
                  {budgetOptions.map((step) => (
                    <option key={step.value} value={step.value}>
                      {step.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-1 flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a] transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  <Search className="w-4 h-4 text-[#C6A66B]" />
                  <span>Search</span>
                </button>
              </div>
            </div>

            {/* Trending Micro-Markets Quick Chips */}
            <div className="mt-4 pt-3.5 border-t border-[#E9E7E2] flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#737373] mr-1">
                Trending Corridors:
              </span>
              {TRENDING_CORRIDORS.map((item) => (
                <Link
                  key={item.label}
                  to={`/properties?city=${encodeURIComponent(item.city)}&q=${encodeURIComponent(item.q)}`}
                  className="px-2.5 py-1 bg-white border border-[#E9E7E2] text-[#3A3A3A] hover:border-[#171717] hover:text-[#171717] transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </form>
        </div>
      </section>

      {/* LIVE REAL-TIME CLIENT REQUIREMENTS & OFFICE VISITOR DESK BAND */}
      <section className="bg-white border-b border-[#E9E7E2] py-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#E9E7E2]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
                Live Firestore Operations · Real-Time Demand & Reception Desk
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                Active Client Requirements & Office Visitors
              </h2>
              <p className="mt-1.5 text-sm text-[#5C5C5C] max-w-2xl">
                View real buyer/tenant requirements posted live across India and track live office reception visits across our regional branches.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                to="/requirements"
                className="px-5 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#2a2a2a]"
              >
                <ClipboardList className="w-4 h-4 text-[#C6A66B]" />
                Post Client Requirement
              </Link>
              <Link
                to="/office-visitors"
                className="px-5 py-2.5 border border-[#171717] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:bg-[#171717] hover:text-[#F8F6F1]"
              >
                <Users className="w-4 h-4 text-[#A6864C]" />
                Office Visitor Desk
              </Link>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Live Requirements Preview */}
            <div className="lg:col-span-7 border border-[#E9E7E2] bg-[#F8F6F1] p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#171717]">
                  Live Client Requirements ({isAdmin || isAgent ? allRequirements.length : publicRequirements.length})
                </p>
                <Link
                  to="/requirements"
                  className="text-xs font-medium text-[#A6864C] hover:underline inline-flex items-center gap-1"
                >
                  Open Live Board <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {publicRequirements.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-6 text-center space-y-2">
                  <p className="font-serif text-xl">No client requirements posted yet</p>
                  <p className="text-xs text-[#5C5C5C]">
                    We never display fabricated client demand. Post your first live buying or leasing requirement and watch it sync in real time.
                  </p>
                  <Link
                    to="/requirements"
                    className="mt-2 inline-block px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
                  >
                    Post First Requirement
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {publicRequirements.slice(0, 3).map((req) => (
                    <Link
                      key={req.id}
                      to="/requirements"
                      className="block bg-white border border-[#E9E7E2] p-4 hover:border-[#171717] transition-colors"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#A6864C]">
                          {req.referenceCode} · {req.listingType.toUpperCase()} · {req.city}
                        </span>
                        <span className="font-mono text-[11px] text-[#525252]">
                          {req.status} · {formatTimestamp(req.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1 font-serif text-lg">
                        {req.category} in {req.localities}
                      </p>
                      <p className="mt-1 text-xs text-[#5C5C5C] tabular-nums">
                        Budget: {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)} · {req.timeline}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Live Office Visitor Reception Desk Preview */}
            <div className="lg:col-span-5 border border-[#E9E7E2] bg-[#171717] text-[#F8F6F1] p-6 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#C6A66B]">
                    Live Office Visitor Desk
                  </p>
                  <Link
                    to="/office-visitors"
                    className="text-xs text-[#F8F6F1]/80 hover:text-[#C6A66B] inline-flex items-center gap-1"
                  >
                    Reception Queue <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="border border-white/15 bg-white/5 p-3.5">
                    <p className="font-mono text-2xl text-emerald-400 tabular-nums">
                      {(isAdmin || isAgent ? allOfficeVisitors : officeDeskFeed).filter(
                        (v) => v.status === 'Checked In' || v.status === 'In Meeting'
                      ).length}
                    </p>
                    <p className="text-[11px] text-[#F8F6F1]/70 mt-0.5">Visitors In Office Now</p>
                  </div>
                  <div className="border border-white/15 bg-white/5 p-3.5">
                    <p className="font-mono text-2xl text-[#C6A66B] tabular-nums">
                      {(isAdmin || isAgent ? allOfficeVisitors : officeDeskFeed).length}
                    </p>
                    <p className="text-[11px] text-[#F8F6F1]/70 mt-0.5">Total Office Desk Entries</p>
                  </div>
                </div>

                {officeDeskFeed.length === 0 ? (
                  <p className="mt-5 text-xs text-[#F8F6F1]/70 leading-relaxed">
                    No walk-in or scheduled office visits logged yet today. Book an in-person consultation at our Indore Head Office or regional desks, or check in a walk-in visitor directly.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-white/10 border-t border-white/10">
                    {officeDeskFeed.slice(0, 3).map((entry) => (
                      <div key={entry.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <p className="font-mono text-[11px] text-[#C6A66B]">
                            {entry.referenceCode} · {entry.status}
                          </p>
                          <p className="truncate text-[#F8F6F1] mt-0.5">
                            {entry.visitPurpose} ({entry.preferredCity})
                          </p>
                          <p className="truncate text-[11px] text-[#F8F6F1]/60">
                            {entry.officeBranch}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] text-[#F8F6F1]/75 shrink-0">
                          {entry.scheduledTime}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Link
                to="/office-visitors"
                className="w-full py-2.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] text-center hover:bg-[#d5b87e]"
              >
                Schedule Office Visit / Walk-In Check-In
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 1. FEATURED PROPERTIES */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E9E7E2]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Curated Portfolio
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Featured Properties
            </h2>
          </div>
          <Link
            to="/properties"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#171717] hover:text-[#A6864C]"
          >
            Explore All Properties <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {featuredProperties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      {/* 2. LUXURY VILLAS */}
      <section className="bg-[#171717] text-[#F8F6F1] py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B]">
                Private Enclaves
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                Luxury Villas & Independent Estates
              </h2>
            </div>
            <Link
              to="/properties?category=Luxury+Villas"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#C6A66B] hover:underline"
            >
              View All Villas <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7">
            {luxuryVillas.map((p) => (
              <PropertyCard key={p.id} property={p} tone="dark" />
            ))}
          </div>
        </div>
      </section>

      {/* 3. PREMIUM APARTMENTS */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E9E7E2]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Sky Residences
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Premium Apartments & Penthouses
            </h2>
          </div>
          <Link
            to="/properties?categoryGroup=Residential"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#171717] hover:text-[#A6864C]"
          >
            All Residential <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7">
          {premiumApartments.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      {/* 4. COMMERCIAL OFFICE SPACES */}
      <section className="bg-white border-y border-[#E9E7E2] py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E9E7E2]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
                Grade-A Workspaces · Indore, Mumbai, Bengaluru, Hyderabad, Chennai & NCR
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                Commercial Office Spaces
              </h2>
            </div>
            <Link
              to="/properties?categoryGroup=Commercial"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#171717] hover:text-[#A6864C]"
            >
              View Commercial Portfolio <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {commercialOffices.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. NEWLY LISTED PROPERTIES */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E9E7E2]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Latest Inventory
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Newly Listed Properties
            </h2>
          </div>
          <Link
            to="/properties?sort=newest"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#171717] hover:text-[#A6864C]"
          >
            Browse Latest <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7">
          {newlyListed.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      {/* 5B. INDUSTRIAL WAREHOUSES & LOGISTICS */}
      {industrialWarehouses.length > 0 && (
        <section className="bg-[#F8F6F1] border-t border-[#E9E7E2] py-20">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E9E7E2]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C] inline-flex items-center gap-1.5">
                  <Factory className="w-3.5 h-3.5" />
                  Dewas Naka · Pithampur · Sanwer Road & Pan-India Corridors
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                  Industrial Warehouses &amp; Logistics Parks
                </h2>
              </div>
              <Link
                to="/properties?category=Warehouses"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#171717] hover:text-[#A6864C]"
              >
                Explore Industrial Portfolio <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7">
              {industrialWarehouses.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5C. READY-TO-MOVE PROPERTIES */}
      {readyToMoveProperties.length > 0 && (
        <section className="bg-white border-y border-[#E9E7E2] py-20">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E9E7E2]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
                  Immediate Possession
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                  Ready-to-Move Properties
                </h2>
              </div>
              <Link
                to="/properties"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#171717] hover:text-[#A6864C]"
              >
                View All Ready Assets <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7">
              {readyToMoveProperties.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. LANDMARK DEVELOPMENTS */}
      <section className="bg-[#171717] text-[#F8F6F1] py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B]">
                Verified Institutional & Residential References
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                Landmark Developments
              </h2>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#C6A66B] hover:underline"
            >
              Explore All Developments <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {LANDMARK_PROJECTS.map((proj) => {
              const projVisual = getCategoryVisualGallery(
                proj.projectCategoryLabel || proj.configurations || '',
                proj.categoryGroup,
                proj.id,
                proj.name,
                proj.city
              );
              return (
                <div
                  key={proj.id}
                  className="group border border-white/15 bg-[#1F1F1F] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#141414]">
                      <img
                        src={projVisual.images[0]}
                        alt={`${proj.name} — ${projVisual.labels[0]}`}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                      />
                      <span
                        className={`absolute bottom-2.5 left-3 max-w-[90%] truncate px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.08em] ${
                          projVisual.isReal
                            ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-400/35'
                            : 'bg-[#171717]/85 text-[#C6A66B]'
                        }`}
                      >
                        {projVisual.isReal ? projVisual.labels[0] : AI_LABEL}
                      </span>
                    </div>
                    <div className="p-6">
                      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C6A66B]">
                        {proj.city} · {proj.categoryGroup}
                      </p>
                      <h3 className="mt-2 font-serif text-2xl font-normal text-[#F8F6F1]">
                        {proj.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#F8F6F1]/65">
                        {proj.developer} · {proj.locality}
                      </p>
                      <p className="mt-4 text-sm text-[#F8F6F1]/80 leading-relaxed">
                        {proj.summary}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                    <span className="font-mono text-[#C6A66B]">{proj.priceNote}</span>
                    <Link
                      to={`/city/${proj.citySlug}`}
                      className="inline-flex items-center gap-1 text-[#F8F6F1] hover:text-[#C6A66B] whitespace-nowrap shrink-0"
                    >
                      City Hub <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. EXPLORE BY CITY (ALL 16 DEDICATED INDIAN MARKETS) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <div className="pb-8 border-b border-[#E9E7E2]">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
            {cities.length} Dedicated City Portals
          </p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
            Explore by Indian City
          </h2>
          <p className="mt-2 text-sm text-[#5C5C5C] max-w-2xl">
            Every city market page highlights genuine commercial hubs, residential micro-markets, developers, and verified listings.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {cities.map((city) => {
            const count = cityCounts[city.name.toLowerCase()] || 0;
            return (
              <Link
                key={city.slug}
                to={`/city/${city.slug}`}
                className="group bg-white border border-[#E9E7E2] p-6 hover:border-[#C6A66B] transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#737373]">
                    <span>{city.state}</span>
                    <span className="tabular-nums text-[#A6864C]">
                      {count} {count === 1 ? 'listing' : 'listings'}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl font-normal text-[#171717] group-hover:text-[#A6864C] transition-colors">
                    {city.name}
                  </h3>
                  <p className="mt-2 text-xs text-[#5C5C5C] leading-relaxed line-clamp-2">
                    {city.tagline}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-[#E9E7E2] flex items-center justify-between text-xs text-[#5C5C5C]">
                  <span className="truncate pr-2">
                    {city.localities.slice(0, 2).join(' · ')}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A6864C] shrink-0 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 8. INVESTMENT OPPORTUNITIES */}
      <section className="bg-white border-y border-[#E9E7E2] py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#E9E7E2]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
                Pre-Leased & Yield-Focused Mandates
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                Investment Opportunities
              </h2>
            </div>
            <Link
              to="/properties?categoryGroup=Investment"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#171717] hover:text-[#A6864C]"
            >
              View All Investments <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7">
            {investmentOpportunities.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </div>
      </section>

      {/* 8B. EXPLORE BY BUDGET & PROPERTY TYPE */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20 space-y-16">
        <div>
          <div className="pb-6 border-b border-[#E9E7E2]">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Purchase &amp; Lease Brackets
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Explore by Budget
            </h2>
          </div>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {BUDGET_EXPLORERS.map((tier) => (
              <Link
                key={tier.label}
                to={tier.to}
                className="group bg-white border border-[#E9E7E2] p-6 hover:border-[#C6A66B] transition-colors flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-serif text-2xl font-normal text-[#171717] group-hover:text-[#A6864C] transition-colors">
                    {tier.label}
                  </h3>
                  <p className="mt-1 text-xs text-[#5C5C5C]">{tier.sub}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#A6864C] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        </div>

        <div>
          <div className="pb-6 border-b border-[#E9E7E2]">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Complete Asset Spectrum
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Explore by Property Type
            </h2>
          </div>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PROPERTY_TYPE_EXPLORERS.map((bucket) => (
              <div
                key={bucket.group}
                className="bg-white border border-[#E9E7E2] p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <Link
                    to={bucket.to}
                    className="font-serif text-2xl font-normal text-[#171717] hover:text-[#A6864C] inline-flex items-center gap-1.5"
                  >
                    {bucket.group}
                    <ArrowRight className="w-4 h-4 text-[#A6864C]" />
                  </Link>
                  <p className="mt-2 text-xs text-[#5C5C5C] leading-relaxed">{bucket.desc}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {bucket.items.map((item) => (
                      <Link
                        key={item}
                        to={`/properties?category=${encodeURIComponent(item)}`}
                        className="px-2.5 py-1 bg-[#F8F6F1] border border-[#E9E7E2] text-[11px] text-[#3A3A3A] hover:border-[#171717] transition-colors"
                      >
                        {item}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8C. HOME LOAN CALCULATOR & PROPERTY COMPARISON */}
      <section className="bg-[#F8F6F1] border-y border-[#E9E7E2] py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <EMICalculator propertyPriceInr={15000000} city="Indore" editablePrice />

          <div className="bg-[#171717] text-[#F8F6F1] border border-[#C6A66B]/30 p-7 sm:p-9 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A66B] inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                Side-by-Side Due Diligence
              </p>
              <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-normal">
                Compare Properties Before You Decide
              </h3>
              <p className="mt-2 text-sm text-[#F8F6F1]/75 leading-relaxed">
                Evaluate carpet area, price per sq. ft., monthly lease terms, possession timeline, RERA status, and amenities across shortlisted residential, commercial, and industrial assets.
              </p>
            </div>
            <Link
              to="/compare"
              className="px-6 py-3.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#d5b77d] transition-colors inline-flex items-center gap-2 shrink-0"
            >
              <Scale className="w-4 h-4" />
              Open Property Comparison
            </Link>
          </div>
        </div>
      </section>

      {/* 9. ABOUT AURELIA ESTATES & ACCURACY STANDARD */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Institutional Integrity
            </p>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-normal leading-tight">
              {siteContent.aboutHeading || 'About AURELIA ESTATES'}
            </h2>
            <p className="mt-5 text-sm sm:text-base text-[#525252] leading-relaxed">
              {siteContent.aboutBody ||
                'AURELIA ESTATES was established to bring institutional transparency to Indian residential, commercial, and investment real estate. From Grade-A corporate parks in Indore’s Vijay Nagar and Mumbai’s BKC to private luxury villa enclaves across Bengaluru and Pune, every asset is catalogued with verified source attribution and transparent pricing.'}
            </p>
            <Link
              to="/about"
              className="mt-7 inline-flex items-center gap-2 px-6 py-3 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a] transition-colors"
            >
              Our Advisory Practice <ArrowRight className="w-4 h-4 text-[#C6A66B]" />
            </Link>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-[#E9E7E2] p-6">
              <ShieldCheck className="w-6 h-6 text-[#A6864C]" />
              <h3 className="mt-4 font-serif text-xl">Source & Verification Audit</h3>
              <p className="mt-2 text-xs text-[#5C5C5C] leading-relaxed">
                Every record discloses its public reference source, verification status, and last audit date — never fabricating prices or RERA codes.
              </p>
            </div>
            <div className="bg-white border border-[#E9E7E2] p-6">
              <Building2 className="w-6 h-6 text-[#A6864C]" />
              <h3 className="mt-4 font-serif text-xl">Separated Sale & Rent Scales</h3>
              <p className="mt-2 text-xs text-[#5C5C5C] leading-relaxed">
                Purchase valuations up to ₹100 Crore are strictly isolated from monthly leases (₹25,000+/mo) and itemized security deposits.
              </p>
            </div>
            <div className="bg-white border border-[#E9E7E2] p-6">
              <CheckCircle2 className="w-6 h-6 text-[#A6864C]" />
              <h3 className="mt-4 font-serif text-xl">Authentic Visual Discipline</h3>
              <p className="mt-2 text-xs text-[#5C5C5C] leading-relaxed">
                Real buildings display architectural specification plates until owner-verified photography is uploaded by our advisory team.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MEET OUR DIRECTOR SECTION — ARUN KHANDELWAL */}
      <MeetDirectorSection tone="light" />

      {/* 9B. VERIFIED REAL ESTATE BROKERS OVERVIEW */}
      <section className="bg-[#171717] text-[#F8F6F1] py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-white/10">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B]">
                RERA-Registered Indian Brokerages & IPC Desks
              </p>
              <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
                Real Estate Brokers Overview
              </h2>
              <p className="mt-2 text-sm text-[#F8F6F1]/70 max-w-2xl">
                Every property mandate is backed by verifiable Indian real estate brokerages and institutional advisory desks with transparent RERA oversight, office addresses, and deal history.
              </p>
            </div>
            <Link
              to="/brokers"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#C6A66B] hover:underline shrink-0"
            >
              View All {agents.length} Brokers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {agents.slice(0, 6).map((broker) => {
              const brokerCount = activeProperties.filter((p) => p.agentId === broker.id).length;
              return (
                <div
                  key={broker.id}
                  className="border border-white/15 bg-[#1F1F1F] p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#C6A66B]">
                        {broker.brokerType || 'RERA Advisory'}
                      </span>
                      {broker.rating && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-[#F8F6F1]">
                          <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" />
                          {broker.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-serif text-xl font-normal text-[#F8F6F1]">
                      {broker.brokerageFirm || broker.name}
                    </h3>
                    <p className="text-xs text-[#F8F6F1]/70 mt-0.5">{broker.title}</p>
                    <p className="mt-3 text-xs text-[#F8F6F1]/80 leading-relaxed line-clamp-2">
                      {broker.specialty}
                    </p>
                    {broker.reraNumber && (
                      <p className="mt-2.5 text-[11px] font-mono text-emerald-300/90 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{broker.reraNumber}</span>
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(broker.citiesCovered && broker.citiesCovered.length > 0
                        ? broker.citiesCovered.slice(0, 4)
                        : [broker.city]
                      ).map((c) => (
                        <span
                          key={c}
                          className="px-2 py-0.5 border border-white/15 text-[10px] text-[#F8F6F1]/80"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                    <div className="font-mono text-[11px] text-[#F8F6F1]/70 tabular-nums">
                      <Briefcase className="w-3 h-3 inline mr-1 text-[#C6A66B]" />
                      {broker.experienceYears} yrs · {brokerCount}{' '}
                      {brokerCount === 1 ? 'listing' : 'listings'}
                    </div>
                    <div className="flex items-center gap-3">
                      <Link
                        to={`/properties?broker=${encodeURIComponent(broker.id)}`}
                        className="text-[#C6A66B] hover:underline font-medium"
                      >
                        Listings
                      </Link>
                      <Link
                        to="/brokers"
                        className="text-[#F8F6F1] hover:text-[#C6A66B] inline-flex items-center gap-1"
                      >
                        Overview <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. PROMOTIONAL OFFERS, CMS TESTIMONIALS & FAQS (Shown strictly when authored in CMS) */}
      {(siteContent.promotionalOffers || []).some((o) => o.active) && (
        <section className="bg-[#F8F6F1] border-y border-[#E9E7E2] py-16">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Direct Advisory Privileges
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal">
              Current Client Offers &amp; Developer Mandates
            </h2>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {(siteContent.promotionalOffers || [])
                .filter((o) => o.active)
                .map((offer) => (
                  <div key={offer.id} className="bg-white border border-[#C6A66B]/50 p-6 space-y-2">
                    <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#A6864C]">
                      {offer.badgeText || 'Advisory Offer'}
                    </span>
                    <h3 className="font-serif text-xl text-[#171717]">{offer.title}</h3>
                    <p className="text-xs text-[#525252] leading-relaxed">{offer.subtitle}</p>
                    {offer.validUntil && (
                      <p className="text-[11px] font-mono text-[#737373] pt-2">
                        Valid until {offer.validUntil}
                      </p>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </section>
      )}

      {(siteContent.testimonials || []).some((t) => t.active !== false) && (
        <section className="bg-white border-y border-[#E9E7E2] py-20">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Verified Client Perspectives
            </p>
            <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-normal">
              Client Testimonials
            </h2>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-7">
              {(siteContent.testimonials || [])
                .filter((t) => t.active !== false)
                .map((t) => (
                  <blockquote
                    key={t.id}
                    className="bg-[#F8F6F1] border border-[#E9E7E2] p-7 flex flex-col justify-between"
                  >
                    <p className="font-serif text-lg leading-relaxed text-[#171717]">
                      “{t.quote}”
                    </p>
                    <footer className="mt-6 pt-4 border-t border-[#E9E7E2]">
                      <p className="text-sm font-semibold text-[#171717]">{t.clientName}</p>
                      <p className="text-xs text-[#5C5C5C] mt-0.5">
                        {t.clientRole ? `${t.clientRole} · ` : ''}{t.city}
                      </p>
                    </footer>
                  </blockquote>
                ))}
            </div>
          </div>
        </section>
      )}

      {(siteContent.faqs || []).length > 0 && (
        <section className="bg-white border-b border-[#E9E7E2] py-16">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
              Advisory Clarity
            </p>
            <h2 className="mt-2 font-serif text-3xl font-normal">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {(siteContent.faqs || []).map((faq) => (
                <div key={faq.id} className="bg-[#F8F6F1] border border-[#E9E7E2] p-6 space-y-2">
                  <h3 className="font-serif text-lg text-[#171717]">{faq.question}</h3>
                  <p className="text-xs text-[#525252] leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 11. OFFICIAL CONTACT & ENQUIRY CTA */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20 space-y-6">
        <div className="bg-[#171717] text-[#F8F6F1] border border-[#C6A66B]/30 p-10 lg:p-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.24em] text-[#C6A66B]">
              {OFFICIAL_DIRECTOR.name} · {OFFICIAL_DIRECTOR.role}
            </p>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-normal">
              Looking to Acquire, Lease, or List an Exceptional Asset?
            </h2>
            <p className="mt-3 text-sm text-[#F8F6F1]/75 leading-relaxed">
              Connect directly with our Owner &amp; Director on{' '}
              <a
                href={OFFICIAL_DIRECTOR.phoneTel}
                className="font-mono font-semibold text-[#C6A66B] tabular-nums hover:underline"
              >
                {OFFICIAL_DIRECTOR.phoneDisplay}
              </a>{' '}
              for Indore, Mumbai, Delhi NCR, Pune, Bengaluru, Hyderabad, Ahmedabad, Surat, Kolkata, Goa, Chandigarh, and all Indian real estate categories.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <a
              href={OFFICIAL_DIRECTOR.phoneTel}
              className="px-6 py-3.5 bg-[#F8F6F1] text-[#171717] text-sm font-semibold hover:bg-white transition-colors inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4 text-[#A6864C]" />
              Call {OFFICIAL_DIRECTOR.phoneDisplay}
            </a>
            <a
              href={buildDirectorWhatsAppHref(
                `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I would like confidential assistance regarding a property on ${OFFICIAL_DIRECTOR.companyName}.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 bg-[#C6A66B] text-[#171717] text-sm font-semibold hover:bg-[#d4b67d] transition-colors inline-flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Now
            </a>
            <Link
              to="/sell"
              className="px-6 py-3.5 border border-[#F8F6F1]/35 text-[#F8F6F1] text-sm font-medium hover:border-[#C6A66B] hover:text-[#C6A66B] transition-colors"
            >
              List Your Property
            </Link>
          </div>
        </div>

        <NationwideDirectorStrip contextLabel="All Property Categories Nationwide" compact />
      </section>
    </main>
  );
};
