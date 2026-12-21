import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { MeetDirectorSection } from '../components/MeetDirectorSection';
import { NationwideDirectorStrip } from '../components/NationwideDirectorStrip';
import { EDITORIAL_BRAND_IMAGES } from '../data/sampleData';
import { getInitials } from '../lib/format';

export const AboutPage: React.FC = () => {
  const { agents, siteContent, cities } = useApp();

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717]">
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C] font-medium">
            About AURELIA ESTATES · {siteContent.tagline}
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08]">
            {siteContent.aboutHeading ||
              `Verified Real Estate Intelligence Across ${cities.length} Indian Cities.`}
          </h1>
          <p className="text-base text-[#4A4A4A] leading-relaxed">
            {siteContent.aboutBody ||
              `AURELIA ESTATES serves homebuyers, family offices, and enterprise corporate occupiers across ${cities.map((c) => c.name).join(', ')}.`}
          </p>
          <p className="text-base text-[#4A4A4A] leading-relaxed">
            We reject fabricated listings, misleading stock photography, and blurred rent-versus-sale pricing. Every property dossier separates monthly leases from purchase prices (₹25,000 to ₹100 Crore) and displays transparent source provenance and audit status.
          </p>
          <div className="pt-2 flex flex-wrap gap-4">
            <Link
              to="/properties"
              className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a]"
            >
              Explore Marketplace
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 border border-[#171717] text-sm font-medium text-[#171717] hover:bg-[#171717] hover:text-[#F8F6F1]"
            >
              Contact Advisory
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden border border-[#E9E7E2] bg-[#171717]">
            <img
              src={EDITORIAL_BRAND_IMAGES.bengaluruCourtyard}
              alt="AURELIA ESTATES architectural identity"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-[#171717] text-[#F8F6F1] py-20">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 grid grid-cols-1 md:grid-cols-3 gap-10">
          {[
            {
              index: '01.',
              title: 'Zero-Fabrication Standard',
              copy: 'Real building names, genuine localities, explicit verification statuses, and architectural specification plates whenever genuine photographs are pending.',
            },
            {
              index: '02.',
              title: 'Residential & Commercial Depth',
              copy: 'From ₹25,000/month office suites in Indore’s Vijay Nagar to ₹100 Crore estates in South Delhi and Mumbai.',
            },
            {
              index: '03.',
              title: 'Pan-India Regional Desks',
              copy: `Dedicated local market coverage across ${cities.length} high-growth Indian metropolitan corridors.`,
            },
          ].map((val) => (
            <div key={val.index} className="pt-6 border-t border-white/15">
              <span className="font-mono text-xs text-[#C6A66B]">{val.index}</span>
              <h2 className="font-serif text-2xl sm:text-3xl font-normal mt-3">{val.title}</h2>
              <p className="mt-3 text-sm text-[#F8F6F1]/75 leading-relaxed">{val.copy}</p>
            </div>
          ))}
        </div>
      </section>

      <MeetDirectorSection tone="light" />

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20">
        <div className="mb-12">
          <NationwideDirectorStrip contextLabel="About AURELIA ESTATES & Nationwide Desk" compact />
        </div>
        <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C] font-medium mb-2">
          Regional Advisory Partners
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-normal mb-10">
          AURELIA ESTATES Advisory Team
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {agents.map((ag) => (
            <article key={ag.id} className="bg-white border border-[#E9E7E2] p-6 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 bg-[#171717] text-[#C6A66B] font-serif text-lg flex items-center justify-center shrink-0">
                  {getInitials(ag.name)}
                </div>
                <div>
                  <h3 className="font-serif text-xl font-medium">{ag.name}</h3>
                  <p className="text-xs text-[#A6864C]">{ag.city}</p>
                </div>
              </div>
              <p className="text-xs font-medium text-[#171717]">{ag.title}</p>
              <p className="text-xs text-[#525252] leading-relaxed">{ag.bio}</p>
              {ag.publicEmail && (
                <p className="text-xs font-mono text-[#737373] truncate pt-3 border-t border-[#E9E7E2]">
                  {ag.publicEmail}
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
};
