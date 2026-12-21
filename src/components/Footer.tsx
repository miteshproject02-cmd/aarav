import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, Phone } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { buildDirectorWhatsAppHref } from '../lib/format';

export const Footer: React.FC = () => {
  const { siteContent, cities, isAdmin } = useApp();

  const footerWhatsapp = buildDirectorWhatsAppHref(
    `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I visited ${OFFICIAL_DIRECTOR.companyName} and would like to enquire about a property.`
  );

  return (
    <footer className="bg-[#171717] text-[#F8F6F1] border-t border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <BrandMark
              tone="light"
              showTagline
              logoSrc={siteContent.companyLogoUrl}
              tagline={siteContent.tagline}
            />
            <p className="mt-6 text-sm text-[#F8F6F1]/70 leading-relaxed max-w-sm">
              Residential, commercial, luxury villa, and institutional investment real estate advisory across India — priced transparently from ₹25,000/month leases to ₹100 Crore estates.
            </p>
            <div className="mt-6 pt-5 border-t border-white/10 space-y-2 text-xs text-[#F8F6F1]/75">
              <p className="text-[10px] uppercase tracking-[0.18em] text-[#C6A66B]">
                {siteContent.directorDesignation || OFFICIAL_DIRECTOR.designation}
              </p>
              <p className="font-serif text-lg text-[#F8F6F1]">
                {siteContent.directorName || OFFICIAL_DIRECTOR.name}
              </p>
              <p>{siteContent.officeAddress}</p>
              <p>
                <a
                  href={OFFICIAL_DIRECTOR.phoneTel}
                  className="font-mono font-semibold text-[#C6A66B] tabular-nums hover:underline"
                >
                  {OFFICIAL_DIRECTOR.phoneDisplay}
                </a>
              </p>
              <p>{siteContent.contactEmail}</p>
              <div className="pt-2 flex flex-wrap gap-2">
                <a
                  href={OFFICIAL_DIRECTOR.phoneTel}
                  className="px-3.5 py-2 bg-[#F8F6F1] text-[#171717] text-[11px] font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-white transition-colors"
                >
                  <Phone className="w-3 h-3 text-[#A6864C]" />
                  Call Now
                </a>
                <a
                  href={footerWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-[#C6A66B] text-[#171717] text-[11px] font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 hover:bg-[#d5b77d] transition-colors"
                >
                  <MessageCircle className="w-3 h-3" />
                  WhatsApp Now
                </a>
              </div>
            </div>
          </div>

          {/* 16 Cities Directory */}
          <div className="lg:col-span-4">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B] mb-5">
              {cities.length} Indian Markets
            </p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[#F8F6F1]/75">
              {cities.map((city) => (
                <li key={city.slug}>
                  <Link
                    to={`/city/${city.slug}`}
                    className="hover:text-[#C6A66B] transition-colors"
                  >
                    {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Segments */}
          <div className="lg:col-span-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B] mb-5">
              Portfolio
            </p>
            <ul className="space-y-2.5 text-sm text-[#F8F6F1]/75">
              <li>
                <Link to="/buy" className="hover:text-[#C6A66B] transition-colors">
                  Buy Property
                </Link>
              </li>
              <li>
                <Link to="/rent" className="hover:text-[#C6A66B] transition-colors">
                  Rent &amp; Lease
                </Link>
              </li>
              <li>
                <Link to="/properties?category=Luxury+Villas" className="hover:text-[#C6A66B] transition-colors">
                  Luxury Villas
                </Link>
              </li>
              <li>
                <Link to="/properties?category=Office+Spaces" className="hover:text-[#C6A66B] transition-colors">
                  Office Spaces
                </Link>
              </li>
              <li>
                <Link to="/properties?category=Warehouses+%26+Logistics+Parks" className="hover:text-[#C6A66B] transition-colors">
                  Warehouses &amp; Logistics
                </Link>
              </li>
              <li>
                <Link to="/properties?categoryGroup=Investment" className="hover:text-[#C6A66B] transition-colors">
                  Investments
                </Link>
              </li>
              <li>
                <Link to="/projects" className="hover:text-[#C6A66B] transition-colors">
                  Landmark Projects
                </Link>
              </li>
            </ul>
          </div>

          {/* Advisory */}
          <div className="lg:col-span-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B] mb-5">
              Advisory
            </p>
            <ul className="space-y-2.5 text-sm text-[#F8F6F1]/75">
              <li>
                <Link to="/brokers" className="hover:text-[#C6A66B] transition-colors">
                  Verified Brokers Overview
                </Link>
              </li>
              <li>
                <Link to="/requirements" className="hover:text-[#C6A66B] transition-colors">
                  Client Requirements
                </Link>
              </li>
              <li>
                <Link to="/office-visitors" className="hover:text-[#C6A66B] transition-colors">
                  Office Visitors Desk
                </Link>
              </li>
              <li>
                <Link to="/sell" className="hover:text-[#C6A66B] transition-colors">
                  Sell / Lease Property
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-[#C6A66B] transition-colors">
                  Compare Properties
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[#C6A66B] transition-colors">
                  About AURELIA ESTATES
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#C6A66B] transition-colors">
                  Contact Concierge
                </Link>
              </li>
              <li>
                <Link to="/account" className="hover:text-[#C6A66B] transition-colors">
                  Client Portal
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-[#C6A66B] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#C6A66B] transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  to={isAdmin ? '/admin/dashboard' : '/admin/login'}
                  className="text-[#C6A66B] font-medium hover:underline"
                >
                  Admin Panel
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 pt-8 border-t border-white/10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#F8F6F1]/55">
          <p>© {new Date().getFullYear()} AURELIA ESTATES. All rights reserved.</p>
          <p className="max-w-xl md:text-right leading-relaxed">
            Accuracy Notice: Reference listings display original public source attribution, last checked date, and verification status. Live availability, RERA registration, and final transaction pricing are confirmed prior to execution.
          </p>
        </div>
      </div>
    </footer>
  );
};
