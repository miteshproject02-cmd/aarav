import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { buildDirectorWhatsAppHref } from '../lib/format';

interface NationwideDirectorStripProps {
  contextLabel?: string;
  compact?: boolean;
}

export const NationwideDirectorStrip: React.FC<NationwideDirectorStripProps> = ({
  contextLabel = 'Pan-India Property Advisory',
  compact = false,
}) => {
  const whatsappHref = buildDirectorWhatsAppHref(
    `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I am exploring ${contextLabel} on ${OFFICIAL_DIRECTOR.companyName} and would like verified pricing, availability and guidance.`
  );

  return (
    <div
      className={`bg-[#171717] text-[#F8F6F1] border border-[#C6A66B]/35 ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      } flex flex-col lg:flex-row lg:items-center justify-between gap-4`}
    >
      <div className="min-w-0 space-y-1">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#C6A66B]">
          Direct Official Assistance · {contextLabel}
        </p>
        <p className="font-serif text-lg sm:text-xl text-[#F8F6F1] leading-snug">
          {OFFICIAL_DIRECTOR.name}{' '}
          <span className="font-sans text-xs sm:text-sm text-[#F8F6F1]/70">
            · {OFFICIAL_DIRECTOR.role}
          </span>
        </p>
        <p className="text-xs text-[#F8F6F1]/75">
          Official Contact:{' '}
          <a
            href={OFFICIAL_DIRECTOR.phoneTel}
            className="font-mono font-semibold text-[#C6A66B] tabular-nums hover:underline"
          >
            {OFFICIAL_DIRECTOR.phoneDisplay}
          </a>{' '}
          — Direct assistance for Indore, Mumbai, Delhi NCR, Pune, Bengaluru, Hyderabad, Ahmedabad, Surat, Kolkata, Goa, Chandigarh &amp; pan-India cities.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
        <a
          href={OFFICIAL_DIRECTOR.phoneTel}
          className="px-4 py-2.5 bg-[#F8F6F1] text-[#171717] hover:bg-white text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 transition-colors"
        >
          <Phone className="w-3.5 h-3.5 text-[#A6864C]" />
          Call Now
        </a>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2.5 bg-[#C6A66B] text-[#171717] hover:bg-[#d5b77d] text-xs font-semibold uppercase tracking-[0.12em] inline-flex items-center gap-1.5 transition-colors"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          WhatsApp Now
        </a>
      </div>
    </div>
  );
};
