import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import ProductVisual from './ProductVisual';
import { useStore } from '../context/StoreContext';
import { formatBDT, getDiscountedPrice } from '../utils/formatters';

export default function ProductCard({ product }) {
  const { addToCart, wishlist, toggleWishlist } = useStore();
  const isSaved = wishlist.includes(product.id);
  const finalPrice = getDiscountedPrice(product.price, product.discountPercent);
  const hasDiscount = product.discountPercent > 0;
  const outOfStock = product.stock <= 0;

  return (
    <article className="group bg-white rounded-xl border border-zinc-200 overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-zinc-100 overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ProductVisual
            image={product.image}
            svgType={product.svgType}
            alt={product.name}
          />
        </Link>

        {hasDiscount && !outOfStock && (
          <span className="absolute top-3 left-3 bg-[#C8102E] text-white text-[11px] font-semibold px-2 py-0.5 rounded tabular-nums">
            -{product.discountPercent}%
          </span>
        )}
        {outOfStock && (
          <span className="absolute top-3 left-3 bg-zinc-900 text-white text-[11px] font-semibold px-2 py-0.5 rounded">
            Out of Stock
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product.name)}
          className={`absolute top-3 right-3 h-8 w-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#C8102E] text-white'
              : 'bg-white/90 text-zinc-700 hover:text-[#C8102E] border border-zinc-200'
          }`}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-500 truncate">
            {product.categoryName} <span aria-hidden="true">·</span> {product.brand}
          </p>
          <Link to={`/product/${product.slug}`} className="block">
            <h3 className="text-sm sm:text-base font-semibold text-zinc-900 leading-snug line-clamp-2 group-hover:text-[#C8102E] transition-colors">
              {product.name}
            </h3>
          </Link>
          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
            <span className="font-medium tabular-nums">{product.rating.toFixed(1)}</span>
            <span className="text-zinc-400 tabular-nums">({product.reviewCount})</span>
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-base font-bold text-zinc-950 tabular-nums">
              {formatBDT(finalPrice)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-zinc-400 line-through tabular-nums">
                {formatBDT(product.price)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, { quantity: 1 })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 text-white hover:bg-[#C8102E] disabled:bg-zinc-200 disabled:text-zinc-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{outOfStock ? 'Unavailable' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
