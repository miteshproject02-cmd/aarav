import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { EDITORIAL_BRAND_IMAGES } from '../data/sampleData';
import { BrandMark } from '../components/BrandMark';

export const AuthPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { firebaseUser, isAdmin, signInWithGoogle, signInWithEmail, registerWithEmail } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>(
    location.pathname === '/register' ? 'register' : 'login'
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    setMode(location.pathname === '/register' ? 'register' : 'login');
    setError(null);
    setInfo(null);
  }, [location.pathname]);

  useEffect(() => {
    if (firebaseUser && firebaseUser.emailVerified) {
      navigate(isAdmin ? '/admin/dashboard' : '/account', { replace: true });
    }
  }, [firebaseUser, isAdmin, navigate]);

  const handleGoogle = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or could not be completed.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'register') {
        const res = await registerWithEmail(name.trim(), email.trim(), password);
        if (res.needsVerification) {
          setInfo(
            'Account created! Please open the verification link sent to your email, then sign in — or use Continue with Google for instant verified access.'
          );
        } else {
          navigate('/account');
        }
      } else {
        await signInWithEmail(email.trim(), password);
        navigate('/account');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setError(
          'Email/Password sign-in is not yet enabled in the Firebase Console for this project. Use "Continue with Google" below for immediate access.'
        );
      } else if (msg.includes('email-already-in-use')) {
        setError('An account with this email already exists. Try signing in instead.');
      } else if (msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        setError('Invalid email or password. Please check your credentials and try again.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-[85vh] grid grid-cols-1 lg:grid-cols-12 bg-[#F8F6F1] text-[#171717]">
      {/* Architectural Left Panel */}
      <div className="hidden lg:block lg:col-span-6 relative bg-[#171717] overflow-hidden">
        <img
          src={EDITORIAL_BRAND_IMAGES.delhiEstate}
          alt="AURELIA ESTATES luxury architectural identity"
          className="w-full h-full object-cover opacity-80"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#171717]/90 via-[#171717]/35 to-transparent"
        />
        <div className="absolute inset-x-0 bottom-0 p-14 text-[#F8F6F1] space-y-4">
          <BrandMark tone="light" showTagline />
          <p className="font-serif text-3xl leading-snug max-w-md pt-2">
            Private access to verified residences, commercial office portfolios, and direct regional advisory across 12 Indian cities.
          </p>
        </div>
      </div>

      {/* Form Panel */}
      <div className="lg:col-span-6 flex items-center justify-center px-5 sm:px-10 py-14">
        <div className="w-full max-w-md space-y-7">
          <div>
            <p className="text-xs tracking-[0.16em] text-[#A6864C] font-medium">Client Portal</p>
            <h1 className="font-serif text-4xl font-normal mt-2">
              {mode === 'login' ? 'Sign In to AURELIA ESTATES' : 'Create Your Account'}
            </h1>
            <p className="text-sm text-[#525252] mt-2">
              Save properties, compare listings side by side, book site visits, or manage mandates.
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 border border-[#E9E7E2] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2.5 text-xs font-semibold tracking-[0.06em] transition-colors ${
                mode === 'login'
                  ? 'bg-[#171717] text-[#F8F6F1]'
                  : 'text-[#525252] hover:text-[#171717]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2.5 text-xs font-semibold tracking-[0.06em] transition-colors ${
                mode === 'register'
                  ? 'bg-[#171717] text-[#F8F6F1]'
                  : 'text-[#525252] hover:text-[#171717]'
              }`}
            >
              Register
            </button>
          </div>

          {/* Primary Verified Google Auth */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogle}
            className="w-full py-3.5 px-5 bg-[#171717] text-[#F8F6F1] text-sm font-medium hover:bg-[#2a2a2a] disabled:opacity-50 transition-colors"
          >
            {busy ? 'Connecting...' : 'Continue with Google (Instant Verified Access)'}
          </button>

          <div className="relative flex items-center justify-center">
            <span className="w-full border-t border-[#E9E7E2]" />
            <span className="bg-[#F8F6F1] px-3 text-xs text-[#737373] whitespace-nowrap">
              or with email & password
            </span>
            <span className="w-full border-t border-[#E9E7E2]" />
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

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#525252] mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.in"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525252] mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 bg-white border border-[#E9E7E2] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 border border-[#171717] bg-white text-[#171717] text-sm font-medium hover:bg-[#171717] hover:text-[#F8F6F1] disabled:opacity-50 transition-colors"
            >
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign In with Email' : 'Create Account'}
            </button>
          </form>

          <div className="space-y-2 text-xs text-[#666666] text-center">
            <p>
              Looking to list an estate?{' '}
              <Link to="/sell" className="text-[#A6864C] font-medium hover:underline">
                Visit Sell With Us
              </Link>
            </p>
            <p>
              Owner or authorized staff?{' '}
              <Link to="/admin/login" className="text-[#171717] font-semibold hover:underline">
                Open Admin Panel Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
