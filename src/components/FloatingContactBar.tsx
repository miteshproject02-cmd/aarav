import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { buildDirectorWhatsAppHref } from '../lib/format';

export const FloatingContactBar: React.FC = () => {
  const generalWhatsApp = buildDirectorWhatsAppHref(
    `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I visited ${OFFICIAL_DIRECTOR.companyName} and would like assistance with a property requirement.`
  );

  return (
    <>
      {/* Desktop / Tablet Floating Concierge Contact Controls */}
      <div
        aria-label="Official Direct Contact Controls"
        className="hidden md:flex fixed bottom-6 right-6 z-40 flex-col items-end gap-2.5"
      >
        <a
          href={OFFICIAL_DIRECTOR.phoneTel}
          aria-label={`Call ${OFFICIAL_DIRECTOR.name} at ${OFFICIAL_DIRECTOR.phoneDisplay}`}
          className="group flex items-center gap-2.5 bg-[#171717] text-[#F8F6F1] border border-[#C6A66B]/45 px-4 py-2.5 shadow-xl hover:border-[#C6A66B] transition-all"
        >
          <Phone className="w-4 h-4 text-[#C6A66B] shrink-0" />
          <span className="text-xs font-medium tracking-wide whitespace-nowrap">
            Call {OFFICIAL_DIRECTOR.phoneDisplay}
          </span>
        </a>

        <a
          href={generalWhatsApp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp Arun Khandelwal on AURELIA ESTATES"
          className="flex items-center gap-2.5 bg-[#C6A66B] text-[#171717] border border-[#171717]/15 px-4 py-3 shadow-xl hover:bg-[#d5b77d] transition-all"
        >
          <MessageCircle className="w-4 h-4 shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-[0.12em] whitespace-nowrap">
            WhatsApp Director
          </span>
        </a>
      </div>

      {/* Mobile Sticky Bottom Quick-Call & WhatsApp Bar */}
      <div
        aria-label="Mobile Quick Contact Bar"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#171717]/95 backdrop-blur-md border-t border-[#C6A66B]/35 px-3 py-2.5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 max-w-lg mx-auto">
          <div className="min-w-0 pr-1">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#C6A66B] truncate">
              {OFFICIAL_DIRECTOR.name}
            </p>
            <p className="font-mono text-[11px] text-[#F8F6F1]/85 tabular-nums truncate">
              {OFFICIAL_DIRECTOR.phoneDisplay}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={OFFICIAL_DIRECTOR.phoneTel}
              className="px-3.5 py-2 bg-[#F8F6F1] text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-[#A6864C]" />
              Call Now
            </a>
            <a
              href={generalWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-[#C6A66B] text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              WhatsApp
            </a>
          </div>
        </div>
      </div>
    </>
  );
};
