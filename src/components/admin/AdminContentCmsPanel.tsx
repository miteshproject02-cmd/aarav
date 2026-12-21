import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { compressImageFileToDataUrl } from '../../lib/firebase';
import { generateSafeId } from '../../lib/format';
import { FaqItem, PromotionalOffer, TestimonialItem } from '../../types';

export const AdminContentCmsPanel: React.FC = () => {
  const { siteContent, updateSiteContent, showToast } = useApp();

  const [heroHeading, setHeroHeading] = useState(siteContent.heroHeading);
  const [heroSubheading, setHeroSubheading] = useState(siteContent.heroSubheading);
  const [tagline, setTagline] = useState(siteContent.tagline);
  const [companyLogoUrl, setCompanyLogoUrl] = useState(siteContent.companyLogoUrl || '');
  const [bannerImageUrl, setBannerImageUrl] = useState(siteContent.bannerImageUrl || '');
  const [bannerCtaLabel, setBannerCtaLabel] = useState(siteContent.bannerCtaLabel || '');
  const [bannerCtaLink, setBannerCtaLink] = useState(siteContent.bannerCtaLink || '/properties');

  const [aboutHeading, setAboutHeading] = useState(siteContent.aboutHeading || '');
  const [aboutBody, setAboutBody] = useState(siteContent.aboutBody || '');
  const [directorName, setDirectorName] = useState(siteContent.directorName || 'Arun Khandelwal');
  const [directorDesignation, setDirectorDesignation] = useState(
    siteContent.directorDesignation || 'Owner & Director'
  );
  const [directorBio, setDirectorBio] = useState(siteContent.directorBio || '');

  const [contactEmail, setContactEmail] = useState(siteContent.contactEmail);
  const [contactPhone, setContactPhone] = useState(siteContent.contactPhone);
  const [whatsappNumber, setWhatsappNumber] = useState(siteContent.whatsappNumber);
  const [officeAddress, setOfficeAddress] = useState(siteContent.officeAddress);

  const [announcementActive, setAnnouncementActive] = useState(Boolean(siteContent.announcementActive));
  const [announcementText, setAnnouncementText] = useState(siteContent.announcementText || '');

  const [promotionalOffers, setPromotionalOffers] = useState<PromotionalOffer[]>(
    siteContent.promotionalOffers || []
  );
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(
    siteContent.testimonials || []
  );
  const [faqs, setFaqs] = useState<FaqItem[]>(siteContent.faqs || []);
  const [privacyPolicy, setPrivacyPolicy] = useState(siteContent.privacyPolicy || '');
  const [termsAndConditions, setTermsAndConditions] = useState(
    siteContent.termsAndConditions || ''
  );

  // Quick-add sub-item states
  const [newOfferTitle, setNewOfferTitle] = useState('');
  const [newOfferSub, setNewOfferSub] = useState('');
  const [newOfferBadge, setNewOfferBadge] = useState('Limited Advisory Offer');

  const [newTestiName, setNewTestiName] = useState('');
  const [newTestiCity, setNewTestiCity] = useState('Indore');
  const [newTestiRole, setNewTestiRole] = useState('');
  const [newTestiQuote, setNewTestiQuote] = useState('');

  const [newFaqQ, setNewFaqQ] = useState('');
  const [newFaqA, setNewFaqA] = useState('');

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setHeroHeading(siteContent.heroHeading);
    setHeroSubheading(siteContent.heroSubheading);
    setTagline(siteContent.tagline);
    setCompanyLogoUrl(siteContent.companyLogoUrl || '');
    setBannerImageUrl(siteContent.bannerImageUrl || '');
    setBannerCtaLabel(siteContent.bannerCtaLabel || '');
    setBannerCtaLink(siteContent.bannerCtaLink || '/properties');
    setAboutHeading(siteContent.aboutHeading || '');
    setAboutBody(siteContent.aboutBody || '');
    setDirectorName(siteContent.directorName || 'Arun Khandelwal');
    setDirectorDesignation(siteContent.directorDesignation || 'Owner & Director');
    setDirectorBio(siteContent.directorBio || '');
    setContactEmail(siteContent.contactEmail);
    setContactPhone(siteContent.contactPhone);
    setWhatsappNumber(siteContent.whatsappNumber);
    setOfficeAddress(siteContent.officeAddress);
    setAnnouncementActive(Boolean(siteContent.announcementActive));
    setAnnouncementText(siteContent.announcementText || '');
    setPromotionalOffers(siteContent.promotionalOffers || []);
    setTestimonials(siteContent.testimonials || []);
    setFaqs(siteContent.faqs || []);
    setPrivacyPolicy(siteContent.privacyPolicy || '');
    setTermsAndConditions(siteContent.termsAndConditions || '');
  }, [siteContent]);

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1200, 0.78);
      setter(dataUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateSiteContent({
        heroHeading,
        heroSubheading,
        tagline,
        contactEmail,
        contactPhone,
        whatsappNumber,
        officeAddress,
        officeLat: siteContent.officeLat,
        officeLng: siteContent.officeLng,
        categories: siteContent.categories,
        companyLogoUrl,
        bannerImageUrl,
        bannerCtaLabel,
        bannerCtaLink,
        aboutHeading,
        aboutBody,
        directorName,
        directorDesignation,
        directorBio,
        announcementText,
        announcementActive,
        promotionalOffers,
        testimonials,
        faqs,
        privacyPolicy,
        termsAndConditions,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="bg-white border border-[#E9E7E2] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Website Content Management (CMS)</h2>
          <p className="text-xs text-[#5C5C5C] mt-1">
            Live changes propagate across the homepage hero, branding, director bio, announcements, testimonials, FAQs, and legal pages.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-50"
        >
          {saving ? 'Publishing CMS...' : 'Publish All CMS Changes'}
        </button>
      </div>

      {/* Hero, Banner & Logo */}
      <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
        <h3 className="font-serif text-xl border-b border-[#E9E7E2] pb-2">
          Homepage Hero, Banner &amp; Company Logo
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs text-[#525252] mb-1">Hero Headline</label>
            <input type="text" value={heroHeading} onChange={(e) => setHeroHeading(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div>
            <label className="block text-xs text-[#525252] mb-1">Brand Tagline</label>
            <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-[#525252] mb-1">Hero Subheading</label>
            <textarea rows={2} value={heroSubheading} onChange={(e) => setHeroSubheading(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div>
            <label className="block text-xs text-[#525252] mb-1">Company Logo URL (Optional)</label>
            <div className="flex gap-2">
              <input type="text" value={companyLogoUrl} onChange={(e) => setCompanyLogoUrl(e.target.value)} placeholder="https://... or upload" className="flex-1 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
              <label className="px-3 py-2 border border-[#E9E7E2] text-xs cursor-pointer hover:border-[#171717] whitespace-nowrap">
                Upload
                <input type="file" accept="image/*" onChange={(e) => void handleUploadImage(e, setCompanyLogoUrl)} className="hidden" />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#525252] mb-1">Hero Banner Image URL</label>
            <div className="flex gap-2">
              <input type="text" value={bannerImageUrl} onChange={(e) => setBannerImageUrl(e.target.value)} className="flex-1 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2] text-xs" />
              <label className="px-3 py-2 border border-[#E9E7E2] text-xs cursor-pointer hover:border-[#171717] whitespace-nowrap">
                Upload
                <input type="file" accept="image/*" onChange={(e) => void handleUploadImage(e, setBannerImageUrl)} className="hidden" />
              </label>
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#525252] mb-1">Banner CTA Label</label>
            <input type="text" value={bannerCtaLabel} onChange={(e) => setBannerCtaLabel(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div>
            <label className="block text-xs text-[#525252] mb-1">Banner CTA Route</label>
            <input type="text" value={bannerCtaLink} onChange={(e) => setBannerCtaLink(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
        </div>
      </div>

      {/* Announcement Bar & Official Contact */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
          <h3 className="font-serif text-xl border-b border-[#E9E7E2] pb-2">
            Sitewide Announcement Strip
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={announcementActive}
              onChange={(e) => setAnnouncementActive(e.target.checked)}
            />
            Display announcement banner at top of public pages
          </label>
          <input
            type="text"
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="e.g. New Grade-A commercial floors available in Vijay Nagar, Indore — Call +91 9770015586"
            className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
          />
        </div>

        <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
          <h3 className="font-serif text-xl border-b border-[#E9E7E2] pb-2">
            Official Contact &amp; Office Coordinates
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <label className="block text-xs text-[#525252] mb-1">Advisory Email</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Official Telephone</label>
              <input type="tel" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">WhatsApp Number</label>
              <input type="tel" value={whatsappNumber} onChange={(e) => setWhatsappNumber(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div>
              <label className="block text-xs text-[#525252] mb-1">Office Address</label>
              <input type="text" value={officeAddress} onChange={(e) => setOfficeAddress(e.target.value)} className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
          </div>
        </div>
      </div>

      {/* About Us & Director Bio */}
      <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
        <h3 className="font-serif text-xl border-b border-[#E9E7E2] pb-2">
          About Us &amp; Director Profile
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label className="block text-xs text-[#525252] mb-1">Director Name</label>
            <input type="text" value={directorName} onChange={(e) => setDirectorName(e.target.value)} className="w-full px-3.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div>
            <label className="block text-xs text-[#525252] mb-1">Designation</label>
            <input type="text" value={directorDesignation} onChange={(e) => setDirectorDesignation(e.target.value)} className="w-full px-3.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-[#525252] mb-1">Director Bio</label>
            <textarea rows={2} value={directorBio} onChange={(e) => setDirectorBio(e.target.value)} className="w-full px-3.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-[#525252] mb-1">About Us Heading</label>
            <input type="text" value={aboutHeading} onChange={(e) => setAboutHeading(e.target.value)} className="w-full px-3.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs text-[#525252] mb-1">About Us Narrative</label>
            <textarea rows={3} value={aboutBody} onChange={(e) => setAboutBody(e.target.value)} className="w-full px-3.5 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          </div>
        </div>
      </div>

      {/* Promotional Offers & Testimonials */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
          <h3 className="font-serif text-xl border-b border-[#E9E7E2] pb-2">
            Promotional Offers ({promotionalOffers.length})
          </h3>
          <div className="space-y-2 text-xs">
            <input type="text" value={newOfferTitle} onChange={(e) => setNewOfferTitle(e.target.value)} placeholder="Offer title (e.g. Zero Brokerage Mandate Week)" className="w-full px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            <div className="flex gap-2">
              <input type="text" value={newOfferSub} onChange={(e) => setNewOfferSub(e.target.value)} placeholder="Short subtitle" className="flex-1 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
              <input type="text" value={newOfferBadge} onChange={(e) => setNewOfferBadge(e.target.value)} placeholder="Badge" className="w-36 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
              <button
                type="button"
                onClick={() => {
                  if (!newOfferTitle.trim()) return;
                  setPromotionalOffers((prev) => [
                    ...prev,
                    {
                      id: generateSafeId('off'),
                      title: newOfferTitle.trim(),
                      subtitle: newOfferSub.trim(),
                      badgeText: newOfferBadge.trim() || 'Featured Offer',
                      active: true,
                    },
                  ]);
                  setNewOfferTitle('');
                  setNewOfferSub('');
                }}
                className="px-3 py-2 bg-[#171717] text-white inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
          <div className="divide-y divide-[#E9E7E2] text-xs">
            {promotionalOffers.map((off) => (
              <div key={off.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold">{off.title}</p>
                  <p className="text-[#666666]">{off.badgeText} · {off.subtitle}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPromotionalOffers((prev) =>
                        prev.map((o) => (o.id === off.id ? { ...o, active: !o.active } : o))
                      )
                    }
                    className={`px-2 py-1 border ${off.active ? 'border-emerald-300 text-emerald-800' : 'border-[#E9E7E2] text-[#737373]'}`}
                  >
                    {off.active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPromotionalOffers((prev) => prev.filter((o) => o.id !== off.id))
                    }
                    className="p-1 text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
          <h3 className="font-serif text-xl border-b border-[#E9E7E2] pb-2">
            Client Testimonials ({testimonials.length})
          </h3>
          <div className="space-y-2 text-xs">
            <div className="grid grid-cols-3 gap-2">
              <input type="text" value={newTestiName} onChange={(e) => setNewTestiName(e.target.value)} placeholder="Client Name" className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
              <input type="text" value={newTestiCity} onChange={(e) => setNewTestiCity(e.target.value)} placeholder="City" className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
              <input type="text" value={newTestiRole} onChange={(e) => setNewTestiRole(e.target.value)} placeholder="Asset / Role" className="px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
            </div>
            <div className="flex gap-2">
              <input type="text" value={newTestiQuote} onChange={(e) => setNewTestiQuote(e.target.value)} placeholder="Verified client quote..." className="flex-1 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
              <button
                type="button"
                onClick={() => {
                  if (!newTestiName.trim() || !newTestiQuote.trim()) return;
                  setTestimonials((prev) => [
                    ...prev,
                    {
                      id: generateSafeId('testi'),
                      clientName: newTestiName.trim(),
                      city: newTestiCity.trim(),
                      clientRole: newTestiRole.trim(),
                      quote: newTestiQuote.trim(),
                      active: true,
                    },
                  ]);
                  setNewTestiName('');
                  setNewTestiRole('');
                  setNewTestiQuote('');
                }}
                className="px-3 py-2 bg-[#171717] text-white inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>
          <div className="divide-y divide-[#E9E7E2] text-xs">
            {testimonials.map((t) => (
              <div key={t.id} className="py-2.5 flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{t.clientName} ({t.city}{t.clientRole ? ` · ${t.clientRole}` : ''})</p>
                  <p className="text-[#525252]">“{t.quote}”</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTestimonials((prev) => prev.filter((x) => x.id !== t.id))}
                  className="p-1 text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FAQs */}
      <div className="bg-white border border-[#E9E7E2] p-6 space-y-4">
        <h3 className="font-serif text-xl border-b border-[#E9E7E2] pb-2">
          Frequently Asked Questions ({faqs.length})
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
          <input type="text" value={newFaqQ} onChange={(e) => setNewFaqQ(e.target.value)} placeholder="Question" className="sm:col-span-5 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          <input type="text" value={newFaqA} onChange={(e) => setNewFaqA(e.target.value)} placeholder="Answer" className="sm:col-span-6 px-3 py-2 bg-[#F8F6F1] border border-[#E9E7E2]" />
          <button
            type="button"
            onClick={() => {
              if (!newFaqQ.trim() || !newFaqA.trim()) return;
              setFaqs((prev) => [
                ...prev,
                { id: generateSafeId('faq'), question: newFaqQ.trim(), answer: newFaqA.trim() },
              ]);
              setNewFaqQ('');
              setNewFaqA('');
            }}
            className="sm:col-span-1 px-3 py-2 bg-[#171717] text-white font-medium"
          >
            Add
          </button>
        </div>
        <div className="divide-y divide-[#E9E7E2] text-xs">
          {faqs.map((f) => (
            <div key={f.id} className="py-2.5 flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-[#171717]">{f.question}</p>
                <p className="text-[#525252] mt-0.5">{f.answer}</p>
              </div>
              <button
                type="button"
                onClick={() => setFaqs((prev) => prev.filter((x) => x.id !== f.id))}
                className="p-1 text-red-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Legal Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E9E7E2] p-6 space-y-2">
          <h3 className="font-serif text-xl">Privacy Policy (`/privacy-policy`)</h3>
          <textarea
            rows={5}
            value={privacyPolicy}
            onChange={(e) => setPrivacyPolicy(e.target.value)}
            className="w-full p-3 bg-[#F8F6F1] border border-[#E9E7E2] text-xs leading-relaxed"
          />
        </div>
        <div className="bg-white border border-[#E9E7E2] p-6 space-y-2">
          <h3 className="font-serif text-xl">Terms &amp; Conditions (`/terms`)</h3>
          <textarea
            rows={5}
            value={termsAndConditions}
            onChange={(e) => setTermsAndConditions(e.target.value)}
            className="w-full p-3 bg-[#F8F6F1] border border-[#E9E7E2] text-xs leading-relaxed"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.14em] disabled:opacity-50"
        >
          {saving ? 'Publishing CMS...' : 'Publish All CMS Changes'}
        </button>
      </div>
    </form>
  );
};
