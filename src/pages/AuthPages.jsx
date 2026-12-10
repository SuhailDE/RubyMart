import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../context/ToastContext';
import { isValidEmail } from '../utils/validators';
import {
  loginWithEmail,
  loginWithGoogle,
  registerWithEmail,
  resetPasswordEmail,
} from '../services/authService';

function getSafeRedirect(searchParams) {
  const rawRedirect = searchParams.get('redirect') || '/account';
  return rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/account';
}

function formatAuthError(error) {
  const code = error?.code || '';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return 'Incorrect email or password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists.';
  }
  if (code === 'auth/weak-password') {
    return 'Password should be at least 6 characters.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Popups are blocked in this browser. Redirecting to Google sign-in...';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Domain "${window.location.hostname}" is not added to Firebase Console Authorized Domains.`;
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account already exists with this email using a different sign-in method.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in provider is not enabled yet in Firebase Console Authentication.';
  }
  return error?.message || 'Authentication failed. Please try again.';
}

export function LoginPage() {
  useDocumentTitle('Sign In', 'Sign in to your Ruby Mart customer account.');
  const { user, authReady } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const explicitRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirect(searchParams);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authReady && user) {
      const destination = !explicitRedirect && user.isAdmin ? '/admin' : redirectTarget;
      navigate(destination, { replace: true });
    }
  }, [authReady, user, navigate, redirectTarget, explicitRedirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email) || password.length < 6) {
      showToast('Enter a valid email and password (at least 6 characters).', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const profile = await loginWithEmail({ email, password });
      showToast(`Signed in as ${profile.displayName}.`);
      navigate(!explicitRedirect && profile.isAdmin ? '/admin' : redirectTarget);
    } catch (error) {
      showToast(formatAuthError(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    try {
      const result = await loginWithGoogle();
      if (result?.redirecting) return;
      showToast(`Signed in as ${result.displayName}.`);
      navigate(!explicitRedirect && result.isAdmin ? '/admin' : redirectTarget);
    } catch (error) {
      showToast(formatAuthError(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-zinc-200 bg-white p-7 space-y-6 shadow-xs">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-zinc-950">Sign in to Ruby Mart</h1>
          <p className="text-sm text-zinc-600">
            Access your saved addresses, wishlist, and Firestore order tracking.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-zinc-700">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-[#C8102E] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-10 pl-3 pr-10 text-sm border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none"
                required
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="pt-2 border-t border-zinc-200 space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleLogin}
            className="w-full py-2.5 px-4 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
          <p className="text-xs text-center text-zinc-600">
            New to Ruby Mart?{' '}
            <Link
              to={
                redirectTarget !== '/account'
                  ? `/register?redirect=${encodeURIComponent(redirectTarget)}`
                  : '/register'
              }
              className="font-semibold text-[#C8102E] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  useDocumentTitle('Create Account', 'Register for a Ruby Mart shopping account.');
  const { user, authReady } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const explicitRedirect = searchParams.get('redirect');
  const redirectTarget = getSafeRedirect(searchParams);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (authReady && user) {
      const destination = !explicitRedirect && user.isAdmin ? '/admin' : redirectTarget;
      navigate(destination, { replace: true });
    }
  }, [authReady, user, navigate, redirectTarget, explicitRedirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2 || !isValidEmail(email)) {
      showToast('Enter your full name and a valid email address.', 'error');
      return;
    }
    if (password.length < 6 || password !== confirm) {
      showToast('Passwords must match and be at least 6 characters.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const profile = await registerWithEmail({ name, email, password });
      showToast('Account created and synced.');
      navigate(!explicitRedirect && profile?.isAdmin ? '/admin' : redirectTarget);
    } catch (error) {
      showToast(formatAuthError(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setSubmitting(true);
    try {
      const result = await loginWithGoogle();
      if (result?.redirecting) return;
      showToast(`Signed in as ${result.displayName}.`);
      navigate(!explicitRedirect && result.isAdmin ? '/admin' : redirectTarget);
    } catch (error) {
      showToast(formatAuthError(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-zinc-200 bg-white p-7 space-y-6 shadow-xs">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-zinc-950">Create an Account</h1>
          <p className="text-sm text-zinc-600">Save delivery addresses and track orders across devices.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Nusrat Jahan"
              className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Confirm Password</label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password"
              className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg"
              required
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="pt-2 border-t border-zinc-200 space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignUp}
            className="w-full py-2.5 px-4 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 transition-colors cursor-pointer"
          >
            Continue with Google
          </button>
          <p className="text-xs text-center text-zinc-600">
            Already registered?{' '}
            <Link
              to={
                redirectTarget !== '/account'
                  ? `/login?redirect=${encodeURIComponent(redirectTarget)}`
                  : '/login'
              }
              className="font-semibold text-[#C8102E] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  useDocumentTitle('Reset Password', 'Reset your Ruby Mart account password.');
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      showToast('Enter a valid email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await resetPasswordEmail(email);
      setSent(true);
      showToast('Password reset email sent.');
    } catch (error) {
      showToast(formatAuthError(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-zinc-200 bg-white p-7 space-y-5 shadow-xs">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-zinc-950">Forgot Password</h1>
          <p className="text-sm text-zinc-600">
            Enter your account email to receive a Firebase password reset link.
          </p>
        </div>

        {sent ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900 space-y-2">
            <p className="font-semibold">Reset email sent</p>
            <p>
              Check the inbox for <span className="font-medium">{email}</span> for password reset instructions.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg"
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        <p className="text-xs text-center text-zinc-600">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-[#C8102E] hover:underline">
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
