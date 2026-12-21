import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { motion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { buildDirectorWhatsAppHref } from '../lib/format';

interface MeetDirectorSectionProps {
  tone?: 'light' | 'dark';
}

export const MeetDirectorSection: React.FC<MeetDirectorSectionProps> = ({ tone = 'dark' }) => {
  const { siteContent } = useApp();
  const isDark = tone === 'dark';

  const directorName = siteContent.directorName || OFFICIAL_DIRECTOR.name;
  const directorRole = siteContent.directorDesignation
    ? `${siteContent.directorDesignation} — ${OFFICIAL_DIRECTOR.companyName}`
    : OFFICIAL_DIRECTOR.shortRole;
  const directorBio = siteContent.directorBio || OFFICIAL_DIRECTOR.quote;

  const whatsappHref = buildDirectorWhatsAppHref(
    `Hello Mr. ${directorName}, I would like to connect regarding a property requirement on ${OFFICIAL_DIRECTOR.companyName}.`
  );

  return (
    <section
      aria-labelledby="meet-our-director-heading"
      className={
        isDark
          ? 'bg-[#171717] text-[#F8F6F1] border-y border-white/10 py-20'
          : 'bg-white text-[#171717] border-y border-[#E9E7E2] py-20'
      }
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className={`grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center border p-8 sm:p-12 lg:p-14 ${
            isDark
              ? 'border-[#C6A66B]/30 bg-[#1F1F1F]'
              : 'border-[#E9E7E2] bg-[#F8F6F1]'
          }`}
        >
          {/* Architectural Monogram Plaque (no invented photos or credentials) */}
          <div className="lg:col-span-4 flex flex-col justify-between">
            <div
              className={`border p-8 sm:p-10 flex flex-col justify-between min-h-[260px] ${
                isDark
                  ? 'bg-[#171717] border-[#C6A66B]/45'
                  : 'bg-[#171717] text-[#F8F6F1] border-[#C6A66B]/45'
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-[#C6A66B]">
                <span>{OFFICIAL_DIRECTOR.companyName}</span>
                <span>Leadership</span>
              </div>

              <div className="my-8 text-center">
                <span className="inline-flex items-center justify-center w-20 h-20 border border-[#C6A66B]/60 font-serif text-3xl tracking-[0.12em] text-[#C6A66B]">
                  AK
                </span>
              </div>

              <div className="pt-4 border-t border-white/10 text-center">
                <p className="font-serif text-sm tracking-wide text-[#F8F6F1]/85">
                  {siteContent.tagline || OFFICIAL_DIRECTOR.tagline}
                </p>
              </div>
            </div>
          </div>

          {/* Official Director Profile & Direct Contact Actions */}
          <div className="lg:col-span-8 space-y-6">
            <div>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#C6A66B] font-medium">
                Meet Our Director
              </p>
              <h2
                id="meet-our-director-heading"
                className="mt-2 font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight"
              >
                {directorName}
              </h2>
              <p
                className={`mt-1.5 text-sm font-medium tracking-[0.04em] ${
                  isDark ? 'text-[#C6A66B]' : 'text-[#A6864C]'
                }`}
              >
                {directorRole}
              </p>
            </div>

            <blockquote
              className={`border-l-2 border-[#C6A66B] pl-5 font-serif text-lg sm:text-xl leading-relaxed ${
                isDark ? 'text-[#F8F6F1]/90' : 'text-[#171717]/90'
              }`}
            >
              “{directorBio}”
            </blockquote>

            <div
              className={`pt-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${
                isDark ? 'border-white/10' : 'border-[#E9E7E2]'
              }`}
            >
              <div>
                <p
                  className={`text-[10px] uppercase tracking-[0.18em] ${
                    isDark ? 'text-[#F8F6F1]/60' : 'text-[#737373]'
                  }`}
                >
                  Official Contact Number
                </p>
                <a
                  href={OFFICIAL_DIRECTOR.phoneTel}
                  className="mt-1 inline-block font-mono text-xl font-semibold tabular-nums hover:text-[#C6A66B] transition-colors"
                >
                  {OFFICIAL_DIRECTOR.phoneDisplay}
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={OFFICIAL_DIRECTOR.phoneTel}
                  className={`px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors ${
                    isDark
                      ? 'bg-[#F8F6F1] text-[#171717] hover:bg-white'
                      : 'bg-[#171717] text-[#F8F6F1] hover:bg-[#2a2a2a]'
                  }`}
                >
                  <Phone className="w-3.5 h-3.5 text-[#C6A66B]" />
                  Call Now
                </a>
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-3 bg-[#C6A66B] text-[#171717] hover:bg-[#d5b77d] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp Now
                </a>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
