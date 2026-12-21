import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { readSheet } from 'read-excel-file/browser';
import { useApp } from '../context/AppContext';
import {
  formatPropertyPricing,
  slugifyCity,
} from '../lib/format';
import {
  ApartmentSpecs,
  CategoryGroup,
  CityMarket,
  ListingType,
  OfficeSpecs,
  Property,
  VillaSpecs,
  WarehouseSpecs,
} from '../types';

type ImportRecord = Omit<
  Property,
  'id' | 'createdAt' | 'updatedAt' | 'ownerUid' | 'isLocalOnly'
>;

interface EvaluatedRow {
  rowNumber: number;
  raw: Record<string, unknown>;
  record: ImportRecord;
  status: 'valid' | 'duplicate' | 'invalid';
  reason: string;
}

const SAMPLE_CSV = `propertyCode,title,city,state,locality,address,pinCode,googleMapsUrl,buildingName,developerName,listingType,ownershipType,priceInr,monthlyRentInr,securityDepositInr,categoryGroup,category,bedrooms,bathrooms,carpetAreaSqFt,builtUpAreaSqFt,furnishing,possessionStatus,possessionDate,reraNumber,sourceName,sourceUrl,verificationEvidence,verificationStatus
IND-WH-101,"Dewas Naka Logistics Park — Grade-A Storage Shed",Indore,"Madhya Pradesh","Dewas Naka","AB Road Industrial Corridor, Dewas Naka, Indore, MP 452010",452010,"https://maps.google.com/?q=Dewas+Naka+Indore","Dewas Naka Logistics Hub","Verified Industrial Estate",rent,"Commercial Lease",0,420000,1260000,Commercial,"Warehouses & Logistics Parks",0,2,18000,20000,Unfurnished,"Ready to Move","Immediate","Not disclosed","AURELIA Indore Advisory Desk","https://aureliaestates.in/","Owner verification letter on file","Verification Pending"
IND-COM-102,"NRK Business Park — Corner Office Floor",Indore,"Madhya Pradesh","Vijay Nagar","Scheme No. 54, Vijay Nagar, Indore, MP 452010",452010,"https://maps.google.com/?q=NRK+Business+Park+Indore","NRK Business Park","NRK Group",buy,Freehold,0,0,0,Commercial,"Corporate Offices",0,2,1650,2150,"Warm Shell","Ready to Move","Immediate","MP RERA Verified","AURELIA Indore Research Record","https://nrkgroup.in/","Public RERA and developer brochure","Draft"`;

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

function parseOptionalJsonField<T>(val: unknown): T | undefined {
  if (!val) return undefined;
  if (typeof val === 'object') return val as T;
  if (typeof val === 'string' && val.trim().startsWith('{')) {
    try {
      return JSON.parse(val) as T;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function parsePipeList(val: unknown): string[] {
  if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
  if (typeof val === 'string' && val.trim()) {
    return val
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeRecord(raw: Record<string, unknown>, cities: CityMarket[]): ImportRecord {
  const city = String(raw.city || '').trim();
  const cityMeta = cities.find((c) => c.name.toLowerCase() === city.toLowerCase());
  const rawListingType = String(raw.listingType || '').trim().toLowerCase();
  const listingType: ListingType = rawListingType === 'rent' ? 'rent' : 'buy';
  const groupRaw = String(raw.categoryGroup || 'Residential');
  const categoryGroup: CategoryGroup =
    groupRaw === 'Commercial' || groupRaw === 'Investment' ? groupRaw : 'Residential';

  // Import Safety Gate: Bulk imports are always quarantined to Draft or Verification Pending
  const requestedStatus = String(raw.verificationStatus || '').trim();
  const verificationStatus = requestedStatus === 'Draft' ? 'Draft' : 'Verification Pending';
  const availability = verificationStatus === 'Draft' ? 'Draft' : 'Verification Pending';

  const builtUp = Number(raw.builtUpAreaSqFt ?? raw.areaSqFt ?? 0) || 0;
  const carpet = Number(raw.carpetAreaSqFt ?? 0) || 0;
  const images = parsePipeList(raw.images);
  const imageLabels = parsePipeList(raw.imageLabels);

  return {
    propertyCode: String(raw.propertyCode || '').trim() || undefined,
    title: String(raw.title || '').trim(),
    city,
    state: String(raw.state || cityMeta?.state || '').trim(),
    citySlug: slugifyCity(city || 'indore'),
    locality: String(raw.locality || '').trim(),
    address: String(raw.address || `${raw.locality || ''}, ${city}`).trim(),
    pinCode: String(raw.pinCode || '').trim(),
    googleMapsUrl: String(raw.googleMapsUrl || '').trim() || undefined,
    buildingName: String(raw.buildingName || '').trim(),
    projectName: String(raw.projectName || raw.buildingName || '').trim(),
    developerName: String(raw.developerName || '').trim(),
    listingType,
    ownershipType: String(raw.ownershipType || '').trim() || undefined,
    priceInr: listingType === 'buy' ? Number(raw.priceInr || 0) : 0,
    monthlyRentInr: listingType === 'rent' ? Number(raw.monthlyRentInr || raw.priceInr || 0) : 0,
    securityDepositInr: listingType === 'rent' ? Number(raw.securityDepositInr || 0) : 0,
    priceDisplayOverride: String(raw.priceDisplayOverride || '').trim(),
    categoryGroup,
    category: String(raw.category || '').trim(),
    bedrooms: Number(raw.bedrooms || 0) || 0,
    bathrooms: Number(raw.bathrooms || 0) || 0,
    areaSqFt: builtUp || carpet,
    carpetAreaSqFt: carpet,
    builtUpAreaSqFt: builtUp,
    parkingSpaces: Number(raw.parkingSpaces || 0) || 0,
    floorInfo: String(raw.floorInfo || 'Not Disclosed').trim(),
    furnishing: (String(raw.furnishing || 'Not Disclosed') as Property['furnishing']),
    possessionStatus: (String(raw.possessionStatus || 'Not Disclosed') as Property['possessionStatus']),
    possessionDate: String(raw.possessionDate || '').trim() || undefined,
    reraNumber: String(raw.reraNumber || 'Not disclosed').trim(),
    ownershipDocuments: parsePipeList(raw.ownershipDocuments),
    nearbyLandmarks: parsePipeList(raw.nearbyLandmarks),
    availability,
    featured: false,
    exclusive: false,
    isSample: false,
    description: String(
      raw.description ||
        `Imported record for ${raw.buildingName || raw.title || 'property'} in ${raw.locality || city}. Contact AURELIA ESTATES for verified dossier.`
    ).trim(),
    amenities: parsePipeList(raw.amenities),
    images,
    imageLabels: imageLabels.length > 0 ? imageLabels : undefined,
    videoUrls: parsePipeList(raw.videoUrls),
    brochureUrl: String(raw.brochureUrl || '').trim() || undefined,
    floorPlanUrl: String(raw.floorPlanUrl || '').trim() || undefined,
    lat: cityMeta?.lat ?? 22.7533,
    lng: cityMeta?.lng ?? 75.8937,
    coordinatesVerified: false,
    sourceName: String(raw.sourceName || 'Admin Bulk Import').trim(),
    sourceUrl: String(raw.sourceUrl || '').trim(),
    verificationEvidence: String(raw.verificationEvidence || '').trim(),
    lastCheckedDate: String(raw.lastCheckedDate || new Date().toISOString().slice(0, 10)).trim(),
    verificationStatus,
    agentId: String(raw.agentId || 'broker_aurelia_indore'),
    villaSpecs: parseOptionalJsonField<VillaSpecs>(raw.villaSpecs),
    officeSpecs: parseOptionalJsonField<OfficeSpecs>(raw.officeSpecs),
    warehouseSpecs: parseOptionalJsonField<WarehouseSpecs>(raw.warehouseSpecs),
    apartmentSpecs: parseOptionalJsonField<ApartmentSpecs>(raw.apartmentSpecs),
  };
}

export const BulkPropertyImporter: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { properties, cities, bulkImportProperties } = useApp();
  const [rawInput, setRawInput] = useState('');
  const [rawObjects, setRawObjects] = useState<Record<string, unknown>[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  const existingCodes = useMemo(
    () =>
      new Set(
        properties
          .map((p) => (p.propertyCode || '').trim().toLowerCase())
          .filter(Boolean)
      ),
    [properties]
  );

  const existingFingerprints = useMemo(
    () =>
      new Set(
        properties.map(
          (p) =>
            `${p.title.trim().toLowerCase()}|${p.city.trim().toLowerCase()}|${p.locality.trim().toLowerCase()}`
        )
      ),
    [properties]
  );

  const evaluatedRows: EvaluatedRow[] = useMemo(() => {
    const batchCodes = new Set<string>();
    const batchFingerprints = new Set<string>();

    return rawObjects.map((raw, idx) => {
      const record = normalizeRecord(raw, cities);
      const missing: string[] = [];
      if (!record.title || record.title.length < 3) missing.push('title (min 3 chars)');
      if (!record.city) missing.push('city');
      if (!record.locality) missing.push('locality');
      if (!record.category) missing.push('category');
      const rawLt = String(raw.listingType || '').trim().toLowerCase();
      if (rawLt !== 'buy' && rawLt !== 'rent') missing.push('listingType (buy|rent)');

      if (missing.length > 0) {
        return {
          rowNumber: idx + 1,
          raw,
          record,
          status: 'invalid',
          reason: `Missing/invalid: ${missing.join(', ')}`,
        };
      }

      const codeKey = (record.propertyCode || '').trim().toLowerCase();
      const fingerprint = `${record.title.toLowerCase()}|${record.city.toLowerCase()}|${record.locality.toLowerCase()}`;

      if (
        (codeKey && (existingCodes.has(codeKey) || batchCodes.has(codeKey))) ||
        existingFingerprints.has(fingerprint) ||
        batchFingerprints.has(fingerprint)
      ) {
        return {
          rowNumber: idx + 1,
          raw,
          record,
          status: 'duplicate',
          reason:
            codeKey && (existingCodes.has(codeKey) || batchCodes.has(codeKey))
              ? `Duplicate propertyCode (${record.propertyCode})`
              : 'Duplicate Title + City + Locality already exists',
        };
      }

      if (codeKey) batchCodes.add(codeKey);
      batchFingerprints.add(fingerprint);

      return {
        rowNumber: idx + 1,
        raw,
        record,
        status: 'valid',
        reason: `Ready as ${record.verificationStatus}`,
      };
    });
  }, [rawObjects, cities, existingCodes, existingFingerprints]);

  const validRows = useMemo(
    () => evaluatedRows.filter((r) => r.status === 'valid'),
    [evaluatedRows]
  );
  const rejectedRows = useMemo(
    () => evaluatedRows.filter((r) => r.status !== 'valid'),
    [evaluatedRows]
  );

  const parseTextPayload = (text: string) => {
    setParseError(null);
    const trimmed = text.trim();
    if (!trimmed) {
      setRawObjects([]);
      return;
    }

    try {
      if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
        const json = JSON.parse(trimmed);
        const list = (Array.isArray(json) ? json : [json]) as Record<string, unknown>[];
        setRawObjects(list);
        return;
      }

      const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setParseError('CSV requires a header row and at least one property row.');
        setRawObjects([]);
        return;
      }
      const headers = parseCsvLine(lines[0]);
      const items: Record<string, unknown>[] = [];
      for (let i = 1; i < lines.length; i += 1) {
        const cols = parseCsvLine(lines[i]);
        const obj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] ?? '';
        });
        items.push(obj);
      }
      setRawObjects(items);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse CSV or JSON payload.');
      setRawObjects([]);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);

    const ext = file.name.toLowerCase();
    if (ext.endsWith('.xlsx') || ext.endsWith('.xls')) {
      try {
        const rows = await readSheet(file);
        if (!rows || rows.length < 2) {
          setParseError('Excel sheet requires a header row and at least one data row.');
          setRawObjects([]);
          return;
        }
        const headers = rows[0].map((cell) => String(cell ?? '').trim());
        const objects: Record<string, unknown>[] = [];
        for (let r = 1; r < rows.length; r += 1) {
          const row = rows[r];
          if (!row || row.every((c) => c === null || c === undefined || String(c).trim() === '')) {
            continue;
          }
          const obj: Record<string, unknown> = {};
          headers.forEach((h, idx) => {
            if (h) obj[h] = row[idx] ?? '';
          });
          objects.push(obj);
        }
        setRawObjects(objects);
        setRawInput(JSON.stringify(objects, null, 2));
      } catch (err) {
        setParseError(
          err instanceof Error
            ? `Excel parse failed: ${err.message}`
            : 'Unable to parse Excel file. Try saving as .xlsx or CSV.'
        );
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setRawInput(content);
      parseTextPayload(content);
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

  const handleDownloadRejectedCsv = () => {
    if (rejectedRows.length === 0) return;
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['rowNumber', 'status', 'reason', 'propertyCode', 'title', 'city', 'locality', 'category', 'listingType'];
    const lines = [
      headers.join(','),
      ...rejectedRows.map((r) =>
        [
          r.rowNumber,
          r.status,
          r.reason,
          r.record.propertyCode || '',
          r.record.title,
          r.record.city,
          r.record.locality,
          r.record.category,
          r.raw.listingType || '',
        ]
          .map(escapeCsv)
          .join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aurelia_rejected_import_rows.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCommit = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      await bulkImportProperties(validRows.map((r) => r.record));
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
              Admin Ingestion Pipeline · Verification Quarantined
            </p>
            <h2 className="font-serif text-2xl font-normal">
              Bulk Importer (Excel .xlsx, CSV &amp; JSON)
            </h2>
          </div>
          <button type="button" onClick={onClose} className="p-2 text-[#F8F6F1]/70 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium cursor-pointer inline-flex items-center gap-2 whitespace-nowrap">
                <Upload className="w-3.5 h-3.5 text-[#C6A66B]" />
                <span>Upload Excel (.xlsx) / CSV / JSON</span>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.json,text/csv,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => void handleFileUpload(e)}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-4 py-2 bg-white border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717] whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#A6864C]" />
                Download CSV Template
              </button>

              <button
                type="button"
                onClick={() => {
                  setRawInput(SAMPLE_CSV);
                  parseTextPayload(SAMPLE_CSV);
                }}
                className="px-4 py-2 bg-white border border-[#E9E7E2] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#171717] whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-[#A6864C]" />
                Load Indore Example CSV
              </button>
            </div>

            {rejectedRows.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadRejectedCsv}
                className="px-4 py-2 border border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download {rejectedRows.length} Rejected Row(s) CSV
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#525252] mb-1.5">
              Paste CSV or JSON Property Data (All bulk imports start as Draft or Verification Pending until verified)
            </label>
            <textarea
              rows={6}
              value={rawInput}
              onChange={(e) => {
                setRawInput(e.target.value);
                parseTextPayload(e.target.value);
              }}
              placeholder="Paste CSV rows with headers, JSON array, or upload an .xlsx Excel workbook above..."
              className="w-full p-3.5 bg-white border border-[#E9E7E2] font-mono text-xs leading-relaxed"
            />
          </div>

          {parseError && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700">
              {parseError}
            </div>
          )}

          {evaluatedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="font-semibold text-emerald-800 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Valid: {validRows.length}
                  </span>
                  <span className="font-semibold text-amber-700 inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Duplicates Skipped: {evaluatedRows.filter((r) => r.status === 'duplicate').length}
                  </span>
                  <span className="font-semibold text-red-700">
                    Invalid Rows: {evaluatedRows.filter((r) => r.status === 'invalid').length}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#737373]">
                  Quarantine Gate: Imported rows remain hidden or unverified until approved
                </span>
              </div>

              <div className="overflow-x-auto bg-white border border-[#E9E7E2]">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F8F6F1] border-b border-[#E9E7E2] text-[10px] uppercase tracking-[0.14em] text-[#5C5C5C]">
                    <tr>
                      <th className="p-3">Row</th>
                      <th className="p-3">Title &amp; Building</th>
                      <th className="p-3">City / Locality</th>
                      <th className="p-3">Mode &amp; Pricing</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E7E2]">
                    {evaluatedRows.map((row) => {
                      const pr = formatPropertyPricing(row.record);
                      return (
                        <tr
                          key={row.rowNumber}
                          className={
                            row.status === 'invalid'
                              ? 'bg-red-50/50'
                              : row.status === 'duplicate'
                                ? 'bg-amber-50/50'
                                : ''
                          }
                        >
                          <td className="p-3 font-mono text-[#737373]">#{row.rowNumber}</td>
                          <td className="p-3">
                            <p className="font-semibold text-[#171717]">
                              {row.record.title || '—'}
                            </p>
                            <p className="text-[11px] text-[#737373]">
                              {row.record.propertyCode || row.record.developerName || row.record.buildingName}
                            </p>
                          </td>
                          <td className="p-3">
                            <p>{row.record.city || '—'}</p>
                            <p className="text-[11px] text-[#737373]">{row.record.locality || '—'}</p>
                          </td>
                          <td className="p-3 font-mono tabular-nums">
                            <p className="font-semibold">{pr.primary}</p>
                            {pr.secondary && <p className="text-[10px] text-[#737373]">{pr.secondary}</p>}
                          </td>
                          <td className="p-3">
                            {row.record.categoryGroup} · {row.record.category || '—'}
                          </td>
                          <td className="p-3">
                            <p
                              className={`font-semibold ${
                                row.status === 'valid'
                                  ? 'text-emerald-700'
                                  : row.status === 'duplicate'
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                              }`}
                            >
                              {row.status.toUpperCase()}
                            </p>
                            <p className="text-[10px] text-[#525252]">{row.reason}</p>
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
              disabled={validRows.length === 0 || importing}
              onClick={() => void handleCommit()}
              className="px-6 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-40 whitespace-nowrap"
            >
              {importing
                ? 'Importing to Firestore...'
                : `Import ${validRows.length} Valid Record${validRows.length === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
