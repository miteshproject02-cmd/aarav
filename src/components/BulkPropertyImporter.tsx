import React, { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITY_MARKETS } from '../data/sampleData';
import { formatPropertyPricing, slugifyCity } from '../lib/format';
import { CategoryGroup, ListingType, Property, VerificationStatus } from '../types';

type ImportRecord = Omit<
  Property,
  'id' | 'createdAt' | 'updatedAt' | 'ownerUid' | 'isLocalOnly'
>;

const SAMPLE_CSV = `title,city,locality,address,pinCode,buildingName,developerName,listingType,priceInr,monthlyRentInr,securityDepositInr,categoryGroup,category,bedrooms,bathrooms,carpetAreaSqFt,builtUpAreaSqFt,furnishing,possessionStatus,reraNumber,sourceName,sourceUrl,verificationStatus
"Fortune Azure — Executive Office Suite",Indore,"Scheme No. 54, Vijay Nagar","PU-4 Commercial, Scheme No. 54, Vijay Nagar, Indore, MP 452010",452010,"Fortune Azure","Fortune Group",rent,0,78000,234000,Commercial,"Office Spaces",0,2,1050,1380,Furnished,"Ready to Move","Not disclosed","Admin Verified Sheet","https://aureliaestates.in/",Pending
"Emerald World Park — Commercial Floor",Indore,"Ring Road","Ring Road Commercial Corridor, Indore, MP 452010",452010,"Emerald World Park","Emerald Developers",buy,24000000,0,0,Commercial,"Corporate Offices",0,2,1650,2150,"Warm Shell","Ready to Move","Not disclosed","Admin Verified Sheet","https://aureliaestates.in/",Pending`;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeRecord(raw: Record<string, unknown>): ImportRecord {
  const city = String(raw.city || 'Indore').trim();
  const cityMeta = CITY_MARKETS.find((c) => c.name.toLowerCase() === city.toLowerCase());
  const listingType: ListingType =
    String(raw.listingType || 'buy').toLowerCase() === 'rent' ? 'rent' : 'buy';
  const groupRaw = String(raw.categoryGroup || 'Residential');
  const categoryGroup: CategoryGroup =
    groupRaw === 'Commercial' || groupRaw === 'Investment' ? groupRaw : 'Residential';
  const verRaw = String(raw.verificationStatus || 'Pending');
  const verificationStatus: VerificationStatus =
    verRaw === 'Verified' || verRaw === 'Needs Rechecking' || verRaw === 'Expired'
      ? verRaw
      : 'Pending';

  const builtUp = Number(raw.builtUpAreaSqFt ?? raw.areaSqFt ?? 0) || 0;
  const carpet = Number(raw.carpetAreaSqFt ?? 0) || 0;

  return {
    title: String(raw.title || 'Imported Property Listing').trim(),
    city,
    citySlug: slugifyCity(city),
    locality: String(raw.locality || 'Central Corridor').trim(),
    address: String(raw.address || `${raw.locality || ''}, ${city}`).trim(),
    pinCode: String(raw.pinCode || '').trim(),
    buildingName: String(raw.buildingName || '').trim(),
    projectName: String(raw.projectName || raw.buildingName || '').trim(),
    developerName: String(raw.developerName || '').trim(),
    listingType,
    priceInr: listingType === 'buy' ? Number(raw.priceInr || 0) : 0,
    monthlyRentInr: listingType === 'rent' ? Number(raw.monthlyRentInr || raw.priceInr || 0) : 0,
    securityDepositInr: listingType === 'rent' ? Number(raw.securityDepositInr || 0) : 0,
    priceDisplayOverride: String(raw.priceDisplayOverride || '').trim(),
    categoryGroup,
    category: String(raw.category || 'Office Spaces').trim(),
    bedrooms: Number(raw.bedrooms || 0) || 0,
    bathrooms: Number(raw.bathrooms || 0) || 0,
    areaSqFt: builtUp || carpet,
    carpetAreaSqFt: carpet,
    builtUpAreaSqFt: builtUp,
    parkingSpaces: Number(raw.parkingSpaces || 0) || 0,
    floorInfo: String(raw.floorInfo || 'Not Disclosed').trim(),
    furnishing: (String(raw.furnishing || 'Not Disclosed') as Property['furnishing']),
    possessionStatus: (String(raw.possessionStatus || 'Not Disclosed') as Property['possessionStatus']),
    reraNumber: String(raw.reraNumber || 'Not disclosed').trim(),
    nearbyLandmarks: [],
    availability: verificationStatus === 'Verified' ? 'Available' : 'Verification Pending',
    featured: false,
    exclusive: false,
    isSample: false,
    description: String(
      raw.description ||
        `Manually imported reference for ${raw.buildingName || raw.title || 'property'} in ${raw.locality || city}.`
    ).trim(),
    amenities: [],
    images: [],
    lat: cityMeta?.lat ?? 22.7533,
    lng: cityMeta?.lng ?? 75.8937,
    coordinatesVerified: false,
    sourceName: String(raw.sourceName || 'Admin Bulk Import').trim(),
    sourceUrl: String(raw.sourceUrl || '').trim(),
    lastCheckedDate: String(raw.lastCheckedDate || new Date().toISOString().slice(0, 10)).trim(),
    verificationStatus,
    agentId: 'broker_square_yards_indore',
  };
}

export const BulkPropertyImporter: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { bulkImportProperties } = useApp();
  const [rawInput, setRawInput] = useState('');
  const [parsed, setParsed] = useState<ImportRecord[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const parseInput = (text: string) => {
    setParseError(null);
    const trimmed = text.trim();
    if (!trimmed) {
      setParsed([]);
      return;
    }

    try {
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const json = JSON.parse(trimmed);
        const list = Array.isArray(json) ? json : [json];
        setParsed(list.map((item) => normalizeRecord(item as Record<string, unknown>)));
        return;
      }

      const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setParseError('CSV requires a header row and at least one property row.');
        setParsed([]);
        return;
      }
      const headers = parseCsvLine(lines[0]);
      const items: ImportRecord[] = [];
      for (let i = 1; i < lines.length; i += 1) {
        const cols = parseCsvLine(lines[i]);
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] ?? '';
        });
        items.push(normalizeRecord(obj));
      }
      setParsed(items);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse CSV or JSON payload.');
      setParsed([]);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setRawInput(content);
      parseInput(content);
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aurelia_estates_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommit = async () => {
    if (parsed.length === 0) return;
    setImporting(true);
    try {
      await bulkImportProperties(parsed);
      onClose();
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Bulk import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#171717]/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#F8F6F1] border border-[#C6A66B]/40 w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 z-10 bg-[#171717] text-[#F8F6F1] px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#C6A66B]">
              Admin Ingestion Pipeline
            </p>
            <h2 className="font-serif text-2xl font-normal">
              Manual CSV & JSON Property Importer
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-[#F8F6F1]/70 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium cursor-pointer inline-flex items-center gap-2">
                <Upload className="w-3.5 h-3.5 text-[#C6A66B]" />
                <span>Upload CSV / JSON File</span>
                <input
                  type="file"
                  accept=".csv,.json,text/csv,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-4 py-2 bg-white border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717]"
              >
                <Download className="w-3.5 h-3.5 text-[#A6864C]" />
                Download CSV Template
              </button>

              <button
                type="button"
                onClick={() => {
                  setRawInput(SAMPLE_CSV);
                  parseInput(SAMPLE_CSV);
                }}
                className="px-4 py-2 bg-white border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717]"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#A6864C]" />
                Load Indore Example CSV
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525252] mb-1.5">
              Paste CSV or JSON Property Data (Source URL, Verification Status & Buy/Rent fields preserved)
            </label>
            <textarea
              rows={7}
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                parseInput(e.target.value);
              }}
              placeholder="Paste CSV rows with headers or a JSON array of property objects..."
              className="w-full p-3.5 bg-white border border-[#E9E7E2] font-mono text-xs leading-relaxed"
            />
          </div>

          {parseError && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700">
              {parseError}
            </div>
          )}

          {parsed.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-emerald-800 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Validated {parsed.length} property record{parsed.length === 1 ? '' : 's'} ready to import
                </p>
                <span className="text-[11px] font-mono text-[#737373]">
                  Unphotographed records will display Minimal Architectural Spec Plates
                </span>
              </div>

              <div className="overflow-x-auto bg-white border border-[#E9E7E2]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8F6F1] border-b border-[#E9E7E2] text-[10px] uppercase tracking-[0.14em] text-[#5C5C5C]">
                    <tr>
                      <th className="p-3">Title & Building</th>
                      <th className="p-3">City / Locality</th>
                      <th className="p-3">Mode & Pricing</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Status & Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E7E2]">
                    {parsed.map((item, idx) => {
                      const pr = formatPropertyPricing(item);
                      return (
                        <tr key={idx}>
                          <td className="p-3">
                            <p className="font-semibold text-[#171717]">{item.title}</p>
                            <p className="text-[11px] text-[#737373]">{item.developerName || item.buildingName}</p>
                          </td>
                          <td className="p-3">
                            <p>{item.city}</p>
                            <p className="text-[11px] text-[#737373]">{item.locality}</p>
                          </td>
                          <td className="p-3 font-mono tabular-nums">
                            <p className="font-semibold">{pr.primary}</p>
                            {pr.secondary && <p className="text-[10px] text-[#737373]">{pr.secondary}</p>}
                          </td>
                          <td className="p-3">
                            {item.categoryGroup} · {item.category}
                          </td>
                          <td className="p-3">
                            <p className="font-medium text-[#A6864C]">{item.verificationStatus}</p>
                            <p className="text-[10px] text-[#737373]">{item.sourceName}</p>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E9E7E2]">
            <button type="button" onClick={onClose} className="px-5 py-2.5 border border-[#E9E7E2] bg-white text-xs font-medium">
              Cancel
            </button>
            <button
              type="button"
              disabled={parsed.length === 0 || importing}
              onClick={() => void handleCommit()}
              className="px-6 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-40"
            >
              {importing ? 'Importing to Firestore...' : `Commit ${parsed.length} Records`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
