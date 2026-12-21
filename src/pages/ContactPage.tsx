import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ClipboardList, Mail, MapPin, MessageCircle, Phone, Send, UserCheck, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { buildDirectorWhatsAppHref } from '../lib/format';
import { PropertyMap } from '../components/PropertyMap';
import { NationwideDirectorStrip } from '../components/NationwideDirectorStrip';

const FAQS = [
  {
    question: 'How does AURELIA ESTATES verify property listings and pricing?',
    answer:
      'Every property displays its verification status (Pending, Verified, Needs Rechecking, or Expired), public source attribution, and last audit date. Live unit availability, RERA documentation, and final transaction terms are confirmed prior to scheduling closing.',
  },
  {
    question: 'Why do some real projects show a typographic specification plate instead of photos?',
    answer:
      'To uphold strict accuracy, AURELIA ESTATES never attaches unrelated or generic photographs to real named Indian buildings. Projects display an architectural specification plate until genuine owner-verified photography is uploaded.',
  },
  {
    question: 'How are purchase prices and monthly rental leases filtered?',
    answer:
      'Buy and Rent modes operate on completely separate Indian Rupee scales — monthly leases start from ₹25,000/month with separately itemized security deposits, while purchase properties scale up to ₹100 Crore.',
  },
  {
    question: 'Which Indian cities does AURELIA ESTATES cover?',
    answer:
      'We maintain dedicated market hubs across 12 Indian cities: Indore, Mumbai, Pune, Bengaluru, Delhi NCR, Hyderabad, Ahmedabad, Jaipur, Bhopal, Chennai, Gurugram, and Noida.',
  },
];

export const ContactPage: React.FC = () => {
  const { firebaseUser, userProfile, siteContent, submitEnquiry, signInWithGoogle } = useApp();

  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [subject, setSubject] = useState('Private Property Advisory');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  useEffect(() => {
    if (userProfile) {
      setSenderName((prev) => prev || userProfile.name || '');
      setSenderEmail((prev) => prev || userProfile.email || '');
      setSenderPhone((prev) => prev || userProfile.phone || '');
    } else if (firebaseUser) {
      setSenderName((prev) => prev || firebaseUser.displayName || '');
      setSenderEmail((prev) => prev || firebaseUser.email || '');
    }
  }, [userProfile, firebaseUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!firebaseUser) {
      setError('Please sign in first to submit and track your enquiry.');
      return;
    }
    setSubmitting(true);
    try {
      await submitEnquiry({
        type: 'contact',
        propertyTitle: subject,
        senderName: senderName.trim(),
        senderEmail: senderEmail.trim(),
        senderPhone: senderPhone.trim(),
        message: message.trim(),
      });
      setSent(true);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = buildDirectorWhatsAppHref(
    `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I visited the Contact page on ${OFFICIAL_DIRECTOR.companyName} and would like to discuss a property requirement.`
  );

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717]">
      <section className="border-b border-[#E9E7E2] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 space-y-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C] font-medium mb-2">
              {OFFICIAL_DIRECTOR.companyName} · {OFFICIAL_DIRECTOR.tagline}
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-normal leading-tight">
              Contact AURELIA ESTATES
            </h1>
            <p className="mt-4 text-sm sm:text-base text-[#525252] max-w-2xl leading-relaxed">
              Connect directly with our Owner &amp; Director across Indore, Mumbai, Pune, Bengaluru, Delhi NCR, Hyderabad, Ahmedabad, Jaipur, Bhopal, Chennai, Gurugram, and Noida.
            </p>
          </div>
          <NationwideDirectorStrip contextLabel="Direct Client Concierge" compact />
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-5 space-y-8">
          <div className="bg-white border border-[#E9E7E2] p-7 space-y-6">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#A6864C]">
                Official Ownership &amp; Advisory Desk
              </p>
              <h2 className="mt-1 font-serif text-2xl font-normal">Headquarters &amp; Director Desk</h2>
            </div>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <UserCheck className="w-4 h-4 text-[#A6864C] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#737373]">Owner &amp; Director</p>
                  <p className="font-serif text-lg font-medium text-[#171717] mt-0.5">
                    {OFFICIAL_DIRECTOR.name}
                  </p>
                  <p className="text-xs text-[#5C5C5C]">{OFFICIAL_DIRECTOR.role}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#A6864C] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#737373]">Official Contact Number</p>
                  <a
                    href={OFFICIAL_DIRECTOR.phoneTel}
                    className="font-mono text-base font-semibold text-[#171717] tabular-nums mt-0.5 inline-block hover:text-[#A6864C]"
                  >
                    {OFFICIAL_DIRECTOR.phoneDisplay}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#A6864C] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#737373]">Advisory Email</p>
                  <p className="font-medium break-all mt-0.5">{siteContent.contactEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#A6864C] mt-1 shrink-0" />
                <div>
                  <p className="text-xs text-[#737373]">Central Office</p>
                  <p className="font-medium leading-relaxed mt-0.5">{siteContent.officeAddress}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={OFFICIAL_DIRECTOR.phoneTel}
                className="py-3 px-4 bg-[#171717] text-[#F8F6F1] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-[#2a2a2a] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#C6A66B]" />
                Call Now
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 px-4 bg-[#C6A66B] text-[#171717] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 hover:bg-[#d5b77d] transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp Now
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Link
                to="/office-visitors"
                className="py-2.5 px-3 border border-[#171717] text-[#171717] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#171717] hover:text-[#F8F6F1] transition-colors"
              >
                <Users className="w-3.5 h-3.5 text-[#A6864C]" />
                Book Office Visit
              </Link>
              <Link
                to="/requirements"
                className="py-2.5 px-3 border border-[#C6A66B] bg-[#C6A66B]/15 text-[#171717] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#C6A66B] transition-colors"
              >
                <ClipboardList className="w-3.5 h-3.5" />
                Post Requirement
              </Link>
            </div>
          </div>

          <PropertyMap
            lat={siteContent.officeLat}
            lng={siteContent.officeLng}
            title="AURELIA ESTATES Indore Advisory Office"
            address={siteContent.officeAddress}
            city="Indore"
            coordinatesVerified={false}
            zoom={14}
            heightClass="h-[320px]"
          />
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E9E7E2] p-7 sm:p-10 space-y-6">
          <h2 className="font-serif text-3xl font-normal">Send an Enquiry</h2>

          {!firebaseUser && (
            <div className="p-4 bg-[#F8F6F1] border border-[#C6A66B]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-[#3A3A3A]">Sign in to submit and track your enquiry.</p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
              >
                Continue with Google
              </button>
            </div>
          )}

          {sent && (
            <div className="p-4 bg-[#F8F6F1] border border-[#C6A66B]/50 text-sm">
              Thank you. Your enquiry has been received by AURELIA ESTATES.
            </div>
          )}

          {error && (
            <div className="p-3.5 border border-red-200 bg-red-50 text-xs text-red-700">{error}</div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5">Full Name *</label>
                <input required type="text" value={senderName} onChange={(e) => setSenderName(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5">Email *</label>
                <input required type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5">Phone</label>
                <input type="tel" value={senderPhone} onChange={(e) => setSenderPhone(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5">Topic</label>
                <select value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm">
                  <option value="Private Property Advisory">Private Property Advisory</option>
                  <option value="Commercial Office Leasing">Commercial Office Leasing</option>
                  <option value="Luxury Villa Acquisition">Luxury Villa Acquisition</option>
                  <option value="Pre-Leased Investment">Pre-Leased Investment</option>
                  <option value="Listing Verification Request">Listing Verification Request</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1.5">Message *</label>
              <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm" />
            </div>

            <button
              type="submit"
              disabled={submitting || !firebaseUser}
              className="px-8 py-3.5 bg-[#171717] text-[#F8F6F1] text-sm font-medium inline-flex items-center gap-2 hover:bg-[#2a2a2a] disabled:opacity-45"
            >
              <Send className="w-4 h-4 text-[#C6A66B]" />
              {submitting ? 'Sending...' : 'Send Enquiry'}
            </button>
          </form>
        </div>
      </section>

      <section className="border-t border-[#E9E7E2] bg-white py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-10">
          <h2 className="font-serif text-3xl sm:text-4xl font-normal mb-8">
            Frequently Asked Questions
          </h2>
          <div className="divide-y divide-[#E9E7E2] border-y border-[#E9E7E2]">
            {FAQS.map((item, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-serif text-xl sm:text-2xl font-normal">{item.question}</span>
                    <ChevronDown className={`w-5 h-5 text-[#A6864C] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && <p className="pb-6 text-sm text-[#525252] leading-relaxed">{item.answer}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
};
