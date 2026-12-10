import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Copy, RotateCcw, ShieldCheck, Star, Truck, Wallet } from 'lucide-react';
import { HERO_BANNER } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ProductCard from '../components/ProductCard';
import ProductVisual from '../components/ProductVisual';
import { ProductCardSkeleton } from '../components/Skeletons';
import { useToast } from '../context/ToastContext';

const COLLECTION_TABS = [
  { id: 'trending', label: 'Trending' },
  { id: 'bestSeller', label: 'Best Sellers' },
  { id: 'newArrival', label: 'New Arrivals' },
  { id: 'offers', label: 'Special Offers' },
];

export default function HomePage() {
  useDocumentTitle(
    'Your Everyday Shopping Destination',
    'Shop electronics, fashion, home & kitchen, beauty, and groceries at Ruby Mart with delivery across Bangladesh.'
  );

  const {
    categories,
    products,
    reviews,
    banners,
    catalogLoading,
    catalogError,
    seededInFirestore,
    refreshCatalog,
    user,
  } = useStore();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('trending');
  const [copiedCode, setCopiedCode] = useState(null);

  const displayedProducts = useMemo(() => {
    const active = products.filter((p) => p.isActive);
    if (activeTab === 'offers') {
      return active.filter((p) => p.discountPercent > 0).slice(0, 8);
    }
    return active.filter((p) => Boolean(p[activeTab])).slice(0, 8);
  }, [products, activeTab]);

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(`Promo code ${code} copied.`);
      window.setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      showToast(`Use promo code ${code} at checkout.`, 'info');
    }
  };

  return (
    <div>
      {/* Hero Split Showcase */}
      <section className="border-b border-zinc-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs font-semibold tracking-wide text-[#C8102E]">
                {HERO_BANNER.kicker}
              </p>
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-zinc-950 leading-[1.12]">
                {HERO_BANNER.title}
              </h1>
              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                {HERO_BANNER.subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={HERO_BANNER.ctaHref}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{HERO_BANNER.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#categories"
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-zinc-800 hover:text-[#C8102E] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{HERO_BANNER.secondaryLabel}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200 aspect-[16/10] lg:aspect-auto lg:h-full min-h-[300px]">
                <img
                  src={HERO_BANNER.image}
                  alt="Ruby Mart curated everyday lifestyle collection"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Trust Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mt-10 pt-8 border-t border-zinc-200">
            <div className="flex items-start gap-3">
              <Truck className="h-5 w-5 text-[#C8102E] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-zinc-900">64-District Delivery</p>
                <p className="text-xs text-zinc-500 mt-0.5">Free over ৳3,000 nationwide</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-[#C8102E] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-zinc-900">Verified Authenticity</p>
                <p className="text-xs text-zinc-500 mt-0.5">Direct brand & local maker stock</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Wallet className="h-5 w-5 text-[#C8102E] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-zinc-900">Flexible Payments</p>
                <p className="text-xs text-zinc-500 mt-0.5">COD, bKash, Nagad & Bank</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RotateCcw className="h-5 w-5 text-[#C8102E] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-zinc-900">7-Day Easy Returns</p>
                <p className="text-xs text-zinc-500 mt-0.5">Hassle-free exchange guarantee</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Categories (10 Categories) */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
              Shop by Category
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              Ten everyday departments curated for modern households in Bangladesh.
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#C8102E] hover:text-[#A40D25] whitespace-nowrap shrink-0"
          >
            <span>Browse Full Catalog</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {catalogError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-red-900">Unable to load Firestore catalog</p>
              <p className="text-xs text-red-700 mt-1">{catalogError}</p>
            </div>
            <button
              type="button"
              onClick={refreshCatalog}
              className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A40D25] cursor-pointer shrink-0"
            >
              Retry Firestore
            </button>
          </div>
        ) : !catalogLoading && categories.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-zinc-900">
              No categories found in Firestore yet.
            </p>
            <p className="text-xs text-zinc-600 max-w-lg mx-auto">
              Ruby Mart loads exclusively from Cloud Firestore (project rubymart-e0c92).{' '}
              {!seededInFirestore && 'An admin can seed the initial catalog or add categories from the Admin Dashboard.'}
            </p>
            {user?.isAdmin && (
              <Link
                to="/admin"
                className="inline-flex px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A40D25]"
              >
                Open Admin Dashboard
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-5">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="group bg-white rounded-xl border border-zinc-200 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm"
              >
                <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
                  <ProductVisual
                    image={category.image}
                    svgType={category.svgType}
                    alt={category.name}
                  />
                </div>
                <div className="p-3.5">
                  <h3 className="text-sm font-semibold text-zinc-900 group-hover:text-[#C8102E] transition-colors truncate">
                    {category.name}
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                    {category.productCount} {category.productCount === 1 ? 'product' : 'products'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Curated Collections (Trending / Best Sellers / New Arrivals / Special Offers) */}
      <section className="bg-zinc-50 border-y border-zinc-200 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
                Curated Storefront
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Filter our featured catalog across trending picks, best sellers, new arrivals, and offers.
              </p>
            </div>

            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-zinc-200/75 rounded-lg self-start"
              role="tablist"
              aria-label="Product collections"
            >
              {COLLECTION_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-zinc-900">
                {catalogError
                  ? `Firestore error: ${catalogError}`
                  : products.length === 0
                    ? 'No products are published in Firestore yet.'
                    : 'No products match this collection tab right now.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-10 text-center">
            <Link
              to={activeTab === 'offers' ? '/shop?offer=true' : '/shop'}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-zinc-300 bg-white text-sm font-semibold text-zinc-900 hover:border-zinc-900 transition-colors"
            >
              <span>View All Products</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Promotional Editorial Banners */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {banners.filter((b) => b.isActive !== false).map((promo, index) => (
            <div
              key={promo.id}
              className={`rounded-2xl p-8 flex flex-col justify-between gap-6 border ${
                index === 0
                  ? 'bg-[#18181B] text-white border-zinc-900'
                  : 'bg-[#FDF2F4] text-zinc-900 border-[#C8102E]/20'
              }`}
            >
              <div className="space-y-2">
                <p
                  className={`text-xs font-semibold tracking-wide ${
                    index === 0 ? 'text-zinc-400' : 'text-[#C8102E]'
                  }`}
                >
                  Seasonal Highlight
                </p>
                <h3 className="font-display text-2xl font-bold tracking-tight">{promo.title}</h3>
                <p
                  className={`text-sm leading-relaxed max-w-md ${
                    index === 0 ? 'text-zinc-300' : 'text-zinc-700'
                  }`}
                >
                  {promo.subtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <Link
                  to={promo.href}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    index === 0
                      ? 'bg-white text-zinc-950 hover:bg-zinc-200'
                      : 'bg-[#C8102E] text-white hover:bg-[#A40D25]'
                  }`}
                >
                  <span>{promo.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => handleCopyCode(promo.code)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-mono-data border transition-colors cursor-pointer ${
                    index === 0
                      ? 'border-zinc-700 text-zinc-200 hover:border-zinc-500'
                      : 'border-[#C8102E]/30 text-[#C8102E] bg-white hover:bg-zinc-50'
                  }`}
                >
                  <span>Code: {promo.code}</span>
                  {copiedCode === promo.code ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <div className="border-t border-zinc-200 pt-14">
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
              Verified Shopper Reviews
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              Recent feedback from Ruby Mart deliveries across Dhaka, Chattogram, and Sylhet.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {reviews.slice(0, 4).map((review) => (
              <article
                key={review.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-0.5 text-amber-400" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                  <h3 className="text-sm font-semibold text-zinc-900">{review.title}</h3>
                  <p className="text-sm text-zinc-600 leading-relaxed">{review.comment}</p>
                </div>
                <div className="pt-3 border-t border-zinc-100 text-xs text-zinc-500">
                  <p className="font-semibold text-zinc-900">{review.author}</p>
                  <p>{review.location}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
