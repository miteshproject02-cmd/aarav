import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus, Scale, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPropertyPricing, formatSqFt } from '../lib/format';

export const ComparePage: React.FC = () => {
  const { publicProperties, cities, compareList, toggleCompare, clearCompare } = useApp();
  const [selectedAddId, setSelectedAddId] = useState('');

  const comparedProperties = useMemo(
    () =>
      compareList
        .map((id) => publicProperties.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [compareList, publicProperties]
  );

  const availableToAdd = useMemo(
    () =>
      publicProperties.filter(
        (p) => !compareList.includes(p.id) && p.verificationStatus !== 'Expired'
      ),
    [publicProperties, compareList]
  );

  const handleAdd = () => {
    if (!selectedAddId) return;
    toggleCompare(selectedAddId);
    setSelectedAddId('');
  };

  const rows = [
    {
      label: 'Transaction Mode',
      render: (p: (typeof comparedProperties)[number]) =>
        p.listingType === 'buy' ? 'For Sale' : 'For Rent / Lease',
    },
    {
      label: 'Price / Monthly Rent',
      render: (p: (typeof comparedProperties)[number]) => {
        const pr = formatPropertyPricing(p);
        return (
          <div>
            <p className="font-semibold tabular-nums text-[#171717]">{pr.primary}</p>
            {pr.secondary && (
              <p className="text-[11px] font-mono text-[#5C5C5C] mt-0.5">{pr.secondary}</p>
            )}
          </div>
        );
      },
    },
    {
      label: 'City & Locality',
      render: (p: (typeof comparedProperties)[number]) =>
        `${p.locality}, ${p.city}${p.pinCode ? ` (${p.pinCode})` : ''}`,
    },
    {
      label: 'Building / Project',
      render: (p: (typeof comparedProperties)[number]) =>
        p.buildingName || p.projectName || 'Not disclosed',
    },
    {
      label: 'Developer',
      render: (p: (typeof comparedProperties)[number]) =>
        p.developerName || 'Not disclosed',
    },
    {
      label: 'Segment & Category',
      render: (p: (typeof comparedProperties)[number]) =>
        `${p.categoryGroup || 'Real Estate'} · ${p.category}`,
    },
    {
      label: 'Carpet / Built-Up Area',
      render: (p: (typeof comparedProperties)[number]) =>
        `${formatSqFt(p.carpetAreaSqFt)} / ${formatSqFt(p.builtUpAreaSqFt || p.areaSqFt)}`,
    },
    {
      label: 'Configuration',
      render: (p: (typeof comparedProperties)[number]) =>
        p.bedrooms > 0 ? `${p.bedrooms} BHK · ${p.bathrooms} Bath` : p.floorInfo,
    },
    {
      label: 'Furnishing',
      render: (p: (typeof comparedProperties)[number]) => p.furnishing || 'Not Disclosed',
    },
    {
      label: 'Possession',
      render: (p: (typeof comparedProperties)[number]) =>
        p.possessionStatus || 'Not Disclosed',
    },
    {
      label: 'RERA Number',
      render: (p: (typeof comparedProperties)[number]) => p.reraNumber || 'Not disclosed',
    },
    {
      label: 'Verification & Audit',
      render: (p: (typeof comparedProperties)[number]) =>
        `${p.verificationStatus || 'Pending'} (${p.lastCheckedDate || '2026-12-01'})`,
    },
  ];

  return (
    <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E9E7E2]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C]">
            Decision Matrix
          </p>
          <h1 className="mt-2 font-serif text-4xl sm:text-5xl font-normal">
            Side-by-Side Property Comparison
          </h1>
          <p className="mt-2 text-sm text-[#5C5C5C]">
            Evaluate up to 4 properties across total purchase valuation, monthly lease terms, carpet area, developer, and verification status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {compareList.length < 4 && (
            <div className="flex items-center gap-2">
              <select
                value={selectedAddId}
                onChange={(e) => setSelectedAddId(e.target.value)}
                className="px-3 py-2 bg-white border border-[#E9E7E2] text-xs max-w-[260px]"
              >
                <option value="">Add property to compare...</option>
                {availableToAdd.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.city} — {p.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAdd}
                disabled={!selectedAddId}
                className="px-3.5 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium disabled:opacity-40 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5 text-[#C6A66B]" />
                Add
              </button>
            </div>
          )}
          {comparedProperties.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="px-3.5 py-2 border border-[#E9E7E2] bg-white text-xs text-red-700 hover:border-red-700 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          )}
        </div>
      </div>

      {comparedProperties.length === 0 ? (
        <div className="mt-12 bg-white border border-[#E9E7E2] p-14 text-center">
          <Scale className="w-8 h-8 text-[#C6A66B] mx-auto" />
          <h2 className="mt-4 font-serif text-3xl font-normal">
            No Properties Selected Yet
          </h2>
          <p className="mt-2 text-sm text-[#5C5C5C] max-w-md mx-auto">
            Click the Compare icon on any property card across our {cities.length} city markets, or add properties directly from the selector above.
          </p>
          <Link
            to="/properties"
            className="mt-6 inline-block px-6 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em]"
          >
            Browse Properties
          </Link>
        </div>
      ) : (
        <div className="mt-10 overflow-x-auto bg-white border border-[#E9E7E2]">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E9E7E2] bg-[#F8F6F1]">
                <th className="p-5 w-56 text-[11px] uppercase tracking-[0.18em] text-[#A6864C] font-semibold align-top">
                  Attribute
                </th>
                {comparedProperties.map((p) => (
                  <th key={p.id} className="p-5 border-l border-[#E9E7E2] align-top">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/property/${p.id}`}
                        className="font-serif text-xl font-normal text-[#171717] hover:text-[#A6864C] leading-snug"
                      >
                        {p.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleCompare(p.id)}
                        aria-label={`Remove ${p.title} from comparison`}
                        className="p-1 text-[#737373] hover:text-red-700 shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <Link
                      to={`/property/${p.id}`}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#A6864C] hover:underline"
                    >
                      Open Details <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E9E7E2] text-sm">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-[#F8F6F1]/50">
                  <td className="p-4 px-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#5C5C5C] bg-[#F8F6F1]/60">
                    {row.label}
                  </td>
                  {comparedProperties.map((p) => (
                    <td key={p.id} className="p-4 px-5 border-l border-[#E9E7E2] text-[#171717]">
                      {row.render(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
};
