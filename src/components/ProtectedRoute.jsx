import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, authReady } = useStore();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (requireAdmin && !user.isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-full bg-[#FDF2F4] flex items-center justify-center text-[#C8102E]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-zinc-950">Administrator Access Required</h1>
        <p className="text-sm text-zinc-600">
          Your account (<span className="font-medium text-zinc-900">{user.email}</span>) does not have verified administrator privileges.
        </p>
        <Link
          to="/"
          className="inline-flex px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold"
        >
          Return to Storefront
        </Link>
      </div>
    );
  }

  return children;
}
