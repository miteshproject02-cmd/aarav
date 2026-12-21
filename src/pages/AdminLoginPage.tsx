import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, KeyRound, MailCheck, UserPlus, Lock, AlertTriangle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_DIRECTOR } from '../config/officialContact';
import { EDITORIAL_BRAND_IMAGES } from '../data/sampleData';
import { BrandMark } from '../components/BrandMark';
import {
  getEnrolledMfaCount,
  resendVerificationEmail,
  resetUserPassword,
} from '../lib/firebase';
import { StaffInvite } from '../types';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteParam = searchParams.get('invite')?.trim() || '';

  const {
    authReady,
    firebaseUser,
    isAdmin,
    currentStaffRole,
    myPendingInvites,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    signOutUser,
    fetchInviteById,
    acceptStaffInvite,
  } = useApp();

  const [tab, setTab] = useState<'signin' | 'invite'>(inviteParam ? 'invite' : 'signin');
  const [inviteIdInput, setInviteIdInput] = useState(inviteParam);
  const [loadedInvite, setLoadedInvite] = useState<StaffInvite | null>(null);
  const [inviteMode, setInviteMode] = useState<'register' | 'signin'>('register');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (authReady && firebaseUser?.emailVerified && isAdmin) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [authReady, firebaseUser, isAdmin, navigate]);

  useEffect(() => {
    if (!inviteParam) return;
    setTab('invite');
    setInviteIdInput(inviteParam);
    if (firebaseUser?.emailVerified) {
      void fetchInviteById(inviteParam).then((inv) => {
        if (inv) {
          setLoadedInvite(inv);
          setEmail(inv.email);
          setFullName(inv.name);
        }
      });
    }
  }, [inviteParam, firebaseUser, fetchInviteById]);

  const checkLockout = async (targetEmail: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/check-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });
      if (res.status === 429) {
        const data = (await res.json()) as { error?: string };
        setError(data.error || 'Too many failed attempts. Please wait 15 minutes before trying again.');
        return false;
      }
      return true;
    } catch {
      return true;
    }
  };

  const recordLoginFailure = async (targetEmail: string) => {
    try {
      const res = await fetch('/api/auth/record-failure', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });
      const data = (await res.json()) as { allowed?: boolean; remainingAttempts?: number };
      if (data.allowed === false) {
        setError('Account temporarily locked for 15 minutes after 5 failed sign-in attempts.');
      } else if (typeof data.remainingAttempts === 'number' && data.remainingAttempts <= 2) {
        setInfo(`Security notice: ${data.remainingAttempts} sign-in attempt(s) remaining before lockout.`);
      }
    } catch {
      // ignore network failure on lockout check
    }
  };

  const clearLoginAttempts = async (targetEmail: string) => {
    try {
      await fetch('/api/auth/clear-attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail }),
      });
    } catch {
      // ignore
    }
  };

  const handleGoogleAdminAuth = async () => {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google authentication was cancelled.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }

    if (resetMode) {
      setBusy(true);
      try {
        await resetUserPassword(email);
        setInfo(`Password reset link sent to ${email.trim()}. Check your inbox.`);
        setResetMode(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not send password reset email.');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const allowed = await checkLockout(email.trim());
    if (!allowed) return;

    setBusy(true);
    try {
      await signInWithEmail(email.trim(), password);
      await clearLoginAttempts(email.trim());
    } catch (err) {
      await recordLoginFailure(email.trim());
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        setError('Invalid credentials. Access attempts are monitored and rate-limited.');
      } else if (msg.includes('operation-not-allowed')) {
        setError('Email/Password sign-in is disabled in Firebase Console. Use Verified Google Sign-In above.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptInviteFlow = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const activeInviteId = inviteIdInput.trim();
    if (!activeInviteId) {
      setError('Please paste your Invitation ID from the Super Admin.');
      return;
    }
    if (!firebaseUser) {
      if (!email.includes('@') || password.length < 6) {
        setError('Enter your invited email and a password (min 6 characters) or sign in with Google.');
        return;
      }
    }

    setBusy(true);
    try {
      if (!firebaseUser) {
        if (inviteMode === 'register') {
          const res = await registerWithEmail(fullName.trim() || 'Team Member', email.trim(), password);
          if (res.needsVerification) {
            setInfo('Account created! Click the verification link sent to your email, then return here to activate your staff role.');
            setBusy(false);
            return;
          }
        } else {
          await signInWithEmail(email.trim(), password);
        }
      }
      await acceptStaffInvite(activeInviteId);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to activate invitation.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setBusy(true);
    try {
      await resendVerificationEmail(firebaseUser);
      setInfo(`Verification email re-sent to ${firebaseUser.email}. Refresh after confirming.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend verification email.');
    } finally {
      setBusy(false);
    }
  };

  const mfaCount = getEnrolledMfaCount(firebaseUser);

  return (
    <div className="min-h-[88vh] grid grid-cols-1 lg:grid-cols-12 bg-[#F8F6F1] text-[#171717]">
      {/* Left Architectural Identity */}
      <div className="hidden lg:block lg:col-span-5 relative bg-[#171717] overflow-hidden">
        <img
          src={EDITORIAL_BRAND_IMAGES.commercialTower}
          alt="AURELIA ESTATES corporate command"
          className="w-full h-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171717] via-[#171717]/60 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-12 text-[#F8F6F1] space-y-5">
          <BrandMark tone="light" showTagline />
          <div className="pt-2 border-t border-white/15 space-y-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A66B]">
              Super Admin & Director Desk
            </p>
            <h2 className="font-serif text-3xl font-normal">{OFFICIAL_DIRECTOR.name}</h2>
            <p className="text-sm text-[#D6D3CD]">
              {OFFICIAL_DIRECTOR.designation} · {OFFICIAL_DIRECTOR.company} · {OFFICIAL_DIRECTOR.phoneDisplay}
            </p>
          </div>
          <div className="text-xs text-[#A3A3A3] space-y-1.5 pt-2">
            <p className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C6A66B] shrink-0" />
              Role-Based Access Control (5 Roles) & Audit Logging
            </p>
            <p className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#C6A66B] shrink-0" />
              30-Minute Inactivity Auto-Logout & Brute-Force Lockout
            </p>
          </div>
        </div>
      </div>

      {/* Right Authentication Panel */}
      <div className="lg:col-span-7 flex items-center justify-center px-5 sm:px-10 py-12">
        <div className="w-full max-w-lg space-y-6">
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#A6864C] font-semibold">
              Administrative Control Center
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-normal mt-1.5">
              AURELIA ESTATES Admin Portal
            </h1>
            <p className="text-sm text-[#525252] mt-2">
              Authorized Sign-In for {OFFICIAL_DIRECTOR.name} (Super Admin) & invited advisory staff.
            </p>
          </div>

          {/* Pending Email Verification Notice */}
          {firebaseUser && !firebaseUser.emailVerified && (
            <div className="p-5 border border-amber-300 bg-amber-50 space-y-3">
              <div className="flex items-start gap-2.5 text-amber-950 text-xs">
                <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <div>
                  <p className="font-semibold">Email Verification Required</p>
                  <p className="mt-1">
                    Signed in as <strong>{firebaseUser.email}</strong>, but your email is not yet verified. Verify via your inbox to unlock staff permissions.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleResendVerification}
                  className="px-4 py-2 bg-[#171717] text-white text-xs font-medium hover:bg-[#2b2b2b]"
                >
                  Resend Verification Email
                </button>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 border border-[#171717] text-xs font-medium"
                >
                  I Have Verified — Refresh
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-4 py-2 text-xs text-[#666666] underline"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {/* Signed-in Pending Invite Auto-Prompt */}
          {firebaseUser && firebaseUser.emailVerified && myPendingInvites.some((i) => i.status === 'Pending') && (
            <div className="p-5 border border-[#C6A66B] bg-white space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A6864C]">
                Staff Invitation Ready for {firebaseUser.email}
              </p>
              {myPendingInvites
                .filter((i) => i.status === 'Pending')
                .map((inv) => (
                  <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E7E2] pt-3">
                    <div className="text-xs">
                      <p className="font-semibold text-[#171717]">
                        {inv.staffRole} · {inv.designation}
                      </p>
                      <p className="text-[#666666]">Invited by {inv.invitedByEmail}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await acceptStaffInvite(inv.id);
                          navigate('/admin/dashboard', { replace: true });
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Activation failed.');
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="px-4 py-2 bg-[#171717] text-[#F8F6F1] text-xs font-medium hover:bg-[#2a2a2a] whitespace-nowrap"
                    >
                      Activate Role & Enter Dashboard
                    </button>
                  </div>
                ))}
            </div>
          )}

          {/* Authenticated Non-Staff Guard */}
          {firebaseUser && firebaseUser.emailVerified && !isAdmin && myPendingInvites.filter((i) => i.status === 'Pending').length === 0 && (
            <div className="p-5 border border-[#8C2D2D]/30 bg-white space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-[#8C2D2D]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">No Administrative Role Assigned</p>
                  <p className="text-[#525252] mt-1">
                    Signed in as <strong>{firebaseUser.email}</strong> (Current Role: Client/User). Administrative access requires Super Admin approval or an active Staff Invitation.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-4 py-2 bg-[#171717] text-white text-xs font-medium"
                >
                  Switch Account
                </button>
                <Link to="/account" className="px-4 py-2 border border-[#E9E7E2] text-xs font-medium">
                  Go to Client Account
                </Link>
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="grid grid-cols-2 border border-[#E9E7E2] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setTab('signin');
                setError(null);
              }}
              className={`py-2.5 text-xs font-semibold tracking-[0.08em] uppercase transition-colors flex items-center justify-center gap-2 ${
                tab === 'signin'
                  ? 'bg-[#171717] text-[#F8F6F1]'
                  : 'text-[#525252] hover:text-[#171717]'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" /> Admin Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('invite');
                setError(null);
              }}
              className={`py-2.5 text-xs font-semibold tracking-[0.08em] uppercase transition-colors flex items-center justify-center gap-2 ${
                tab === 'invite'
                  ? 'bg-[#171717] text-[#F8F6F1]'
                  : 'text-[#525252] hover:text-[#171717]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" /> Accept Invite
            </button>
          </div>

          {error && (
            <div className="p-4 border border-[#8C2D2D]/30 bg-[#8C2D2D]/5 text-xs text-[#8C2D2D] leading-relaxed">
              {error}
            </div>
          )}

          {info && (
            <div className="p-4 border border-[#C6A66B]/50 bg-white text-xs text-[#171717] leading-relaxed">
              {info}
            </div>
          )}

          {tab === 'signin' ? (
            <div className="space-y-5 bg-white border border-[#E9E7E2] p-6 sm:p-7">
              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleAdminAuth}
                className="w-full py-3.5 px-5 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors"
              >
                {busy ? 'Authenticating...' : 'Continue with Google (Verified Admin / Staff)'}
              </button>

              <div className="relative flex items-center justify-center">
                <span className="w-full border-t border-[#E9E7E2]" />
                <span className="bg-white px-3 text-xs text-[#737373] whitespace-nowrap">
                  or verified email credentials
                </span>
                <span className="w-full border-t border-[#E9E7E2]" />
              </div>

              <form onSubmit={handleEmailSignIn} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">
                    Authorized Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="director@aureliaestates.in"
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                  />
                </div>

                {!resetMode && (
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-medium text-[#525252]">Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetMode(true);
                          setError(null);
                          setInfo(null);
                        }}
                        className="text-xs text-[#A6864C] hover:underline"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 border border-[#171717] bg-white text-[#171717] text-sm font-medium hover:bg-[#171717] hover:text-[#F8F6F1] disabled:opacity-50 transition-colors"
                >
                  {busy
                    ? 'Verifying...'
                    : resetMode
                      ? 'Send Password Reset Email'
                      : 'Sign In to Admin Dashboard'}
                </button>

                {resetMode && (
                  <button
                    type="button"
                    onClick={() => setResetMode(false)}
                    className="w-full text-xs text-[#666666] hover:text-[#171717]"
                  >
                    Back to Password Sign In
                  </button>
                )}
              </form>

              <div className="pt-3 border-t border-[#E9E7E2] text-[11px] text-[#666666] flex flex-wrap items-center justify-between gap-2">
                <span>Role Status: {currentStaffRole || 'Not Signed In'}</span>
                <span>MFA Factors Enrolled: {mfaCount}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-5 bg-white border border-[#E9E7E2] p-6 sm:p-7">
              <p className="text-xs text-[#525252] leading-relaxed">
                Invitation-only onboarding. Enter your Invitation ID from Super Admin <strong>{OFFICIAL_DIRECTOR.name}</strong> to activate your designated staff role.
              </p>

              {loadedInvite && (
                <div className="p-3.5 bg-[#F8F6F1] border border-[#C6A66B]/40 text-xs space-y-1">
                  <p className="font-semibold text-[#171717]">
                    Invited as {loadedInvite.staffRole} · {loadedInvite.designation}
                  </p>
                  <p className="text-[#666666]">Issued for: {loadedInvite.email}</p>
                </div>
              )}

              <form onSubmit={handleAcceptInviteFlow} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#525252] mb-1.5">
                    Staff Invitation ID
                  </label>
                  <input
                    type="text"
                    required
                    value={inviteIdInput}
                    onChange={(e) => setInviteIdInput(e.target.value)}
                    placeholder="inv_..."
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm font-mono"
                  />
                </div>

                {!firebaseUser && (
                  <>
                    <div className="flex gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setInviteMode('register')}
                        className={`px-3 py-1.5 border ${
                          inviteMode === 'register'
                            ? 'bg-[#171717] text-white border-[#171717]'
                            : 'border-[#E9E7E2] text-[#525252]'
                        }`}
                      >
                        Create Staff Account
                      </button>
                      <button
                        type="button"
                        onClick={() => setInviteMode('signin')}
                        className={`px-3 py-1.5 border ${
                          inviteMode === 'signin'
                            ? 'bg-[#171717] text-white border-[#171717]'
                            : 'border-[#E9E7E2] text-[#525252]'
                        }`}
                      >
                        Existing Account Sign In
                      </button>
                    </div>

                    {inviteMode === 'register' && (
                      <div>
                        <label className="block text-xs font-medium text-[#525252] mb-1.5">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Your Full Name"
                          className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-[#525252] mb-1.5">
                        Invited Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="staff@aureliaestates.in"
                        className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#525252] mb-1.5">
                        Set / Enter Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full px-3.5 py-2.5 bg-[#F8F6F1] border border-[#E9E7E2] text-sm"
                      />
                    </div>
                  </>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-3 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors"
                >
                  {busy ? 'Activating Role...' : 'Activate Invitation & Enter Dashboard'}
                </button>
              </form>

              {!firebaseUser && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleAdminAuth}
                  className="w-full py-2.5 border border-[#E9E7E2] text-xs font-medium text-[#171717] hover:border-[#171717]"
                >
                  Or Continue with Invited Google Account
                </button>
              )}
            </div>
          )}

          <p className="text-xs text-[#666666] text-center">
            Client looking for properties?{' '}
            <Link to="/properties" className="text-[#A6864C] font-medium hover:underline">
              Return to AURELIA ESTATES Marketplace
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
