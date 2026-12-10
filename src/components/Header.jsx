import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import BrandMark from './BrandMark';
import { useStore } from '../context/StoreContext';

export default function Header() {
  const { cartCount, wishlist, user, setIsCartOpen, categories } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) {
      navigate('/shop');
    } else {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    }
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 py-1 border-b-2 ${
      isActive
        ? 'text-[#C8102E] border-[#C8102E]'
        : 'text-zinc-700 border-transparent hover:text-zinc-950 hover:border-zinc-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 -ml-2 text-zinc-700 hover:text-zinc-950 rounded-lg focus-visible:outline-2 focus-visible:outline-[#C8102E]"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" aria-label="Ruby Mart Home">
            <BrandMark />
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-6" aria-label="Primary navigation">
          <NavLink to="/shop" className={navLinkClass}>
            Shop All
          </NavLink>
          <NavLink to="/category/electronics" className={navLinkClass}>
            Electronics
          </NavLink>
          <NavLink to="/category/fashion-clothing" className={navLinkClass}>
            Fashion
          </NavLink>
          <NavLink to="/category/home-kitchen" className={navLinkClass}>
            Home & Kitchen
          </NavLink>
          <NavLink to="/shop?offer=true" className="text-sm font-medium text-[#C8102E] hover:text-[#A40D25] whitespace-nowrap shrink-0 transition-colors">
            Special Offers
          </NavLink>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3 flex-1 lg:flex-initial justify-end">
          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative w-60 xl:w-72">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products, brands..."
              aria-label="Search products"
              className="w-full h-10 pl-9 pr-3 text-sm bg-zinc-100 border border-transparent rounded-lg text-zinc-900 placeholder:text-zinc-500 focus:bg-white focus:border-zinc-300 focus:outline-none transition-colors"
            />
          </form>

          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="md:hidden p-2.5 text-zinc-700 hover:text-zinc-950 rounded-lg"
            aria-label="Toggle search"
          >
            <Search className="h-5 w-5" />
          </button>

          <Link
            to="/wishlist"
            className="relative p-2.5 text-zinc-700 hover:text-[#C8102E] rounded-lg transition-colors shrink-0"
            aria-label={`Wishlist (${wishlist.length} items)`}
          >
            <Heart className="h-5 w-5" />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-zinc-900 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {wishlist.length}
              </span>
            )}
          </Link>

          <Link
            to={user ? (user.isAdmin ? '/admin' : '/account') : '/login'}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-2 text-sm font-medium text-zinc-700 hover:text-zinc-950 rounded-lg hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0"
            aria-label={user ? (user.isAdmin ? 'Admin Dashboard' : 'My Account') : 'Sign in'}
          >
            <User className="h-4 w-4" />
            <span className="max-w-[96px] truncate">{user ? user.displayName : 'Sign In'}</span>
            {user?.isAdmin && (
              <span className="px-1.5 py-0.5 rounded bg-[#C8102E] text-white text-[10px] font-bold">
                Admin
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`Shopping bag with ${cartCount} items`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Bag</span>
            <span className="tabular-nums font-semibold">({cartCount})</span>
          </button>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-3">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search electronics, fashion, grocery..."
              className="flex-1 h-10 px-3 text-sm bg-zinc-100 rounded-lg text-zinc-900 placeholder:text-zinc-500 focus:bg-white focus:border focus:border-zinc-300 focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="h-10 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold shrink-0"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-80 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between px-5 h-16 border-b border-zinc-200 shrink-0">
              <BrandMark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-6 flex-1">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-zinc-500 tracking-wide mb-2">Browse Store</p>
                <Link
                  to="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 text-sm font-semibold text-zinc-900 border-b border-zinc-100"
                >
                  Shop All Products
                </Link>
                <Link
                  to="/shop?offer=true"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 text-sm font-semibold text-[#C8102E] border-b border-zinc-100"
                >
                  Special Offers
                </Link>
                <Link
                  to="/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 text-sm font-medium text-zinc-700 border-b border-zinc-100"
                >
                  My Orders
                </Link>
                <Link
                  to={user ? (user.isAdmin ? '/admin' : '/account') : '/login'}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-2.5 text-sm font-medium text-zinc-700 border-b border-zinc-100"
                >
                  {user ? `Account (${user.displayName})` : 'Sign In / Register'}
                </Link>
                {user?.isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between py-2.5 text-sm font-semibold text-[#C8102E] border-b border-zinc-100"
                  >
                    <span>Admin Dashboard</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#C8102E] text-white text-[10px] font-bold">
                      Admin
                    </span>
                  </Link>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-zinc-500 tracking-wide mb-2">All Categories</p>
                <ul className="space-y-1">
                  {categories.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between py-2 text-sm text-zinc-700 hover:text-[#C8102E]"
                      >
                        <span>{cat.name}</span>
                        <span className="text-xs text-zinc-400 tabular-nums">{cat.productCount}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}
