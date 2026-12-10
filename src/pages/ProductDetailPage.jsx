import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Heart, Minus, Plus, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getRelatedProducts } from '../services/catalogService';
import { formatBDT, formatDate, getDiscountedPrice } from '../utils/formatters';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ProductVisual from '../components/ProductVisual';
import ProductCard from '../components/ProductCard';
import { useToast } from '../context/ToastContext';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const {
    products,
    reviews,
    addToCart,
    wishlist,
    toggleWishlist,
    addProductReview,
    catalogLoading,
    catalogError,
    user,
  } = useStore();
  const { showToast } = useToast();

  const product = useMemo(() => products.find((p) => p.slug === slug), [products, slug]);
  useDocumentTitle(product ? product.name : 'Product Not Found', product?.description);

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState('description');

  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewLocation, setReviewLocation] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes?.[0] || 'Standard');
      setSelectedColor(product.colors?.[0] || 'Default');
      setQuantity(1);
    }
  }, [product]);

  const productReviews = useMemo(
    () => (product ? reviews.filter((r) => r.productId === product.id) : []),
    [reviews, product]
  );

  const related = useMemo(() => getRelatedProducts(products, product, 4), [products, product]);

  if (catalogLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Loading product from Firestore...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-zinc-900">
          {catalogError ? 'Unable to Load Product' : 'Product Not Found'}
        </h1>
        <p className="text-sm text-zinc-600">
          {catalogError || 'The product you requested could not be found or has been moved.'}
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold"
        >
          Back to Shop
        </Link>
      </div>
    );
  }

  const finalPrice = getDiscountedPrice(product.price, product.discountPercent);
  const isSaved = wishlist.includes(product.id);
  const outOfStock = product.stock <= 0;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user?.uid) {
      showToast('Please sign in to publish a review.', 'error');
      return;
    }
    if (
      reviewAuthor.trim().length < 2 ||
      reviewTitle.trim().length < 2 ||
      reviewComment.trim().length < 5
    ) {
      showToast(
        'Enter your name (min 2 chars), headline (min 2 chars), and comment (min 5 chars).',
        'error'
      );
      return;
    }
    const ok = await addProductReview({
      productId: product.id,
      author: reviewAuthor,
      location: reviewLocation,
      rating: reviewRating,
      title: reviewTitle,
      comment: reviewComment,
    });
    if (ok) {
      setReviewAuthor('');
      setReviewLocation('');
      setReviewTitle('');
      setReviewComment('');
      setReviewRating(5);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <nav className="text-xs text-zinc-500 mb-6 flex flex-wrap items-center gap-2" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-zinc-900">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to={`/category/${product.categorySlug}`} className="hover:text-zinc-900">
          {product.categoryName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-zinc-900 font-medium truncate">{product.name}</span>
      </nav>

      {/* Contiguous Product Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-24">
          <div className="group aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200">
            <ProductVisual
              image={product.image}
              svgType={product.svgType}
              alt={product.name}
            />
          </div>
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-zinc-200 pb-6">
            <p className="text-xs font-medium text-zinc-500">
              {product.brand} <span aria-hidden="true">·</span> {product.subcategory} <span aria-hidden="true">·</span>{' '}
              <span className="font-mono-data">{product.sku}</span>
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 tracking-tight">
              {product.name}
            </h1>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <div className="flex items-center gap-1.5 text-sm">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                <span className="font-semibold text-zinc-900 tabular-nums">{product.rating.toFixed(1)}</span>
                <span className="text-zinc-500 tabular-nums">({product.reviewCount} reviews)</span>
              </div>
              <span aria-hidden="true" className="text-zinc-300">|</span>
              <span className={`text-xs font-semibold ${outOfStock ? 'text-red-600' : 'text-emerald-700'}`}>
                {outOfStock ? 'Out of Stock' : `In Stock (${product.stock} available)`}
              </span>
            </div>

            <div className="flex items-baseline gap-3 pt-3">
              <span className="text-3xl font-bold text-zinc-950 tabular-nums">
                {formatBDT(finalPrice)}
              </span>
              {product.discountPercent > 0 && (
                <>
                  <span className="text-base text-zinc-400 line-through tabular-nums">
                    {formatBDT(product.price)}
                  </span>
                  <span className="text-xs font-semibold text-[#C8102E] tabular-nums">
                    Save {product.discountPercent}%
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-sm sm:text-base text-zinc-700 leading-relaxed">{product.description}</p>

          {/* Variant Selectors */}
          <div className="space-y-4">
            {product.colors?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-zinc-900 mb-2">
                  Color: <span className="font-normal text-zinc-600">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedColor === color
                          ? 'border-[#C8102E] bg-[#FDF2F4] text-[#C8102E]'
                          : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.sizes?.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-zinc-900 mb-2">
                  Option / Size: <span className="font-normal text-zinc-600">{selectedSize}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        selectedSize === size
                          ? 'border-zinc-900 bg-zinc-900 text-white'
                          : 'border-zinc-300 bg-white text-zinc-700 hover:border-zinc-500'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quantity & Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-zinc-300 rounded-lg h-11">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3 h-full text-zinc-600 hover:text-zinc-950 cursor-pointer"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-3 text-sm font-semibold tabular-nums text-zinc-900">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="px-3 h-full text-zinc-600 hover:text-zinc-950 cursor-pointer"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() =>
                addToCart(product, {
                  quantity,
                  size: selectedSize,
                  color: selectedColor,
                })
              }
              className="flex-1 min-w-[180px] h-11 px-6 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] disabled:bg-zinc-200 disabled:text-zinc-400 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>{outOfStock ? 'Out of Stock' : 'Add to Shopping Bag'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product.name)}
              className={`h-11 px-4 rounded-lg border text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isSaved
                  ? 'border-[#C8102E] bg-[#FDF2F4] text-[#C8102E]'
                  : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-500'
              }`}
              aria-label="Toggle wishlist"
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-4 space-y-2.5 text-xs text-zinc-600">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-[#C8102E] shrink-0" aria-hidden="true" />
              <span>Dhaka delivery ৳70 (24–48h) · Outside Dhaka ৳130 · Free over ৳3,000</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#C8102E] shrink-0" aria-hidden="true" />
              <span>Cash on Delivery, bKash, Nagad & Bank Transfer supported</span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Details Tabs */}
      <div className="mt-14 pt-8 border-t border-zinc-200">
        <div className="flex items-center gap-6 border-b border-zinc-200 mb-6">
          {[
            { id: 'description', label: 'Highlights & Specs' },
            { id: 'reviews', label: `Customer Reviews (${productReviews.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#C8102E] text-[#C8102E]'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === 'description' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h2 className="text-base font-bold text-zinc-900">Key Product Highlights</h2>
              <ul className="space-y-2">
                {product.highlights?.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-700">
                    <Check className="h-4 w-4 text-[#C8102E] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-3">
              <h2 className="text-base font-bold text-zinc-900">Product Specifications</h2>
              <dl className="divide-y divide-zinc-200 text-sm border-y border-zinc-200">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-zinc-500">Brand</dt>
                  <dd className="font-medium text-zinc-900">{product.brand}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-zinc-500">Category</dt>
                  <dd className="font-medium text-zinc-900">{product.categoryName}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-zinc-500">SKU</dt>
                  <dd className="font-mono-data text-zinc-900">{product.sku}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-zinc-500">Available Stock</dt>
                  <dd className="font-medium tabular-nums text-zinc-900">{product.stock} units</dd>
                </div>
              </dl>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 space-y-4">
              {productReviews.length === 0 ? (
                <p className="text-sm text-zinc-500 py-4">
                  No written reviews yet for this product. Be the first to share your experience.
                </p>
              ) : (
                productReviews.map((rev) => (
                  <article key={rev.id} className="rounded-xl border border-zinc-200 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs text-zinc-400">{formatDate(rev.createdAt)}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-zinc-900">{rev.title}</h3>
                    <p className="text-sm text-zinc-600">{rev.comment}</p>
                    <p className="text-xs text-zinc-500">
                      {rev.author} · {rev.location}
                    </p>
                  </article>
                ))
              )}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 rounded-xl border border-zinc-200 bg-zinc-50 p-5 space-y-4"
            >
              <h3 className="text-base font-bold text-zinc-900">Write a Review</h3>
              {!user?.uid && (
                <p className="text-xs text-zinc-600 rounded-lg bg-white border border-zinc-200 p-3">
                  <Link to={`/login?redirect=/product/${product.slug}`} className="font-semibold text-[#C8102E] hover:underline">
                    Sign in
                  </Link>{' '}
                  to publish a verified review to Firestore.
                </p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Your Name</label>
                  <input
                    type="text"
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    placeholder="e.g. Rafiq Ahmed"
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">City / Area</label>
                  <input
                    type="text"
                    value={reviewLocation}
                    onChange={(e) => setReviewLocation(e.target.value)}
                    placeholder="e.g. Uttara, Dhaka"
                    className="w-full h-9 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Rating</label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="w-full h-9 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Satisfactory</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Headline</label>
                <input
                  type="text"
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Summary of your experience"
                  className="w-full h-9 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Review</label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share build quality, sizing, or delivery notes..."
                  className="w-full p-3 text-sm bg-white border border-zinc-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors cursor-pointer"
              >
                Submit Review
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Related Products */}
      <section className="mt-16 pt-10 border-t border-zinc-200">
        <h2 className="font-display text-2xl font-bold text-zinc-950 mb-6">Related Products</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {related.map((item) => (
            <ProductCard key={item.id} product={item} />
          ))}
        </div>
      </section>
    </div>
  );
}
