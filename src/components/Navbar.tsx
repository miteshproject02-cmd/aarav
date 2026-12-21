import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Menu, MessageCircle, Phone, Scale, Shield, User, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { buildDirectorWhatsAppHref } from '../lib/format';

const CATEGORY_QUICK_LINKS = [
  { label: 'Luxury Villas & Bungalows', to: '/properties?category=Luxury+Villas', note: 'Gated & estate villas' },
  { label: 'Flats & Penthouses', to: '/properties?category=Residential+Flats+%26+Apartments', note: '1–4 BHK & Penthouses' },
  { label: 'Office Spaces & IT Parks', to: '/properties?category=Office+Spaces', note: 'Corporate & Business Parks' },
  { label: 'Warehouses & Industrial', to: '/properties?category=Warehouses+%26+Logistics+Parks', note: 'Dewas Naka, Pithampur & Hubs' },
  { label: 'Commercial Properties', to: '/properties?categoryGroup=Commercial', note: 'Showrooms, Malls & Hotels' },
  { label: 'Investment Assets', to: '/properties?categoryGroup=Investment', note: 'Pre-leased & yield mandates' },
  { label: 'All Properties', to: '/properties', note: 'Full pan-India catalog' },
];

export const Navbar: React.FC = () => {
  const { pathname } = useLocation();
  const { firebaseUser, isAdmin, isAgent, compareList, cities, siteContent } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'categories' | 'cities' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const linkClass = (active: boolean) =>
    `text-[13px] font-medium tracking-[0.02em] transition-colors whitespace-nowrap shrink-0 ${
      active ? 'text-[#A6864C]' : 'text-[#171717]/80 hover:text-[#171717]'
    }`;

  return (
    <header
      ref={navRef}
      className="sticky top-0 z-40 bg-[#F8F6F1]/95 backdrop-blur-md border-b border-[#E9E7E2]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-20 flex items-center justify-between gap-4">
        <Link to="/" aria-label="AURELIA ESTATES Home" className="shrink-0">
          <BrandMark compact logoSrc={siteContent.companyLogoUrl} />
        </Link>

        {/* Minimal Luxury Desktop Navigation with Categories & Cities Dropdowns */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-6" aria-label="Primary Navigation">
          <Link to="/buy" className={linkClass(pathname === '/buy')}>
            Buy
          </Link>
          <Link to="/rent" className={linkClass(pathname === '/rent')}>
            Rent
          </Link>

          {/* Categories Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'categories' ? null : 'categories'))}
              aria-expanded={openMenu === 'categories'}
              className={`inline-flex items-center gap-1 ${linkClass(
                openMenu === 'categories' || pathname === '/properties'
              )}`}
            >
              <span>Categories</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openMenu === 'categories' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'categories' && (
              <div className="absolute left-0 top-full mt-4 w-[340px] bg-white border border-[#E9E7E2] shadow-xl p-4 grid grid-cols-1 gap-1 z-50">
                <p className="px-3 py-1.5 text-[11px] uppercase tracking-[0.18em] text-[#A6864C]">
                  Property Segments
                </p>
                {CATEGORY_QUICK_LINKS.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setOpenMenu(null)}
                    className="px-3 py-2.5 hover:bg-[#F8F6F1] transition-colors flex items-baseline justify-between gap-3"
                  >
                    <span className="text-sm font-medium text-[#171717]">{item.label}</span>
                    <span className="text-[11px] text-[#737373]">{item.note}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 12 Cities Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'cities' ? null : 'cities'))}
              aria-expanded={openMenu === 'cities'}
              className={`inline-flex items-center gap-1 ${linkClass(
                openMenu === 'cities' || pathname.startsWith('/city/')
              )}`}
            >
              <span>Cities</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openMenu === 'cities' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'cities' && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full mt-4 w-[500px] bg-white border border-[#E9E7E2] shadow-xl p-5 z-50">
                <p className="px-2 pb-2.5 mb-2 border-b border-[#E9E7E2] text-[11px] uppercase tracking-[0.18em] text-[#A6864C]">
                  {cities.length} Indian Real Estate Markets
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {cities.map((city) => (
                    <Link
                      key={city.slug}
                      to={`/city/${city.slug}`}
                      onClick={() => setOpenMenu(null)}
                      className="px-2.5 py-2 hover:bg-[#F8F6F1] transition-colors flex flex-col"
                    >
                      <span className="text-sm font-medium text-[#171717]">{city.name}</span>
                      <span className="text-[11px] text-[#737373]">{city.state}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link to="/brokers" className={linkClass(pathname === '/brokers')}>
            Brokers
          </Link>
          <Link to="/projects" className={linkClass(pathname === '/projects')}>
            Projects
          </Link>
          <Link
            to="/requirements"
            className={linkClass(pathname === '/requirements' || pathname === '/office-visitors')}
          >
            Client Desk
          </Link>
          <Link to="/about" className={linkClass(pathname === '/about')}>
            About
          </Link>
          <Link to="/contact" className={linkClass(pathname === '/contact')}>
            Contact
          </Link>
        </nav>

        {/* Right Utility Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <Link
            to="/sell"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#C6A66B] bg-[#C6A66B]/15 text-[#171717] hover:bg-[#C6A66B] transition-colors whitespace-nowrap"
          >
            <span>Post Property</span>
            <span className="hidden xl:inline px-1.5 py-0.5 bg-[#171717] text-[#C6A66B] text-[9px] font-mono uppercase tracking-[0.12em]">
              FREE
            </span>
          </Link>

          <Link
            to="/compare"
            className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
              compareList.length > 0
                ? 'border-[#C6A66B] bg-[#C6A66B]/10 text-[#171717]'
                : 'border-[#E9E7E2] text-[#525252] hover:border-[#171717] hover:text-[#171717]'
            }`}
            aria-label={`Compare properties (${compareList.length} selected)`}
          >
            <Scale className="w-3.5 h-3.5 text-[#A6864C]" />
            <span className="hidden xl:inline">Compare</span>
            {compareList.length > 0 && (
              <span className="font-mono tabular-nums text-[11px] font-semibold">
                ({compareList.length})
              </span>
            )}
          </Link>

          <PWAInstallButton compact />

          <Link
            to={isAdmin ? '/admin/dashboard' : '/admin/login'}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#171717] text-[#171717] hover:bg-[#171717] hover:text-[#F8F6F1] transition-colors whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5 text-[#A6864C]" />
            Admin
          </Link>

          {firebaseUser ? (
            <div className="flex items-center gap-2">
              {isAgent && !isAdmin && (
                <Link
                  to="/agent"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#171717] text-[#171717] hover:bg-[#171717] hover:text-[#F8F6F1] transition-colors whitespace-nowrap"
                >
                  Agent Desk
                </Link>
              )}
              <Link
                to="/account"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#171717] text-[#F8F6F1] hover:bg-[#2a2a2a] transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-[#C6A66B]" />
                Account
              </Link>
            </div>
          ) : (
            <Link
              to="/login"
              className="px-4 py-2 text-xs font-medium bg-[#171717] text-[#F8F6F1] hover:bg-[#2a2a2a] transition-colors whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile Controls */}
        <div className="flex lg:hidden items-center gap-1.5">
          <Link
            to={isAdmin ? '/admin/dashboard' : '/admin/login'}
            aria-label="Open Admin Panel"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#171717] text-[#171717] text-[11px] font-medium whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5 text-[#A6864C]" />
            Admin
          </Link>
          <Link
            to="/compare"
            aria-label="Compare properties"
            className="p-2 text-[#171717] relative"
          >
            <Scale className="w-5 h-5" />
            {compareList.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-[#C6A66B] text-[#171717] text-[10px] font-mono font-bold w-4 h-4 flex items-center justify-center">
                {compareList.length}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="p-2 text-[#171717]"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#F8F6F1] border-t border-[#E9E7E2] px-5 py-6 space-y-6 max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-2.5">
            <Link to="/buy" className="py-2.5 px-3 bg-white border border-[#E9E7E2] text-sm font-medium">
              Buy Property
            </Link>
            <Link to="/rent" className="py-2.5 px-3 bg-white border border-[#E9E7E2] text-sm font-medium">
              Rent / Lease
            </Link>
            <Link to="/properties?category=Luxury+Villas" className="py-2.5 px-3 bg-white border border-[#E9E7E2] text-sm font-medium">
              Villas
            </Link>
            <Link to="/properties?category=Office+Spaces" className="py-2.5 px-3 bg-white border border-[#E9E7E2] text-sm font-medium">
              Office Spaces
            </Link>
            <Link to="/properties?categoryGroup=Commercial" className="py-2.5 px-3 bg-white border border-[#E9E7E2] text-sm font-medium">
              Commercial
            </Link>
            <Link to="/projects" className="py-2.5 px-3 bg-white border border-[#E9E7E2] text-sm font-medium">
              Projects
            </Link>
            <Link to="/brokers" className="py-2.5 px-3 bg-white border border-[#C6A66B] text-sm font-medium">
              Real Brokers Overview
            </Link>
            <Link to="/requirements" className="py-2.5 px-3 bg-white border border-[#C6A66B] text-sm font-medium">
              Client Requirements
            </Link>
            <Link to="/office-visitors" className="py-2.5 px-3 bg-white border border-[#C6A66B] text-sm font-medium">
              Office Visitors Desk
            </Link>
            <Link to="/sell" className="py-2.5 px-3 bg-[#171717] text-[#F8F6F1] text-sm font-medium">
              Post Property FREE
            </Link>
            <Link to="/compare" className="py-2.5 px-3 bg-white border border-[#E9E7E2] text-sm font-medium">
              Compare ({compareList.length})
            </Link>
          </div>

          <div>
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#A6864C] mb-2.5">
              {cities.length} Indian Cities
            </p>
            <div className="grid grid-cols-3 gap-2">
              {cities.map((city) => (
                <Link
                  key={city.slug}
                  to={`/city/${city.slug}`}
                  className="py-2 px-2.5 bg-white border border-[#E9E7E2] text-xs font-medium text-[#171717] truncate"
                >
                  {city.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-[#171717] text-[#F8F6F1] border border-[#C6A66B]/40 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#C6A66B]">
                  Official Director Desk
                </p>
                <p className="font-serif text-base text-[#F8F6F1] mt-0.5">
                  {OFFICIAL_DIRECTOR.name}
                </p>
              </div>
              <a
                href={OFFICIAL_DIRECTOR.phoneTel}
                className="font-mono text-xs font-semibold text-[#C6A66B] tabular-nums"
              >
                {OFFICIAL_DIRECTOR.phoneDisplay}
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <a
                href={OFFICIAL_DIRECTOR.phoneTel}
                className="py-2.5 px-3 bg-[#F8F6F1] text-[#171717] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#A6864C]" />
                Call Now
              </a>
              <a
                href={buildDirectorWhatsAppHref(
                  `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I would like assistance from ${OFFICIAL_DIRECTOR.companyName}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 px-3 bg-[#C6A66B] text-[#171717] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#E9E7E2]">
            <Link to="/about" className="text-sm font-medium text-[#525252]">
              About Us
            </Link>
            <span aria-hidden="true" className="text-[#C6A66B]">·</span>
            <Link to="/contact" className="text-sm font-medium text-[#525252]">
              Contact
            </Link>
            <div className="ml-auto">
              <PWAInstallButton compact />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link
              to={isAdmin ? '/admin/dashboard' : '/admin/login'}
              className="flex-1 text-center py-2.5 border border-[#C6A66B] bg-[#C6A66B]/15 text-[#171717] text-sm font-medium inline-flex items-center justify-center gap-1.5"
            >
              <Shield className="w-4 h-4 text-[#A6864C]" />
              Admin Panel
            </Link>
            {firebaseUser ? (
              <>
                <Link
                  to="/account"
                  className="flex-1 text-center py-2.5 bg-[#171717] text-[#F8F6F1] text-sm font-medium"
                >
                  My Account
                </Link>
                {isAgent && (
                  <Link
                    to="/agent"
                    className="w-full text-center py-2.5 border border-[#171717] text-[#171717] text-sm font-medium"
                  >
                    Agent Desk
                  </Link>
                )}
              </>
            ) : (
              <Link
                to="/login"
                className="flex-1 text-center py-2.5 bg-[#171717] text-[#F8F6F1] text-sm font-medium"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
