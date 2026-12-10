import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
      <p className="text-xs font-semibold text-[#C8102E] font-mono-data">404</p>
      <h1 className="font-display text-3xl font-bold text-zinc-950">Page Not Found</h1>
      <p className="text-sm text-zinc-600">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="pt-2 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25]"
        >
          Return Home
        </Link>
        <Link
          to="/shop"
          className="px-5 py-2.5 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
        >
          Browse Shop
        </Link>
      </div>
    </div>
  );
}
