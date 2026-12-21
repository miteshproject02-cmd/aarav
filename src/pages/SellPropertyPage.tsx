import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ALL_PROPERTY_CATEGORIES,
  EDITORIAL_BRAND_IMAGES,
} from '../data/sampleData';
import { ImageUploader } from '../components/ImageUploader';
import { NationwideDirectorStrip } from '../components/NationwideDirectorStrip';

export const SellPropertyPage: React.FC = () => {
  const { firebaseUser, userProfile, cities, submitSellerProperty, signInWithGoogle } = useApp();

  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Indore');
  const [location, setLocation] = useState('');
  const [propertyType, setPropertyType] = useState(ALL_PROPERTY_CATEGORIES[0]);
  const [expectedPriceInr, setExpectedPriceInr] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setOwnerName((prev) => prev || userProfile.name || '');
      setEmail((prev) => prev || userProfile.email || '');
      setPhone((prev) => prev || userProfile.phone || '');
    } else if (firebaseUser) {
      setOwnerName((prev) => prev || firebaseUser.displayName || '');
      setEmail((prev) => prev || firebaseUser.email || '');
    }
  }, [userProfile, firebaseUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firebaseUser) {
      setError('Please sign in first to submit your property to the Advisory Desk.');
      return;
    }
    const priceNum = Number(expectedPriceInr);
    if (!Number.isFinite(priceNum) || priceNum < 25000) {
      setError('Please enter a valid expected valuation or monthly lease in INR (minimum ₹25,000).');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitSellerProperty({
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city,
        location: location.trim(),
        propertyType,
        expectedPriceInr: priceNum,
        description: description.trim(),
        images,
      });
      setSubmittedId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit property right now.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717]">
      <section className="relative bg-[#171717] text-[#F8F6F1] overflow-hidden">
        <img
          src={EDITORIAL_BRAND_IMAGES.indoreManor}
          alt="AURELIA ESTATES architectural showcase"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B] font-medium mb-3">
            Owner & Institutional Representation
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal max-w-3xl leading-[1.08]">
            Sell or Lease With AURELIA ESTATES
          </h1>
          <p className="mt-5 text-base text-[#F8F6F1]/80 max-w-2xl leading-relaxed">
            List your villa, apartment, corporate office floor, showroom, or land parcel across our {cities.length} Indian city markets. Every owner submission is verified directly by the AURELIA ESTATES Admin Desk before publication.
          </p>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-4 space-y-6">
          <h2 className="font-serif text-3xl font-normal">
            Verified Representation Process
          </h2>
          {[
            { num: '01.', title: 'Confidential Asset Submission', body: 'Share address, category, expected valuation (₹25,000/mo lease to ₹100 Cr sale), and verified photos.' },
            { num: '02.', title: 'Admin Audit & RERA Check', body: 'Our team confirms ownership details, locality benchmarks, and carpet/built-up measurements.' },
            { num: '03.', title: 'Targeted Placement & Site Visits', body: 'Approved listings go live across dedicated city portals with advisor-managed site tours.' },
          ].map((step) => (
            <div key={step.num} className="pt-4 border-t border-[#E9E7E2]">
              <span className="font-mono text-xs text-[#A6864C]">{step.num}</span>
              <h3 className="font-serif text-xl font-medium mt-1">{step.title}</h3>
              <p className="text-sm text-[#525252] mt-1 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <NationwideDirectorStrip contextLabel="Property Owners & Sellers Desk" compact />

          <div className="bg-white border border-[#E9E7E2] p-6 sm:p-10">
          {submittedId ? (
            <div className="py-10 text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[#A6864C] mx-auto" />
              <h2 className="font-serif text-3xl">Property Submitted for Verification</h2>
              <p className="text-sm text-[#525252]">
                Reference <span className="font-mono">{submittedId}</span> is now in our Admin review queue.
              </p>
              <Link to="/account" className="inline-block px-6 py-3 bg-[#171717] text-[#F8F6F1] text-sm">
                Track in Account
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <h2 className="font-serif text-3xl font-normal">Property Mandate Form</h2>

              {!firebaseUser && (
                <div className="p-4 bg-[#F8F6F1] border border-[#C6A66B]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-xs text-[#3A3A3A]">Sign in to submit and track your listing.</p>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogle()}
                    className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
                  >
                    Continue with Google
                  </button>
                </div>
              )}

              {error && (
                <div className="p-3.5 border border-red-200 bg-red-50 text-xs text-red-700">{error}</div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Owner Name *</label>
                  <input required type="text" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Phone *</label>
                  <input required type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Email *</label>
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">City *</label>
                  <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                    {cities.map((c) => (
                      <option key={c.slug} value={c.name}>{c.name}, {c.state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Building / Locality *</label>
                  <input required type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. NRK Business Park, Vijay Nagar" className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Property Category *</label>
                  <select value={propertyType} onChange={(e) => setPropertyType(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                    {ALL_PROPERTY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Expected Price or Monthly Rent (INR ₹) *</label>
                  <input required type="number" min={25000} value={expectedPriceInr} onChange={(e) => setExpectedPriceInr(e.target.value)} placeholder="e.g. 85000 (rent) or 25000000 (₹2.5 Cr sale)" className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono tabular-nums" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5">Property Details *</label>
                <textarea required rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Specify whether for Sale or Rent, carpet & built-up area, furnishing, RERA number if applicable, and handover status..." className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>

              <ImageUploader images={images} onChange={setImages} maxImages={5} label="Genuine Owner Photographs (Optional — up to 5)" />

              <button
                type="submit"
                disabled={submitting || !firebaseUser}
                className="px-8 py-3.5 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a] disabled:opacity-45"
              >
                {submitting ? 'Submitting...' : 'Submit Property for Verification'}
              </button>
            </form>
          )}
          </div>
        </div>
      </section>
    </main>
  );
};
