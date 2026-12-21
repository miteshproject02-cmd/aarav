import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Briefcase, Building2, MapPin, ShieldCheck, Star } from 'lucide-react';
import { LANDMARK_PROJECTS } from '../data/sampleData';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import { NationwideDirectorStrip } from '../components/NationwideDirectorStrip';
import {
  citiesMatchStrictly,
  isClosedOrUnavailableStatus,
  normalizeVerificationStatus,
} from '../lib/format';

export const CityMarketPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { publicProperties, cities, directoryEntities, agents } = useApp();

  const cityMarket = useMemo(
    () => cities.find((c) => c.slug === slug) || cities[0],
    [cities, slug]
  );

  const [modeFilter, setModeFilter] = useState<'all' | 'buy' | 'rent'>('all');
  const [selectedLocality, setSelectedLocality] = useState<string>('');
  const [groupFilter, setGroupFilter] = useState<'all' | 'Residential' | 'Commercial' | 'Investment'>('all');

  useEffect(() => {
    setModeFilter('all');
    setSelectedLocality('');
    setGroupFilter('all');
  }, [slug]);

  const allCityProperties = useMemo(() => {
    return publicProperties.filter((p) => {
      if (isClosedOrUnavailableStatus(p.verificationStatus)) return false;
      return citiesMatchStrictly(cityMarket.name, p.city, p.citySlug);
    });
  }, [publicProperties, cityMarket]);

  const cityProperties = useMemo(() => {
    return allCityProperties.filter((p) => {
      if (modeFilter !== 'all' && p.listingType !== modeFilter) return false;
      if (groupFilter !== 'all' && p.categoryGroup !== groupFilter) return false;
      if (
        selectedLocality &&
        !p.locality.toLowerCase().includes(selectedLocality.toLowerCase()) &&
        !p.address.toLowerCase().includes(selectedLocality.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [allCityProperties, modeFilter, groupFilter, selectedLocality]);

  const cityProjects = useMemo(
    () => LANDMARK_PROJECTS.filter((pr) => pr.citySlug === cityMarket.slug),
    [cityMarket.slug]
  );

  const cityBrokers = useMemo(() => {
    const target = cityMarket.name.toLowerCase();
    return agents.filter((a) => {
      if (a.city.toLowerCase() === target) return true;
      if (
        (a.citiesCovered || []).some(
          (c) =>
            c.toLowerCase().includes(target) ||
            (target === 'delhi ncr' && (c.toLowerCase().includes('gurugram') || c.toLowerCase().includes('noida') || c.toLowerCase().includes('delhi')))
        )
      ) {
        return true;
      }
      return false;
    });
  }, [agents, cityMarket.name]);

  const adminCityEntities = useMemo(
    () =>
      directoryEntities.filter(
        (e) =>
          e.citySlug === cityMarket.slug ||
          e.city.toLowerCase() === cityMarket.name.toLowerCase()
      ),
    [directoryEntities, cityMarket]
  );

  return (
    <main className="pb-20">
      {/* City Market Hero Header */}
      <section className="bg-[#171717] text-[#F8F6F1] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-[#C6A66B] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All {cities.length} Indian Markets
          </Link>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
            <div className="lg:col-span-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#C6A66B]">
                {cityMarket.state} · {cityMarket.region}
              </p>
              <h1 className="mt-3 font-serif text-4xl sm:text-5xl lg:text-6xl font-normal">
                {cityMarket.name} Real Estate
              </h1>
              <p className="mt-4 text-base text-[#F8F6F1]/80 leading-relaxed max-w-2xl">
                {cityMarket.overview}
              </p>
            </div>

            <div className="lg:col-span-4 border border-white/15 bg-white/5 p-6 space-y-3">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#C6A66B]">
                Market Snapshot
              </p>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-mono text-2xl tabular-nums text-[#F8F6F1]">
                    {cityProperties.length}
                  </p>
                  <p className="text-xs text-[#F8F6F1]/65">Active References</p>
                </div>
                <div>
                  <p className="font-mono text-2xl tabular-nums text-[#F8F6F1]">
                    {cityMarket.localities.length}
                  </p>
                  <p className="text-xs text-[#F8F6F1]/65">Key Localities</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Localities & Micro-Markets Bar */}
      <section className="bg-white border-b border-[#E9E7E2]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] uppercase tracking-[0.18em] text-[#A6864C] mr-2">
                Localities:
              </span>
              <button
                type="button"
                onClick={() => setSelectedLocality('')}
                className={`px-3 py-1.5 text-xs border transition-colors ${
                  selectedLocality === ''
                    ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                    : 'bg-[#F8F6F1] text-[#171717] border-[#E9E7E2] hover:border-[#171717]'
                }`}
              >
                All {cityMarket.name}
              </button>
              {cityMarket.localities.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() =>
                    setSelectedLocality((prev) => (prev === loc ? '' : loc))
                  }
                  className={`px-3 py-1.5 text-xs border transition-colors ${
                    selectedLocality === loc
                      ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                      : 'bg-white text-[#525252] border-[#E9E7E2] hover:border-[#171717] hover:text-[#171717]'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 space-y-16">
        <NationwideDirectorStrip contextLabel={`${cityMarket.name} Properties`} compact />

        {/* Commercial Hubs & Residential Landmarks Directory */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E9E7E2] p-6">
            <div className="flex items-center gap-2 text-[#A6864C]">
              <Building2 className="w-4 h-4" />
              <p className="text-[11px] uppercase tracking-[0.2em]">
                Grade-A Commercial Hubs
              </p>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#171717]">
              {cityMarket.commercialHubs.map((hub) => (
                <li
                  key={hub}
                  className="flex items-center justify-between py-2 border-b border-[#E9E7E2] last:border-none"
                >
                  <span className="font-medium">{hub}</span>
                  <Link
                    to={`/properties?q=${encodeURIComponent(hub)}`}
                    className="text-xs text-[#A6864C] hover:underline"
                  >
                    Search
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white border border-[#E9E7E2] p-6">
            <div className="flex items-center gap-2 text-[#A6864C]">
              <MapPin className="w-4 h-4" />
              <p className="text-[11px] uppercase tracking-[0.2em]">
                Notable Residential Landmarks
              </p>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-[#171717]">
              {cityMarket.residentialLandmarks.map((res) => (
                <li
                  key={res}
                  className="flex items-center justify-between py-2 border-b border-[#E9E7E2] last:border-none"
                >
                  <span className="font-medium">{res}</span>
                  <Link
                    to={`/properties?q=${encodeURIComponent(res)}`}
                    className="text-xs text-[#A6864C] hover:underline"
                  >
                    Search
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Listings Section with Buy/Rent & Segment Controls */}
        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E9E7E2]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                {selectedLocality || cityMarket.name} Inventory
              </p>
              <h2 className="mt-1.5 font-serif text-3xl font-normal">
                Available References & Verified Listings
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'buy', 'rent'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`px-3.5 py-2 text-xs font-medium border transition-colors ${
                    modeFilter === m
                      ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                      : 'bg-white text-[#171717] border-[#E9E7E2] hover:border-[#171717]'
                  }`}
                >
                  {m === 'all' ? 'All Modes' : m === 'buy' ? 'For Sale' : 'For Rent'}
                </button>
              ))}
              {(['all', 'Residential', 'Commercial', 'Investment'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGroupFilter(g)}
                  className={`px-3.5 py-2 text-xs font-medium border transition-colors ${
                    groupFilter === g
                      ? 'bg-[#C6A66B] text-[#171717] border-[#C6A66B]'
                      : 'bg-white text-[#525252] border-[#E9E7E2] hover:border-[#171717]'
                  }`}
                >
                  {g === 'all' ? 'All Segments' : g}
                </button>
              ))}
            </div>
          </div>

          {cityProperties.length === 0 ? (
            allCityProperties.length > 0 ? (
              <div className="mt-8 space-y-6">
                <div className="bg-white border border-[#E9E7E2] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                      Related Properties in {cityMarket.name} ({allCityProperties.length})
                    </p>
                    <p className="mt-1 text-sm text-[#525252]">
                      Showing available {cityMarket.name} properties related to your selection.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLocality('');
                        setModeFilter('all');
                        setGroupFilter('all');
                      }}
                      className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium whitespace-nowrap"
                    >
                      Reset Filters
                    </button>
                    <Link
                      to="/contact"
                      className="px-4 py-2 border border-[#171717] text-[#171717] text-xs font-medium whitespace-nowrap"
                    >
                      Request Mandate
                    </Link>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {allCityProperties.slice(0, 6).map((p) => (
                    <PropertyCard key={p.id} property={p} />
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-8 bg-white border border-[#E9E7E2] p-12 text-center">
                <p className="font-serif text-2xl text-[#171717]">
                  Off-Market Advisory Available in {cityMarket.name}
                </p>
                <p className="mt-2 text-sm text-[#5C5C5C]">
                  Contact our {cityMarket.name} advisory desk for private and upcoming listings.
                </p>
                <div className="mt-6 flex items-center justify-center gap-3">
                  <Link
                    to="/contact"
                    className="px-5 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
                  >
                    Request Mandate
                  </Link>
                </div>
              </div>
            )
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {cityProperties.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          )}
        </section>

        {/* Admin-managed Directory Entities for this City */}
        {adminCityEntities.length > 0 && (
          <section>
            <h2 className="font-serif text-2xl mb-5">
              Registered Buildings & Developers in {cityMarket.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {adminCityEntities.map((ent) => (
                <div key={ent.id} className="bg-white border border-[#E9E7E2] p-5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#A6864C]">
                    {ent.entityType} · {ent.status}
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl">{ent.name}</h3>
                  {ent.address && <p className="mt-1 text-xs text-[#5C5C5C]">{ent.address}</p>}
                  {ent.summary && <p className="mt-2 text-xs text-[#525252]">{ent.summary}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Featured Projects in City */}
        {cityProjects.length > 0 && (
          <section>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
              Landmark Developments
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-normal mb-6">
              Highlighted Projects in {cityMarket.name}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {cityProjects.map((proj) => (
                <div key={proj.id} className="bg-white border border-[#E9E7E2] p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[11px] text-[#A6864C] uppercase tracking-[0.16em]">
                      {proj.projectCategoryLabel || proj.developer} · {proj.status}
                    </p>
                    <span className="px-2 py-0.5 bg-[#F8F6F1] border border-[#E9E7E2] font-mono text-[10px] text-[#5C5C5C]">
                      {normalizeVerificationStatus(proj.verificationStatus)}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-2xl">{proj.name}</h3>
                  <p className="mt-1 text-xs text-[#5C5C5C]">{proj.address}</p>
                  <p className="mt-3 text-sm text-[#525252] leading-relaxed">{proj.summary}</p>
                  <p className="mt-4 font-mono text-xs text-[#171717]">
                    {proj.priceNote}
                    {proj.reraNumber ? ` · RERA: ${proj.reraNumber}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Real Estate Brokers Operating in this City */}
        {cityBrokers.length > 0 && (
          <section>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
                  RERA-Registered Broker Overview
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-normal">
                  Real Brokers Operating in {cityMarket.name}
                </h2>
              </div>
              <Link
                to="/brokers"
                className="text-xs font-medium text-[#A6864C] hover:underline inline-flex items-center gap-1"
              >
                Explore All Real Brokers <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cityBrokers.map((broker) => (
                <div
                  key={broker.id}
                  className="bg-white border border-[#E9E7E2] p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A6864C]">
                        {broker.brokerType || 'RERA Advisory'}
                      </span>
                      {broker.rating && (
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-[#171717]">
                          <Star className="w-3.5 h-3.5 text-[#C6A66B] fill-[#C6A66B]" />
                          {broker.rating.toFixed(1)}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 font-serif text-xl text-[#171717]">
                      {broker.brokerageFirm || broker.name}
                    </h3>
                    <p className="text-xs text-[#5C5C5C] mt-0.5">{broker.title}</p>
                    <p className="mt-2.5 text-xs text-[#525252] leading-relaxed">
                      {broker.specialty}
                    </p>
                    {broker.reraNumber && (
                      <p className="mt-2 text-[11px] font-mono text-emerald-700 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{broker.reraNumber}</span>
                      </p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[#E9E7E2] flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-[11px] text-[#5C5C5C]">
                      <Briefcase className="w-3 h-3 inline mr-1 text-[#A6864C]" />
                      {broker.experienceYears} yrs · {broker.dealsClosed ? `${broker.dealsClosed.toLocaleString('en-IN')}+ deals` : broker.city}
                    </span>
                    <Link
                      to={`/properties?broker=${encodeURIComponent(broker.id)}`}
                      className="text-[#A6864C] font-medium hover:underline"
                    >
                      View Listings →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* City Market Map */}
        <section>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C]">
            Geographic Context
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-normal mb-5">
            {cityMarket.name} Metropolitan Corridor
          </h2>
          <PropertyMap
            lat={cityMarket.lat}
            lng={cityMarket.lng}
            title={`${cityMarket.name} Real Estate Hub`}
            address={`${cityMarket.name}, ${cityMarket.state}, India`}
            city={cityMarket.name}
            coordinatesVerified={false}
            zoom={12}
          />
        </section>

        {/* Switch to Other Indian Cities */}
        <section className="pt-8 border-t border-[#E9E7E2]">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C] mb-4">
            Explore Other Indian Markets
          </p>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <Link
                key={c.slug}
                to={`/city/${c.slug}`}
                className={`px-3.5 py-2 text-xs font-medium border transition-colors inline-flex items-center gap-1.5 ${
                  c.slug === cityMarket.slug
                    ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                    : 'bg-white text-[#171717] border-[#E9E7E2] hover:border-[#C6A66B]'
                }`}
              >
                <span>{c.name}</span>
                {c.slug !== cityMarket.slug && <ArrowRight className="w-3 h-3 text-[#A6864C]" />}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};
