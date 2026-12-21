import React from 'react';

export const BRAND_LOGO_SRC =
  '/assets/aistudio/a_premium_embossed_style_logo_on_a_soft_ivory_text_5338b4fb.png';

interface BrandMarkProps {
  tone?: 'dark' | 'light';
  compact?: boolean;
  showTagline?: boolean;
  logoSrc?: string;
  tagline?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  tone = 'dark',
  compact = false,
  showTagline = false,
  logoSrc,
  tagline,
}) => {
  const textColor = tone === 'light' ? 'text-[#F8F6F1]' : 'text-[#171717]';
  const frameClass =
    tone === 'light'
      ? 'border border-[#C6A66B]/60 shadow-sm'
      : 'border border-[#C6A66B]/45 shadow-xs';
  const resolvedLogo =
    logoSrc && (logoSrc.startsWith('https://') || logoSrc.startsWith('http://') || logoSrc.startsWith('data:image/') || logoSrc.startsWith('/'))
      ? logoSrc
      : BRAND_LOGO_SRC;

  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 select-none">
      <span
        className={`inline-flex items-center justify-center overflow-hidden rounded-[3px] bg-[#EFE9DF] shrink-0 ${frameClass} ${
          compact ? 'w-11 h-11 sm:w-12 sm:h-12' : 'w-14 h-14'
        }`}
      >
        <img
          src={resolvedLogo}
          alt="AURELIA ESTATES logo"
          className="w-full h-full object-cover scale-[1.06]"
        />
      </span>
      <span className="inline-flex flex-col leading-none">
        <span
          className={`font-serif text-[1.1rem] sm:text-[1.22rem] font-semibold tracking-[0.22em] ${textColor}`}
        >
          AURELIA ESTATES
        </span>
        {showTagline && (
          <span className="mt-1.5 font-sans text-[11px] tracking-[0.06em] text-[#C6A66B]">
            {tagline || 'Where Dreams Find Their Address.'}
          </span>
        )}
      </span>
    </span>
  );
};
