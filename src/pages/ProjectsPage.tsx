import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, ExternalLink } from 'lucide-react';
import { LANDMARK_PROJECTS } from '../data/sampleData';
import { useApp } from '../context/AppContext';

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
        status: e.status || 'Active Development',
        priceNote: 'Contact advisory for verified pricing',
        configurations: e.category || 'Mixed Configurations',
        possession: 'Verify with Advisory',
        sourceName: 'Admin Directory',
        sourceUrl: e.sourceUrl || '',
        lastCheckedDate: new Date().toISOString().slice(0, 10),
        verificationStatus: 'Pending' as const,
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
        message: `Requesting verified inventory, RERA documentation, and current pricing schedule for ${projectName}.`,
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
            Landmark Developments · Pan-India Directory
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal max-w-3xl leading-tight">
            Established Commercial Parks & Residential Enclaves
          </h1>
          <p className="mt-4 text-sm sm:text-base text-[#525252] max-w-2xl leading-relaxed">
            Real Indian commercial complexes and gated luxury villa developments with verified public addresses, developer attribution, and transparent verification notices.
          </p>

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
        {filtered.map((project) => (
          <article
            key={project.id}
            className="bg-white border border-[#E9E7E2] grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            {/* Minimal Architectural Typographic Project Plate */}
            <div className="lg:col-span-5 bg-[#171717] text-[#F8F6F1] p-7 sm:p-9 flex flex-col justify-between">
              <div className="border border-[#C6A66B]/45 h-full p-6 flex flex-col justify-between min-h-[260px]">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.18em] text-[#C6A66B]">
                  <span>{project.city}</span>
                  <span>{project.categoryGroup}</span>
                </div>
                <div className="my-6">
                  <h2 className="font-serif text-3xl sm:text-4xl font-normal leading-tight">
                    {project.name}
                  </h2>
                  <p className="mt-2 text-xs text-[#F8F6F1]/70">
                    Developer: {project.developer}
                  </p>
                </div>
                <div className="pt-4 border-t border-white/15 flex items-center justify-between text-[11px] font-mono text-[#F8F6F1]/60">
                  <span>{project.pinCode ? `PIN ${project.pinCode}` : project.locality}</span>
                  <span>{project.verificationStatus}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs text-[#A6864C] font-medium">
                  {project.city} · {project.locality} · {project.status}
                </p>
                <p className="text-sm text-[#525252] leading-relaxed">{project.summary}</p>
                <p className="text-xs text-[#737373]">{project.address}</p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#E9E7E2]">
                  <div>
                    <p className="text-[11px] text-[#737373]">Indicative Pricing</p>
                    <p className="text-xs font-mono font-semibold mt-0.5 text-[#171717]">
                      {project.priceNote}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#737373]">Configurations</p>
                    <p className="text-xs font-medium mt-0.5">{project.configurations}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#737373]">Possession</p>
                    <p className="text-xs font-medium mt-0.5">{project.possession}</p>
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
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setEnquireProject(project.id)}
                      className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-xs font-medium hover:bg-[#2a2a2a] transition-colors"
                    >
                      Request Verified Dossier
                    </button>
                    <Link
                      to={`/city/${project.citySlug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#A6864C]"
                    >
                      Explore {project.city} Hub
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </article>
        ))}
      </section>
    </main>
  );
};
