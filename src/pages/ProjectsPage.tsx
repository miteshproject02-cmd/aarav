import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, ExternalLink, MessageCircle, ShieldAlert } from 'lucide-react';
import { LANDMARK_PROJECTS } from '../data/sampleData';
import { useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { buildDirectorWhatsAppHref, normalizeVerificationStatus } from '../lib/format';
import { AI_LABEL, getCategoryVisualGallery } from '../lib/propertyImages';

export const ProjectsPage: React.FC = () => {
  const {
    firebaseUser,
    userProfile,
    directoryEntities,
    submitEnquiry,
    signInWithGoogle,
  } = useApp();
  const [selectedCity, setSelectedCity] = useState('All');
  const [enquireProject, setEnquireProject] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const combinedProjects = useMemo(() => {
    const customProjects = directoryEntities
      .filter((e) => e.entityType === 'project' || e.entityType === 'building')
      .map((e) => ({
        id: e.id,
        name: e.name,
        city: e.city || 'India',
        citySlug: e.citySlug || 'indore',
        locality: e.locality || 'Prime Corridor',
        address: e.address || `${e.locality}, ${e.city}`,
        pinCode: e.pinCode || undefined,
        developer: e.developerName || 'Verified Developer',
        categoryGroup: (e.category === 'Commercial' ? 'Commercial' : 'Residential') as
          | 'Residential'
          | 'Commercial'
          | 'Investment',
        projectCategoryLabel: e.category || 'Development Project',
        status: e.status || 'Active Development',
        priceNote: 'Price on Request — Live unit inventory verified before release',
        configurations: e.category || 'Mixed Configurations',
        possession: 'Verify with Advisory',
        reraNumber: undefined,
        sourceName: 'Admin Directory',
        sourceUrl: e.sourceUrl || '',
        lastCheckedDate: new Date().toISOString().slice(0, 10),
        verificationStatus: 'Project Information Only' as const,
        summary: e.summary || 'Catalogued Indian landmark development.',
        highlights: [e.locality, e.city].filter(Boolean),
      }));
    return [...customProjects, ...LANDMARK_PROJECTS];
  }, [directoryEntities]);

  const cities = ['All', ...Array.from(new Set(combinedProjects.map((p) => p.city)))];
  const filtered =
    selectedCity === 'All'
      ? combinedProjects
      : combinedProjects.filter((p) => p.city === selectedCity);

  const handleRequestBrochure = async (projectName: string) => {
    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }
    setSubmitting(true);
    try {
      await submitEnquiry({
        type: 'property',
        propertyTitle: `Project Dossier Request: ${projectName}`,
        senderName: userProfile?.name || firebaseUser.displayName || 'Client',
        senderEmail: userProfile?.email || firebaseUser.email || 'client@example.com',
        senderPhone: phone || userProfile?.phone || '',
        message: `Requesting verified inventory, exact unit pricing, RERA documentation, and marketing authorisation status for ${projectName}.`,
      });
      setEnquireProject(null);
      setPhone('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8F6F1] text-[#171717]">
      <section className="border-b border-[#E9E7E2] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#A6864C] font-medium mb-2">
            Authentic Developments · Pan-India Project Research Directory
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal max-w-3xl leading-tight">
            Established Commercial Parks, Towers &amp; Residential Enclaves
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#525252] max-w-3xl leading-relaxed">
            Genuine Indian commercial complexes and residential townships prioritized across Indore and major metropolitan corridors. Records marked <strong>Project Information Only</strong> require verification of exact address, unit availability, pricing, and marketing authorisation before unit-level booking.
          </p>

          <div className="mt-6 p-4 bg-[#F8F6F1] border border-[#C6A66B]/45 flex items-start gap-3 max-w-3xl text-xs text-[#525252]">
            <ShieldAlert className="w-4 h-4 text-[#A6864C] shrink-0 mt-0.5" />
            <span>
              <strong>Advisory Compliance:</strong> {OFFICIAL_DIRECTOR.advisoryDisclosure}
            </span>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCity(c)}
                className={`px-4 py-2 text-xs font-medium border transition-colors whitespace-nowrap ${
                  selectedCity === c
                    ? 'bg-[#171717] text-[#F8F6F1] border-[#171717]'
                    : 'bg-[#F8F6F1] text-[#525252] border-[#E9E7E2] hover:border-[#171717]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 space-y-8 pb-24">
        {filtered.map((project) => {
          const statusLabel = normalizeVerificationStatus(project.verificationStatus);
          const whatsappProjectHref = buildDirectorWhatsAppHref(
            [
              `Hello Mr. ${OFFICIAL_DIRECTOR.name}, I am enquiring about a project listed on ${OFFICIAL_DIRECTOR.companyName}.`,
              '',
              `Project Name: ${project.name}`,
              `Category: ${project.projectCategoryLabel || project.configurations}`,
              `City: ${project.city}`,
              `Location: ${project.locality}`,
              `Status: ${statusLabel}`,
              '',
              'Please share verified unit availability, exact pricing, floor plans and brochure.',
            ].join('\n')
          );

          return (
            <article
              key={project.id}
              className="bg-white border border-[#E9E7E2] grid grid-cols-1 lg:grid-cols-12 items-stretch"
            >
              {/* Real Building Photo (when verified) OR AI Interior Concept Visual */}
              {(() => {
                const projVisual = getCategoryVisualGallery(
                  project.projectCategoryLabel || project.configurations || '',
                  project.categoryGroup,
                  project.id,
                  project.name,
                  project.city
                );
                return (
                  <div className="lg:col-span-5 relative bg-[#171717] text-[#F8F6F1] overflow-hidden min-h-[280px] flex flex-col justify-between">
                    <img
                      src={projVisual.images[0]}
                      alt={`${project.name} — ${projVisual.labels[0]}`}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover opacity-85"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#171717]/95 via-[#171717]/35 to-[#171717]/30" />
                    <div className="relative z-10 h-full p-7 sm:p-8 flex flex-col justify-between min-h-[280px]">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.16em] text-[#C6A66B]">
                        <span>{project.city}</span>
                        <span>{project.projectCategoryLabel || project.categoryGroup}</span>
                      </div>
                      <div className="my-6">
                        <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-tight text-[#F8F6F1]">
                          {project.name}
                        </h2>
                        <p className="mt-2 text-xs text-[#F8F6F1]/80">
                          Developer / Group: {project.developer}
                        </p>
                      </div>
                      <div className="pt-4 border-t border-white/20 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#F8F6F1]/85">
                        <span
                          className={`px-2 py-0.5 ${
                            projVisual.isReal
                              ? 'bg-emerald-950/90 text-emerald-200 border border-emerald-400/35'
                              : 'bg-[#171717]/75 text-[#C6A66B]'
                          }`}
                        >
                          {projVisual.isReal ? projVisual.labels[0] : AI_LABEL}
                        </span>
                        <span className="px-2 py-0.5 border border-[#C6A66B]/60 text-[#C6A66B] bg-[#171717]/60">
                          {statusLabel}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <p className="text-xs text-[#A6864C] font-medium">
                    {project.city} · {project.locality} · {project.status}
                  </p>
                  <p className="text-sm text-[#525252] leading-relaxed">{project.summary}</p>
                  <p className="text-xs text-[#737373]">{project.address}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#E9E7E2]">
                    <div>
                      <p className="text-[11px] text-[#737373]">Pricing &amp; Availability</p>
                      <p className="text-xs font-mono font-semibold mt-0.5 text-[#171717]">
                        {project.priceNote}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#737373]">Configurations</p>
                      <p className="text-xs font-medium mt-0.5">{project.configurations}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#737373]">Possession / RERA</p>
                      <p className="text-xs font-medium mt-0.5">
                        {project.possession}
                        {project.reraNumber ? ` · ${project.reraNumber}` : ''}
                      </p>
                    </div>
                  </div>

                  <ul className="space-y-2">
                    {project.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2.5 text-sm text-[#3A3A3A]">
                        <Check className="w-4 h-4 text-[#A6864C] shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[11px] font-mono text-[#737373]">
                    <span>Source: {project.sourceName}</span>
                    <span>Checked: {project.lastCheckedDate}</span>
                    {project.sourceUrl && (
                      <a
                        href={project.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#171717] underline hover:text-[#A6864C]"
                      >
                        Reference <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  {enquireProject === project.id ? (
                    <div className="p-4 bg-[#F8F6F1] border border-[#E9E7E2] flex flex-col sm:flex-row gap-3">
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Your phone number (optional)"
                        className="flex-1 px-3 py-2 bg-white border border-[#E9E7E2] text-sm"
                      />
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleRequestBrochure(project.name)}
                        className="px-5 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium whitespace-nowrap"
                      >
                        {submitting
                          ? 'Sending...'
                          : firebaseUser
                            ? 'Confirm Dossier Request'
                            : 'Sign In & Request'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnquireProject(null)}
                        className="px-3 py-2 text-xs text-[#666666]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setEnquireProject(project.id)}
                        className="px-5 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-medium hover:bg-[#2a2a2a] transition-colors"
                      >
                        Request Verified Dossier
                      </button>
                      <a
                        href={whatsappProjectHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-3 bg-[#C6A66B] text-[#171717] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#d5b77d] transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp Director
                      </a>
                      <Link
                        to={`/city/${project.citySlug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#A6864C] ml-auto"
                      >
                        Explore {project.city} Hub
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
};
