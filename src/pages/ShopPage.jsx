import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { filterAndSortProducts } from '../services/catalogService';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ProductCard from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/Skeletons';

const PAGE_SIZE = 8;

export default function ShopPage({ mode = 'shop' }) {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { products, categories, catalogLoading, catalogError, refreshCatalog, user } = useStore();

  const initialQuery = searchParams.get('q') || '';
  const initialOffer = searchParams.get('offer') === 'true';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(slug || 'all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [onSaleOnly, setOnSaleOnly] = useState(initialOffer);
  const [sortBy, setSortBy] = useState('featured');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(slug || 'all');
    setPage(1);
  }, [slug]);

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setOnSaleOnly(searchParams.get('offer') === 'true');
    setPage(1);
  }, [searchParams]);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === selectedCategory),
    [categories, selectedCategory]
  );

  const pageTitle =
    mode === 'search' && query
      ? `Search results for "${query}"`
      : activeCategoryObj
        ? activeCategoryObj.name
        : onSaleOnly
          ? 'Special Offers'
          : 'Shop All Products';

  useDocumentTitle(pageTitle, activeCategoryObj?.description || 'Browse the full Ruby Mart catalog.');

  const filteredProducts = useMemo(() => {
    return filterAndSortProducts(products, {
      query,
      categorySlug: selectedCategory,
      minPrice,
      maxPrice,
      inStockOnly,
      onSaleOnly,
      sortBy,
    });
  }, [products, query, selectedCategory, minPrice, maxPrice, inStockOnly, onSaleOnly, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setMinPrice('');
    setMaxPrice('');
    setInStockOnly(false);
    setOnSaleOnly(false);
    setSortBy('featured');
    setPage(1);
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const filterPanel = (
    <div className="space-y-6">
      <div>
        <label htmlFor="catalog-search" className="block text-xs font-semibold text-zinc-900 mb-2">
          Search Catalog
        </label>
        <input
          id="catalog-search"
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Name, brand, or SKU..."
          className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none"
        />
      </div>

      <div>
        <p className="text-xs font-semibold text-zinc-900 mb-2.5">Categories</p>
        <ul className="space-y-1">
          <li>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setPage(1);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#FDF2F4] text-[#C8102E] font-semibold'
                  : 'text-zinc-700 hover:bg-zinc-100'
              }`}
            >
              <span>All Categories</span>
              <span className="text-xs tabular-nums text-zinc-500">
                {products.filter((p) => p.isActive).length}
              </span>
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setPage(1);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'bg-[#FDF2F4] text-[#C8102E] font-semibold'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <span className="truncate">{cat.name}</span>
                <span className="text-xs tabular-nums text-zinc-500">{cat.productCount}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-xs font-semibold text-zinc-900 mb-2.5">Price Range (BDT)</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Min ৳"
            aria-label="Minimum price in BDT"
            className="h-9 px-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none tabular-nums"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max ৳"
            aria-label="Maximum price in BDT"
            className="h-9 px-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none tabular-nums"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-zinc-200">
        <label className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded accent-[#C8102E]"
          />
          <span>In stock only</span>
        </label>
        <label className="flex items-center gap-2.5 text-sm text-zinc-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onSaleOnly}
            onChange={(e) => {
              setOnSaleOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded accent-[#C8102E]"
          />
          <span>Discounted offers only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full py-2 px-3 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav className="text-xs text-zinc-500 mb-4 flex items-center gap-2" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-zinc-900">Home</Link>
        <span aria-hidden="true">/</span>
        <span className="text-zinc-900 font-medium">{pageTitle}</span>
      </nav>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
            {pageTitle}
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            {activeCategoryObj?.description ||
              'Explore authentic products with transparent BDT pricing and nationwide delivery.'}
          </p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-800 bg-white"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filters</span>
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-medium text-zinc-500 whitespace-nowrap">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 text-sm bg-white border border-zinc-300 rounded-lg text-zinc-900 focus:border-[#C8102E] focus:outline-none"
            >
              <option value="featured">Featured</option>
              <option value="popular">Most Popular</option>
              <option value="newest">Newest Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
        <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

        <div className="lg:col-span-9 space-y-8">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <p className="tabular-nums">
              Showing {paginatedProducts.length} of {filteredProducts.length} products
            </p>
            {(query || minPrice || maxPrice || inStockOnly || onSaleOnly || selectedCategory !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#C8102E] font-semibold hover:underline cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : catalogError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-10 text-center space-y-3">
              <p className="text-base font-semibold text-red-900">Unable to load products from Firestore</p>
              <p className="text-sm text-red-700 max-w-md mx-auto">{catalogError}</p>
              <button
                type="button"
                onClick={refreshCatalog}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-12 text-center space-y-3">
              <p className="text-base font-semibold text-zinc-900">No products in Firestore yet</p>
              <p className="text-sm text-zinc-600 max-w-md mx-auto">
                The catalog loads exclusively from Firestore (rubymart-e0c92). Seed or create products in the Admin Dashboard to populate the storefront.
              </p>
              {user?.isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25]"
                >
                  Open Admin Dashboard
                </Link>
              )}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-12 text-center space-y-3">
              <p className="text-base font-semibold text-zinc-900">No products match your filters</p>
              <p className="text-sm text-zinc-600 max-w-md mx-auto">
                Try broadening your price range, clearing the search term, or switching categories.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {paginatedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </button>
              <span className="px-3 text-sm font-medium text-zinc-700 tabular-nums">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-zinc-300 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFiltersOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-80 max-w-[85vw] bg-white h-full p-5 overflow-y-auto shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h2 className="text-base font-bold text-zinc-900">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {filterPanel}
          </aside>
        </div>
      )}
    </div>
  );
}
