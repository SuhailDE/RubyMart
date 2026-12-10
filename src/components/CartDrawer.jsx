import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatBDT } from '../utils/formatters';
import ProductVisual from './ProductVisual';

export default function CartDrawer() {
  const {
    cart,
    cartCount,
    cartSubtotal,
    storeSettings,
    isCartOpen,
    setIsCartOpen,
    updateCartQuantity,
    removeFromCart,
  } = useStore();

  if (!isCartOpen) return null;

  const freeShippingTarget = Number(storeSettings?.freeDeliveryThreshold ?? 3000);
  const remainingForFreeShipping = Math.max(0, freeShippingTarget - cartSubtotal);
  const progressPercent =
    freeShippingTarget > 0
      ? Math.min(100, Math.round((cartSubtotal / freeShippingTarget) * 100))
      : 100;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-black/45 transition-opacity"
        onClick={() => setIsCartOpen(false)}
        aria-hidden="true"
      />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="px-6 h-16 border-b border-zinc-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#C8102E]" aria-hidden="true" />
            <h2 className="text-base font-bold text-zinc-900">
              Shopping Bag <span className="text-zinc-500 font-normal tabular-nums">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg cursor-pointer"
            aria-label="Close bag drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-zinc-50 border-b border-zinc-200">
          <p className="text-xs text-zinc-700 font-medium mb-2">
            {remainingForFreeShipping === 0
              ? 'Your order qualifies for free nationwide delivery.'
              : `Add ${formatBDT(remainingForFreeShipping)} more for free nationwide delivery.`}
          </p>
          <div className="h-1.5 w-full bg-zinc-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#C8102E] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-zinc-100">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="h-14 w-14 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-semibold text-zinc-900">Your shopping bag is empty</p>
                <p className="text-sm text-zinc-500 max-w-xs">
                  Explore electronics, apparel, homeware, and pantry essentials.
                </p>
              </div>
              <Link
                to="/shop"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors"
              >
                Start Shopping
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div key={item.key} className="py-4 flex gap-4">
                <Link
                  to={`/product/${item.product.slug}`}
                  onClick={() => setIsCartOpen(false)}
                  className="w-20 h-16 rounded-lg overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200"
                >
                  <ProductVisual
                    image={item.product.image}
                    svgType={item.product.svgType}
                    alt={item.product.name}
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/product/${item.product.slug}`}
                      onClick={() => setIsCartOpen(false)}
                      className="text-sm font-semibold text-zinc-900 hover:text-[#C8102E] line-clamp-2"
                    >
                      {item.product.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      className="p-1 text-zinc-400 hover:text-red-600 transition-colors shrink-0 cursor-pointer"
                      aria-label={`Remove ${item.product.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs text-zinc-500 mt-0.5">
                    {item.color} · {item.size}
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        className="p-1.5 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums text-zinc-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        className="p-1.5 text-zinc-600 hover:text-zinc-900 cursor-pointer"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-bold text-zinc-900 tabular-nums">
                      {formatBDT(item.lineTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 border-t border-zinc-200 bg-white space-y-3 shrink-0">
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-600">Subtotal</span>
              <span className="text-base font-bold text-zinc-950 tabular-nums">
                {formatBDT(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-zinc-500">
              Promo codes and regional Bangladesh delivery rates calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/cart"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex items-center justify-center py-2.5 px-4 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-900 hover:bg-zinc-50 transition-colors"
              >
                View Cart
              </Link>
              <Link
                to="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="inline-flex items-center justify-center py-2.5 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors"
              >
                Checkout
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
