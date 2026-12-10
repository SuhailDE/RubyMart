import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { calculateDeliveryCharge, formatBDT } from '../utils/formatters';
import ProductVisual from '../components/ProductVisual';
import ConfirmDialog from '../components/ConfirmDialog';

export default function CartPage() {
  useDocumentTitle('Shopping Cart', 'Review items in your Ruby Mart shopping bag.');

  const {
    cart,
    cartCount,
    cartSubtotal,
    appliedCoupon,
    couponDiscount,
    hasFreeShippingCoupon,
    storeSettings,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    applyCouponCode,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState(null);
  const [divisionPreview, setDivisionPreview] = useState('Dhaka');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const deliveryEstimate = calculateDeliveryCharge({
    division: divisionPreview,
    subtotal: cartSubtotal,
    freeShippingCoupon: hasFreeShippingCoupon,
    storeSettings,
  });

  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + deliveryEstimate);

  const handleCouponSubmit = (e) => {
    e.preventDefault();
    const res = applyCouponCode(couponInput);
    setCouponMessage(res);
    if (res.ok) {
      setCouponInput('');
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-5">
        <div className="mx-auto h-16 w-16 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400">
          <ShoppingBag className="h-8 w-8" />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
          Your shopping bag is empty
        </h1>
        <p className="text-sm text-zinc-600 max-w-md mx-auto">
          Browse our 10 departments to add electronics, clothing, home essentials, or pantry goods.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
            Shopping Cart <span className="text-zinc-500 font-normal tabular-nums">({cartCount})</span>
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Orders of {formatBDT(storeSettings?.freeDeliveryThreshold ?? 3000)} or more qualify for free nationwide delivery.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setClearConfirmOpen(true)}
          className="text-xs font-semibold text-zinc-500 hover:text-red-600 transition-colors cursor-pointer"
        >
          Clear Cart
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
        <div className="lg:col-span-8 divide-y divide-zinc-200 border-b border-zinc-200">
          {cart.map((item) => (
            <div key={item.key} className="py-5 flex flex-col sm:flex-row gap-5">
              <Link
                to={`/product/${item.product.slug}`}
                className="w-full sm:w-32 aspect-[4/3] rounded-xl overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0"
              >
                <ProductVisual
                  image={item.product.image}
                  svgType={item.product.svgType}
                  alt={item.product.name}
                />
              </Link>

              <div className="flex-1 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-zinc-500">
                      {item.product.categoryName} · {item.product.brand}
                    </p>
                    <Link
                      to={`/product/${item.product.slug}`}
                      className="text-base font-semibold text-zinc-950 hover:text-[#C8102E] transition-colors"
                    >
                      {item.product.name}
                    </Link>
                    <p className="text-xs text-zinc-500 mt-1">
                      Color: {item.color} · Option: {item.size}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.key)}
                    className="p-2 text-zinc-400 hover:text-red-600 rounded-lg cursor-pointer"
                    aria-label={`Remove ${item.product.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="inline-flex items-center border border-zinc-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                      className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-sm font-semibold tabular-nums">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                      className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-base font-bold text-zinc-950 tabular-nums">
                      {formatBDT(item.lineTotal)}
                    </p>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {formatBDT(item.unitPrice)} each
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-6 space-y-5">
          <h2 className="text-lg font-bold text-zinc-950">Order Summary</h2>

          <form onSubmit={handleCouponSubmit} className="space-y-2">
            <label htmlFor="coupon-input" className="block text-xs font-semibold text-zinc-700">
              Promo Code (try RUBY10 or DHAKAFREE)
            </label>
            <div className="flex gap-2">
              <input
                id="coupon-input"
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Enter code"
                className="flex-1 h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg uppercase"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-lg bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800 cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponMessage && (
              <p className={`text-xs ${couponMessage.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {couponMessage.message}
              </p>
            )}
            {appliedCoupon && (
              <div className="flex items-center justify-between bg-white border border-zinc-200 rounded-lg px-3 py-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                  <Tag className="h-3.5 w-3.5" />
                  {appliedCoupon.code} applied
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-zinc-400 hover:text-zinc-900 cursor-pointer"
                  aria-label="Remove promo code"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </form>

          <div>
            <label htmlFor="delivery-zone" className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Delivery Estimate Zone
            </label>
            <select
              id="delivery-zone"
              value={divisionPreview}
              onChange={(e) => setDivisionPreview(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
            >
              <option value="Dhaka">Inside Dhaka (৳70 standard)</option>
              <option value="Outside">Outside Dhaka (৳130 standard)</option>
            </select>
          </div>

          <dl className="space-y-2.5 text-sm border-t border-zinc-200 pt-4">
            <div className="flex justify-between">
              <dt className="text-zinc-600">Subtotal</dt>
              <dd className="font-semibold text-zinc-900 tabular-nums">{formatBDT(cartSubtotal)}</dd>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Promo Discount</dt>
                <dd className="font-semibold tabular-nums">-{formatBDT(couponDiscount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-zinc-600">Estimated Delivery</dt>
              <dd className="font-semibold text-zinc-900 tabular-nums">
                {deliveryEstimate === 0 ? 'Free' : formatBDT(deliveryEstimate)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-zinc-200 text-base">
              <dt className="font-bold text-zinc-950">Estimated Total</dt>
              <dd className="font-bold text-zinc-950 tabular-nums">{formatBDT(finalTotal)}</dd>
            </div>
          </dl>

          <Link
            to="/checkout"
            className="w-full py-3 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors inline-flex items-center justify-center gap-2"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </aside>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear Shopping Bag?"
        message="This will remove all items currently in your Ruby Mart shopping cart."
        confirmLabel="Clear Bag"
        onCancel={() => setClearConfirmOpen(false)}
        onConfirm={() => {
          clearCart();
          setClearConfirmOpen(false);
        }}
      />
    </div>
  );
}
