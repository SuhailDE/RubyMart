import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';

export default function AnnouncementBar() {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed) return null;

  return (
    <div className="bg-[#18181B] text-white text-xs h-9 flex items-center justify-center relative px-10">
      <p className="truncate text-center font-medium tracking-wide">
        Free nationwide delivery across Bangladesh on orders over{' '}
        <span className="tabular-nums font-semibold">৳3,000</span>
        <span className="hidden sm:inline"> · Use code </span>
        <Link
          to="/shop?offer=true"
          className="hidden sm:inline underline underline-offset-2 font-semibold hover:text-zinc-200 transition-colors"
        >
          RUBY10
        </Link>
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white transition-colors"
        aria-label="Dismiss announcement"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
