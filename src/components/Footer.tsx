import React from 'react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';
import { useApp } from '../context/AppContext';
import { CITY_MARKETS } from '../data/sampleData';

export const Footer: React.FC = () => {
  const { siteContent } = useApp();

  return (
    <footer className="bg-[#171717] text-[#F8F6F1] border-t border-white/10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 lg:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <BrandMark tone="light" showTagline />
            <p className="mt-6 text-sm text-[#F8F6F1]/70 leading-relaxed max-w-sm">
              Residential, commercial, luxury villa, and institutional investment real estate advisory across India — priced transparently from ₹25,000/month leases to ₹100 Crore estates.
            </p>
            <div className="mt-6 space-y-1.5 text-xs text-[#F8F6F1]/65">
              <p>{siteContent.officeAddress}</p>
              <p className="font-mono tabular-nums">{siteContent.contactPhone}</p>
              <p>{siteContent.contactEmail}</p>
            </div>
          </div>

          {/* 12 Cities Directory */}
          <div className="lg:col-span-4">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#C6A66B] mb-5">
              Indian Markets
            </p>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-[#F8F6F1]/75">
              {CITY_MARKETS.map((city) => (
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
                  Rent & Lease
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
