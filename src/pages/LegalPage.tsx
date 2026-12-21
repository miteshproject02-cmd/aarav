import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';

interface LegalPageProps {
  mode: 'privacy' | 'terms';
}

export const LegalPage: React.FC<LegalPageProps> = ({ mode }) => {
  const { siteContent } = useApp();

  const isPrivacy = mode === 'privacy';
  const title = isPrivacy ? 'Privacy Policy' : 'Terms & Conditions';
  const body = isPrivacy
    ? siteContent.privacyPolicy || ''
    : siteContent.termsAndConditions || '';

  const paragraphs = body
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="bg-[#F8F6F1] text-[#171717] min-h-[75vh] py-14 px-5 sm:px-8">
      <div className="max-w-4xl mx-auto bg-white border border-[#E9E7E2] p-8 sm:p-12 space-y-6">
        <div className="border-b border-[#E9E7E2] pb-6">
          <p className="text-xs uppercase tracking-[0.18em] text-[#A6864C] font-semibold">
            {OFFICIAL_DIRECTOR.company} · Legal & Governance
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal mt-2">{title}</h1>
          <p className="text-xs text-[#666666] mt-2">
            Official Advisory Oversight: {OFFICIAL_DIRECTOR.name} ({OFFICIAL_DIRECTOR.designation}) · {OFFICIAL_DIRECTOR.phoneDisplay}
          </p>
        </div>

        <div className="space-y-4 text-sm text-[#404040] leading-relaxed">
          {paragraphs.length > 0 ? (
            paragraphs.map((para, idx) => <p key={idx}>{para}</p>)
          ) : (
            <p>
              This policy is governed by {OFFICIAL_DIRECTOR.company}. For legal or privacy assistance, contact {siteContent.contactEmail} or call {OFFICIAL_DIRECTOR.phoneDisplay}.
            </p>
          )}
        </div>

        <div className="border-t border-[#E9E7E2] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#525252]">
          <div>
            <p className="font-semibold text-[#171717]">{OFFICIAL_DIRECTOR.company}</p>
            <p>{siteContent.officeAddress}</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              to={isPrivacy ? '/terms' : '/privacy-policy'}
              className="text-[#A6864C] font-medium hover:underline"
            >
              View {isPrivacy ? 'Terms & Conditions' : 'Privacy Policy'}
            </Link>
            <Link to="/contact" className="text-[#171717] font-medium hover:underline">
              Contact Director
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
