import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  Clock,
  FileText,
  Heart,
  Mail,
  Scale,
  Shield,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';
import {
  formatBudgetRange,
  formatINR,
  formatPropertyPricing,
  formatTimestamp,
  scorePropertiesForRequirement,
} from '../lib/format';

type AccountTab =
  | 'profile'
  | 'favorites'
  | 'requirements'
  | 'officeVisits'
  | 'visits'
  | 'recent'
  | 'enquiries'
  | 'submissions';

export const AccountPage: React.FC = () => {
  const {
    authReady,
    firebaseUser,
    userProfile,
    isAdmin,
    isAgent,
    properties,
    favorites,
    recentlyViewed,
    compareList,
    userEnquiries,
    userSubmissions,
    userSiteVisits,
    userRequirements,
    userOfficeVisits,
    updateUserProfileData,
    updateSiteVisitStatus,
    updateOfficeVisitorStatus,
    deleteClientRequirement,
    signInWithGoogle,
    signOutUser,
  } = useApp();

  const [tab, setTab] = useState<AccountTab>('favorites');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userProfile) {
      setName(userProfile.name || '');
      setPhone(userProfile.phone || '');
      setCity(userProfile.city || '');
      setBio(userProfile.bio || '');
    }
  }, [userProfile]);

  const favoriteProperties = useMemo(
    () => properties.filter((p) => favorites.includes(p.id)),
    [properties, favorites]
  );

  const recentProperties = useMemo(() => {
    return recentlyViewed
      .map((id) => properties.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [properties, recentlyViewed]);

  if (!authReady) {
    return (
      <div className="py-24 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10">
        <div className="h-48 bg-white border border-[#E9E7E2] animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="py-24 max-w-xl mx-auto px-5 text-center space-y-5">
        <p className="text-xs tracking-[0.18em] uppercase text-[#A6864C] font-medium">
          AURELIA ESTATES Client Portal
        </p>
        <h1 className="font-serif text-4xl font-normal">Sign In to View Your Account</h1>
        <p className="text-sm text-[#525252] leading-relaxed">
          Access saved properties, scheduled site visits, side-by-side comparisons, tracked enquiries, and seller mandates across every device.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-sm font-medium"
          >
            Continue with Google
          </button>
          <Link
            to="/login"
            className="px-6 py-3 border border-[#171717] text-sm font-medium text-[#171717]"
          >
            Email Sign In / Register
          </Link>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await updateUserProfileData({ name, phone, city, bio });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F6F1] text-[#171717]">
      <div className="border-b border-[#E9E7E2] bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <p className="text-xs tracking-[0.16em] text-[#A6864C] font-medium">
              AURELIA ESTATES Client Portal · Role: {userProfile?.role || 'buyer'}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal mt-1.5">
              Welcome, {userProfile?.name || firebaseUser.displayName || 'Client'}
            </h1>
            <p className="text-sm text-[#525252] mt-1">{firebaseUser.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/compare"
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#E9E7E2] text-xs font-medium hover:border-[#171717] transition-colors whitespace-nowrap"
            >
              <Scale className="w-3.5 h-3.5 text-[#A6864C]" />
              Compare ({compareList.length})
            </Link>
            {isAgent && (
              <Link
                to="/agent"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#171717] text-xs font-medium hover:bg-[#171717] hover:text-[#F8F6F1] transition-colors whitespace-nowrap"
              >
                <Briefcase className="w-3.5 h-3.5" />
                Agent Desk
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium hover:bg-[#2a2a2a] transition-colors whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5 text-[#C6A66B]" />
                Admin Panel
              </Link>
            )}
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="px-4 py-2.5 border border-[#E9E7E2] text-xs font-medium text-[#8C2D2D] hover:border-[#8C2D2D] transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside className="lg:col-span-3 bg-white border border-[#E9E7E2] p-3 space-y-1">
          {[
            { id: 'favorites' as const, label: `Saved Properties (${favoriteProperties.length})`, icon: Heart },
            { id: 'requirements' as const, label: `My Requirements (${userRequirements.length})`, icon: ClipboardList },
            { id: 'officeVisits' as const, label: `Office Visits (${userOfficeVisits.length})`, icon: Building2 },
            { id: 'visits' as const, label: `Property Tours (${userSiteVisits.length})`, icon: Calendar },
            { id: 'recent' as const, label: `Recently Viewed (${recentProperties.length})`, icon: Clock },
            { id: 'enquiries' as const, label: `My Enquiries (${userEnquiries.length})`, icon: Mail },
            { id: 'submissions' as const, label: `Sell Submissions (${userSubmissions.length})`, icon: FileText },
            { id: 'profile' as const, label: 'Profile Settings', icon: UserIcon },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm text-left transition-colors ${
                  active
                    ? 'bg-[#171717] text-[#F8F6F1] font-medium'
                    : 'text-[#525252] hover:bg-[#F8F6F1] hover:text-[#171717]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C6A66B]' : 'text-[#A6864C]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9">
          {!firebaseUser.emailVerified && (
            <div className="mb-6 p-4 bg-amber-50 border border-amber-200 text-xs text-amber-950">
              Your email address is not verified yet. Please verify via the link sent to your inbox (or sign in with Google) for full Firestore sync.
            </div>
          )}

          {tab === 'favorites' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-normal">Saved Properties</h2>
                <Link to="/properties" className="text-xs font-medium text-[#A6864C] hover:underline">
                  Explore More →
                </Link>
              </div>
              {favoriteProperties.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-12 text-center">
                  <p className="font-serif text-2xl">No saved properties yet</p>
                  <p className="text-sm text-[#525252] mt-2">
                    Tap the heart icon on any listing to build your private shortlist.
                  </p>
                  <Link
                    to="/properties"
                    className="mt-5 inline-block px-5 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
                  >
                    Browse Marketplace
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {favoriteProperties.map((p) => (
                    <PropertyCard key={p.id} property={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'requirements' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-normal">My Property Requirements</h2>
                <Link to="/requirements" className="text-xs font-medium text-[#A6864C] hover:underline">
                  Post New Requirement →
                </Link>
              </div>
              {userRequirements.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-12 text-center space-y-3">
                  <p className="font-serif text-2xl">No requirements posted yet</p>
                  <p className="text-sm text-[#525252]">
                    Share your budget, preferred city, and property type for live advisor matching.
                  </p>
                  <Link
                    to="/requirements"
                    className="inline-block px-5 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
                  >
                    Post Requirement
                  </Link>
                </div>
              ) : (
                <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                  {userRequirements.map((req) => {
                    const matches = scorePropertiesForRequirement(req, properties);
                    return (
                      <div key={req.id} className="p-6 space-y-4">
                        <div className="flex flex-col sm:flex-row justify-between gap-4">
                          <div className="space-y-1.5">
                            <p className="font-mono text-xs text-[#A6864C]">
                              {req.referenceCode} · {req.listingType.toUpperCase()} · {req.city} · Status: {req.status}
                            </p>
                            <h3 className="font-serif text-xl font-medium">
                              {req.category} — {req.localities}
                            </h3>
                            <p className="text-xs text-[#5C5C5C]">
                              Budget: {formatBudgetRange(req.minBudgetInr, req.maxBudgetInr, req.listingType)} · Timeline: {req.timeline}
                            </p>
                            {req.notes && <p className="text-xs text-[#525252]">{req.notes}</p>}
                          </div>
                          <button
                            type="button"
                            onClick={() => void deleteClientRequirement(req.id)}
                            className="self-start px-3 py-1.5 border border-red-200 text-xs text-red-700 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>

                        {matches.length > 0 && (
                          <div className="pt-3 border-t border-[#E9E7E2] space-y-2">
                            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A6864C]">
                              Matched Properties ({matches.length})
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                              {matches.slice(0, 4).map(({ property: p, matchTier, reasons }) => {
                                const pr = formatPropertyPricing(p);
                                return (
                                  <Link
                                    key={p.id}
                                    to={`/property/${p.id}`}
                                    className="p-3 bg-[#F8F6F1] border border-[#E9E7E2] hover:border-[#171717] flex items-center justify-between gap-3 text-xs"
                                  >
                                    <div className="min-w-0">
                                      <p className="font-mono text-[10px] uppercase text-[#A6864C] truncate">
                                        {matchTier} · {reasons.slice(0, 2).join(' · ')}
                                      </p>
                                      <p className="font-medium text-[#171717] truncate mt-0.5">{p.title}</p>
                                      <p className="text-[#5C5C5C] truncate">
                                        {p.locality}, {p.city}
                                      </p>
                                    </div>
                                    <span className="font-mono font-semibold text-[#171717] shrink-0">
                                      {pr.primary}
                                    </span>
                                  </Link>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'officeVisits' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-normal">Office Consultation Visits</h2>
                <Link to="/office-visitors" className="text-xs font-medium text-[#A6864C] hover:underline">
                  Book Office Visit →
                </Link>
              </div>
              {userOfficeVisits.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-12 text-center space-y-3">
                  <p className="font-serif text-2xl">No office visits booked</p>
                  <p className="text-sm text-[#525252]">
                    Schedule a private consultation at our Indore Head Office or any regional desk.
                  </p>
                  <Link
                    to="/office-visitors"
                    className="inline-block px-5 py-2.5 bg-[#171717] text-[#F8F6F1] text-xs font-medium"
                  >
                    Book Office Consultation
                  </Link>
                </div>
              ) : (
                <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                  {userOfficeVisits.map((visit) => (
                    <div key={visit.id} className="p-6 flex flex-col sm:flex-row justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="font-mono text-xs text-[#A6864C]">
                          {visit.referenceCode} · {visit.scheduledDate} · {visit.scheduledTime} · {visit.status}
                        </p>
                        <h3 className="font-serif text-xl font-medium">{visit.officeBranch}</h3>
                        <p className="text-xs text-[#5C5C5C]">
                          {visit.visitPurpose} · Host: {visit.hostAgentName}
                        </p>
                        {visit.requirementSummary && (
                          <p className="text-xs text-[#525252]">{visit.requirementSummary}</p>
                        )}
                      </div>
                      {visit.status === 'Scheduled' && (
                        <button
                          type="button"
                          onClick={() => void updateOfficeVisitorStatus(visit.id, 'Cancelled')}
                          className="self-start px-3.5 py-2 border border-red-200 text-xs text-red-700 hover:bg-red-50"
                        >
                          Cancel Visit
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'visits' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl font-normal">Scheduled Site Visits</h2>
              {userSiteVisits.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-12 text-center">
                  <p className="font-serif text-2xl">No site visits scheduled</p>
                  <p className="text-sm text-[#525252] mt-2">
                    Use the Site Visit tab on any property page to book a private guided tour.
                  </p>
                </div>
              ) : (
                <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                  {userSiteVisits.map((visit) => (
                    <div key={visit.id} className="p-6 flex flex-col sm:flex-row justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-mono text-[#A6864C]">
                          {visit.visitDate} · {visit.visitTimeSlot} · Status: {visit.status}
                        </p>
                        <Link
                          to={`/property/${visit.propertyId}`}
                          className="font-serif text-xl font-medium hover:text-[#A6864C]"
                        >
                          {visit.propertyTitle}
                        </Link>
                        <p className="text-xs text-[#5C5C5C]">
                          City: {visit.city} · Advisor: {visit.agentName}
                        </p>
                        {visit.notes && (
                          <p className="text-xs text-[#525252] pt-1">{visit.notes}</p>
                        )}
                      </div>
                      {visit.status !== 'Cancelled' && visit.status !== 'Completed' && (
                        <div className="shrink-0">
                          <button
                            type="button"
                            onClick={() => void updateSiteVisitStatus(visit.id, 'Cancelled')}
                            className="px-3.5 py-2 border border-[#E9E7E2] text-xs text-red-700 hover:border-red-700"
                          >
                            Cancel Visit
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'recent' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl font-normal">Recently Viewed Properties</h2>
              {recentProperties.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-12 text-center">
                  <p className="font-serif text-2xl">No viewing history yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {recentProperties.map((p) => (
                    <PropertyCard key={p.id} property={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'enquiries' && (
            <div className="space-y-6">
              <h2 className="font-serif text-3xl font-normal">Tracked Enquiries</h2>
              {userEnquiries.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-12 text-center">
                  <p className="font-serif text-2xl">No enquiries submitted</p>
                </div>
              ) : (
                <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                  {userEnquiries.map((enq) => (
                    <div key={enq.id} className="p-6 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-serif text-xl font-medium">{enq.propertyTitle}</p>
                        <span className="text-xs font-medium text-[#A6864C]">
                          Status: {enq.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#737373] tabular-nums">
                        {enq.type === 'property' ? 'Property Enquiry' : 'General Advisory'} ·{' '}
                        {formatTimestamp(enq.createdAt)}
                      </p>
                      <p className="text-sm text-[#3A3A3A] leading-relaxed pt-1">{enq.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'submissions' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-3xl font-normal">My Sell Property Submissions</h2>
                <Link to="/sell" className="text-xs font-medium text-[#A6864C] hover:underline">
                  Submit Another →
                </Link>
              </div>
              {userSubmissions.length === 0 ? (
                <div className="bg-white border border-[#E9E7E2] p-12 text-center">
                  <p className="font-serif text-2xl">No property submissions yet</p>
                </div>
              ) : (
                <div className="bg-white border border-[#E9E7E2] divide-y divide-[#E9E7E2]">
                  {userSubmissions.map((sub) => (
                    <div key={sub.id} className="p-6 flex flex-col sm:flex-row justify-between gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs text-[#A6864C] font-medium">
                          {sub.propertyType} · {sub.city} · Status: {sub.status}
                        </p>
                        <h3 className="font-serif text-xl font-medium">{sub.location}</h3>
                        <p className="text-sm text-[#525252] line-clamp-2">{sub.description}</p>
                      </div>
                      <div className="sm:text-right shrink-0">
                        <p className="text-xs text-[#737373]">Expected Valuation</p>
                        <p className="text-lg font-semibold tabular-nums">
                          {formatINR(sub.expectedPriceInr)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'profile' && (
            <div className="bg-white border border-[#E9E7E2] p-6 sm:p-8 space-y-6">
              <h2 className="font-serif text-3xl font-normal">Profile Information</h2>
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-700">
                  {error}
                </div>
              )}
              <form onSubmit={handleSaveProfile} className="space-y-5 max-w-xl">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1.5">Phone</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#525252] mb-1.5">Preferred City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Indore, Mumbai, Bengaluru..."
                      className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">Preferences</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-3 bg-[#171717] text-[#F8F6F1] text-sm font-medium"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
