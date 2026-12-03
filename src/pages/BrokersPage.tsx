import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITY_MARKETS } from '../data/sampleData';
import {
  buildWhatsAppHref,
  formatINR,
  formatPropertyPricing,
  getInitials,
} from '../lib/format';
import { AgentProfile } from '../types';

export const BrokersPage: React.FC = () => {
  const { agents, properties, isAdmin } = useApp();

  const [queryText, setQueryText] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const activeProperties = useMemo(
    () => properties.filter((p) => p.verificationStatus !== 'Expired'),
    [properties]
  );

  const brokerTypes = useMemo(() => {
    const set = new Set<string>();
    for (const a of agents) {
      if (a.brokerType) set.add(a.brokerType);
    }
    return Array.from(set).sort();
  }, [agents]);

  const propertiesByBroker = useMemo(() => {
    const map = new Map<string, typeof activeProperties>();
    for (const p of activeProperties) {
      const list = map.get(p.agentId) || [];
      list.push(p);
      map.set(p.agentId, list);
    }
    return map;
  }, [activeProperties]);

  const filteredBrokers = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const targetCity = cityFilter.trim().toLowerCase();

    return agents.filter((broker: AgentProfile) => {
      if (typeFilter && (broker.brokerType || '') !== typeFilter) return false;

      if (targetCity) {
        const covered = (broker.citiesCovered || []).map((c) => c.toLowerCase());
        const matchesDirect =
          broker.city.toLowerCase() === targetCity ||
          covered.some((c) => c.includes(targetCity));
        const matchesNcr =
          targetCity === 'delhi ncr' &&
          (broker.city.toLowerCase().includes('delhi') ||
            broker.city.toLowerCase().includes('gurugram') ||
            broker.city.toLowerCase().includes('noida') ||
            covered.some(
              (c) => c.includes('delhi') || c.includes('gurugram') || c.includes('noida')
            ));
        if (!matchesDirect && !matchesNcr) return false;
      }

      if (q) {
        const haystack = [
          broker.name,
          broker.brokerageFirm || '',
          broker.title,
          broker.brokerType || '',
          broker.city,
          ...(broker.citiesCovered || []),
          broker.reraNumber || '',
          broker.officeAddress || '',
          broker.specialty || '',
          broker.bio || '',
        ]
          .join(' ')
          .toLowerCase();
        const tokens = q.split(/\s+/).filter(Boolean);
        if (!tokens.every((t) => haystack.includes(t))) return false;
      }

      return true;
    });
  }, [agents, queryText, cityFilter, typeFilter]);

  const handleReset = () => {
    setQueryText('');
    setCityFilter('');
    setTypeFilter('');
  };

  return (
    <main className="pb-20">
      {/* Dark Architectural Hero */}
      <section className="bg-[#171717] text-[#F8F6F1] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#C6A66B]">
                RERA-Registered Indian Brokerages & Institutional IPC Desks
              </p>
              <h1 className="mt-3 font-serif text-4xl sm:text-5xl font-normal">
                Real Estate Brokers Overview
              </h1>
              <p className="mt-4 text-base text-[#F8F6F1]/80 leading-relaxed max-w-2xl">
                Review verified Indian real estate brokerages, RERA registration details, regional office headquarters, closed transaction track records, and active property mandates across all 12 cities.
              </p>
            </div>

            <div className="lg:col-span-4 border border-white/15 bg-white/5 p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <p className="font-mono text-2xl tabular-nums text-[#C6A66B]">{agents.length}</p>
                  <p className="text-[11px] text-[#F8F6F1]/70">Real Brokers</p>
                </div>
                <div>
                  <p className="font-mono text-2xl tabular-nums text-[#F8F6F1]">12</p>
                  <p className="text-[11px] text-[#F8F6F1]/70">Indian Cities</p>
                </div>
                <div>
                  <p className="font-mono text-2xl tabular-nums text-[#F8F6F1]">
                    {activeProperties.length}
                  </p>
                  <p className="text-[11px] text-[#F8F6F1]/70">Mandates</p>
                </div>
              </div>
              <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2">
                {isAdmin ? (
                  <Link
                    to="/admin"
                    className="w-full py-2.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] text-center hover:bg-[#d5b87e]"
                  >
                    + Add New Real Broker in Admin
                  </Link>
                ) : (
                  <Link
                    to="/requirements"
                    className="w-full py-2.5 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.14em] text-center hover:bg-[#d5b87e]"
                  >
                    Connect With a Regional Broker
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Filter Panel */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-10">
        <section className="bg-white border border-[#E9E7E2] p-5 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5">
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                Search Brokerage, RERA Number, City or Specialty
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[#737373] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="ANAROCK, JLL, CBRE, Knight Frank, Square Yards, Indore..."
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                City Coverage
              </label>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">All 12 Indian Cities</option>
                {CITY_MARKETS.map((c) => (
                  <option key={c.slug} value={c.name}>
                    {c.name}, {c.state}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#5C5C5C] mb-1.5">
                Broker Category
              </label>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="w-full px-3 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm focus:outline-none focus:border-[#171717]"
              >
                <option value="">All Brokerage Types</option>
                {brokerTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-1 flex justify-end">
              <button
                type="button"
                onClick={handleReset}
                className="w-full py-2.5 px-3 border border-[#E9E7E2] text-xs font-medium text-[#525252] hover:border-[#171717] hover:text-[#171717] inline-flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#E9E7E2] flex items-center justify-between text-xs text-[#5C5C5C]">
            <span className="font-mono tabular-nums">
              Showing {filteredBrokers.length} of {agents.length} verified real estate brokerages
            </span>
            <Link to="/properties" className="text-[#A6864C] hover:underline font-medium">
              Browse Full Property Inventory →
            </Link>
          </div>
        </section>

        {/* Broker Cards */}
        {filteredBrokers.length === 0 ? (
          <div className="mt-10 bg-white border border-[#E9E7E2] p-12 text-center space-y-3">
            <p className="font-serif text-2xl text-[#171717]">No Matching Brokers Found</p>
            <p className="text-sm text-[#5C5C5C]">
              Try clearing your city or brokerage type filter to view all pan-India desks.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="px-5 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-7">
            {filteredBrokers.map((broker) => {
              const managed = propertiesByBroker.get(broker.id) || [];
              const isExpanded = expandedId === broker.id;
              const safeWebsite =
                broker.website &&
                (broker.website.startsWith('https://') || broker.website.startsWith('http://'))
                  ? broker.website
                  : null;

              return (
                <article
                  key={broker.id}
                  className="bg-white border border-[#E9E7E2] flex flex-col justify-between"
                >
                  <div className="p-6 sm:p-7 space-y-5">
                    {/* Top Header */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-12 h-12 bg-[#171717] text-[#C6A66B] font-serif text-lg flex items-center justify-center shrink-0">
                          {getInitials(broker.brokerageFirm || broker.name)}
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block font-mono text-[10px] uppercase tracking-[0.16em] text-[#A6864C]">
                            {broker.brokerType || 'RERA Advisory'}
                          </span>
                          <h2 className="mt-0.5 font-serif text-2xl font-normal text-[#171717] leading-snug">
                            {broker.brokerageFirm || broker.name}
                          </h2>
                          <p className="text-xs text-[#5C5C5C] mt-0.5">
                            {broker.name !== (broker.brokerageFirm || '')
                              ? `${broker.name} · ${broker.title}`
                              : broker.title}
                          </p>
                        </div>
                      </div>

                      {typeof broker.rating === 'number' && broker.rating > 0 && (
                        <div className="px-2.5 py-1 bg-[#F8F6F1] border border-[#E9E7E2] text-xs font-mono tabular-nums inline-flex items-center gap-1 shrink-0">
                          <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" />
                          {broker.rating.toFixed(1)}
                        </div>
                      )}
                    </div>

                    {/* Key Metrics Row */}
                    <div className="grid grid-cols-3 gap-3 bg-[#F8F6F1] border border-[#E9E7E2] p-3.5 text-xs">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                          Experience
                        </p>
                        <p className="mt-1 font-mono font-semibold text-[#171717] tabular-nums">
                          {broker.experienceYears} Years
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                          Track Record
                        </p>
                        <p className="mt-1 font-mono font-semibold text-[#171717] tabular-nums">
                          {broker.dealsClosed
                            ? `${broker.dealsClosed.toLocaleString('en-IN')}+ Deals`
                            : 'Verified Desk'}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.14em] text-[#737373]">
                          Active Mandates
                        </p>
                        <p className="mt-1 font-mono font-semibold text-[#A6864C] tabular-nums">
                          {managed.length} {managed.length === 1 ? 'Property' : 'Properties'}
                        </p>
                      </div>
                    </div>

                    {/* RERA, HQ Office & Specialty */}
                    <div className="space-y-2.5 text-xs text-[#525252]">
                      {broker.reraNumber && (
                        <p className="flex items-start gap-2 font-mono text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2">
                          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                          <span>{broker.reraNumber}</span>
                        </p>
                      )}
                      {broker.officeAddress && (
                        <p className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#A6864C] shrink-0 mt-0.5" />
                          <span>
                            <strong className="text-[#171717]">Office HQ:</strong>{' '}
                            {broker.officeAddress}
                          </span>
                        </p>
                      )}
                      <p className="flex items-start gap-2">
                        <Briefcase className="w-3.5 h-3.5 text-[#A6864C] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-[#171717]">Specialty:</strong>{' '}
                          {broker.specialty || 'Residential & Commercial Real Estate Advisory'}
                        </span>
                      </p>
                    </div>

                    {/* Cities Covered */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#737373] mr-1">
                        Cities:
                      </span>
                      {(broker.citiesCovered && broker.citiesCovered.length > 0
                        ? broker.citiesCovered
                        : [broker.city]
                      ).map((c) => (
                        <span
                          key={c}
                          className="px-2 py-0.5 bg-[#F8F6F1] border border-[#E9E7E2] text-[11px] text-[#3A3A3A]"
                        >
                          {c}
                        </span>
                      ))}
                    </div>

                    {/* Expandable Full Broker Overview & Managed Listings */}
                    {isExpanded && (
                      <div className="pt-4 border-t border-[#E9E7E2] space-y-4">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.16em] text-[#A6864C] font-semibold">
                            Brokerage Overview
                          </p>
                          <p className="mt-1.5 text-sm text-[#3A3A3A] leading-relaxed">
                            {broker.bio ||
                              'RERA-compliant real estate advisory desk assisting buyers, investors, and corporate tenants across India.'}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-4 text-xs text-[#5C5C5C]">
                            {broker.publicEmail && (
                              <span className="inline-flex items-center gap-1.5">
                                <Mail className="w-3.5 h-3.5 text-[#A6864C]" />
                                {broker.publicEmail}
                              </span>
                            )}
                            {broker.publicPhone && (
                              <span className="inline-flex items-center gap-1.5 font-mono">
                                <Phone className="w-3.5 h-3.5 text-[#A6864C]" />
                                {broker.publicPhone}
                              </span>
                            )}
                            {broker.languages && broker.languages.length > 0 && (
                              <span>Languages: {broker.languages.join(', ')}</span>
                            )}
                          </div>
                        </div>

                        <div>
                          <p className="text-[11px] uppercase tracking-[0.16em] text-[#A6864C] font-semibold mb-2">
                            Active Properties Represented ({managed.length})
                          </p>
                          {managed.length === 0 ? (
                            <p className="text-xs text-[#5C5C5C] bg-[#F8F6F1] border border-[#E9E7E2] p-3">
                              Currently handling bespoke off-market mandates across{' '}
                              {(broker.citiesCovered || [broker.city]).join(', ')}. Contact directly for private inventory.
                            </p>
                          ) : (
                            <div className="space-y-2">
                              {managed.map((prop) => {
                                const pricing = formatPropertyPricing(prop);
                                return (
                                  <Link
                                    key={prop.id}
                                    to={`/property/${prop.id}`}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-[#F8F6F1] border border-[#E9E7E2] hover:border-[#171717] transition-colors"
                                  >
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-[#171717] truncate">
                                        {prop.title}
                                      </p>
                                      <p className="text-[11px] text-[#5C5C5C] truncate">
                                        {prop.locality}, {prop.city} · {prop.category}
                                      </p>
                                    </div>
                                    <div className="text-left sm:text-right shrink-0">
                                      <p className="font-mono text-xs font-semibold text-[#171717] tabular-nums">
                                        {pricing.primary}
                                      </p>
                                      {prop.originalPriceInr && prop.originalPriceInr > 0 && (
                                        <p className="font-mono text-[10px] text-[#737373] tabular-nums">
                                          Orig: {formatINR(prop.originalPriceInr, prop.listingType)}
                                        </p>
                                      )}
                                    </div>
                                  </Link>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Action Footer */}
                  <div className="px-6 sm:px-7 py-4 bg-[#F8F6F1] border-t border-[#E9E7E2] flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {broker.publicPhone && (
                        <a
                          href={`tel:${broker.publicPhone.replace(/\s+/g, '')}`}
                          className="px-3 py-2 bg-[#171717] text-[#F8F6F1] font-medium inline-flex items-center gap-1.5 hover:bg-[#2a2a2a]"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#C6A66B]" />
                          Call
                        </a>
                      )}
                      <a
                        href={buildWhatsAppHref(
                          broker.whatsapp || broker.publicPhone || '+919820000000',
                          `Hello ${broker.brokerageFirm || broker.name}, I found your brokerage overview on AURELIA ESTATES and would like to discuss a property mandate.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-2 bg-emerald-700 text-white font-medium inline-flex items-center gap-1.5 hover:bg-emerald-800"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp
                      </a>
                      {safeWebsite && (
                        <a
                          href={safeWebsite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 bg-white border border-[#E9E7E2] text-[#171717] font-medium inline-flex items-center gap-1 hover:border-[#171717]"
                        >
                          <Globe className="w-3.5 h-3.5 text-[#A6864C]" />
                          Website
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {managed.length > 0 && (
                        <Link
                          to={`/properties?broker=${encodeURIComponent(broker.id)}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#A6864C] hover:underline"
                        >
                          <Building2 className="w-3.5 h-3.5" />
                          Listings ({managed.length})
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedId((prev) => (prev === broker.id ? null : broker.id))}
                        className="inline-flex items-center gap-1 font-medium text-[#171717] hover:text-[#A6864C]"
                      >
                        {isExpanded ? 'Hide Overview' : 'Full Overview'}
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
};
