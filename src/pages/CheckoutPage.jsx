import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BD_DIVISIONS, calculateDeliveryCharge, formatBDT } from '../utils/formatters';
import { validateCheckoutForm } from '../utils/validators';
import { useToast } from '../context/ToastContext';

const PAYMENT_METHODS = [
  {
    id: 'Cash on Delivery',
    title: 'Cash on Delivery (COD)',
    detail: 'Pay in cash when your parcel arrives at your doorstep.',
  },
  {
    id: 'bKash',
    title: 'bKash Merchant Payment',
    detail: 'Order stays in Awaiting Server Verification until bKash gateway confirmation.',
  },
  {
    id: 'Nagad',
    title: 'Nagad Merchant Payment',
    detail: 'Order stays in Awaiting Server Verification until Nagad gateway confirmation.',
  },
  {
    id: 'Bank Transfer',
    title: 'Bank Transfer (BEFTN / NPSB)',
    detail: 'Verified by Ruby Mart finance desk before dispatch.',
  },
];

export default function CheckoutPage() {
  useDocumentTitle('Checkout', 'Complete your Ruby Mart order across Bangladesh.');
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    cart,
    cartSubtotal,
    couponDiscount,
    hasFreeShippingCoupon,
    user,
    authReady,
    storeSettings,
    placeOrder,
  } = useStore();

  const [form, setForm] = useState({
    fullName: user?.displayName || '',
    phone: user?.phone || '',
    email: user?.email || '',
    division: user?.division || 'Dhaka',
    district: user?.district || 'Dhaka',
    area: user?.area || '',
    address: user?.address || '',
    instructions: '',
    paymentMethod: 'Cash on Delivery',
    paymentReference: '',
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || user.displayName || '',
      phone: prev.phone || user.phone || '',
      email: prev.email || user.email || '',
      division: user.division || prev.division,
      district: user.district || prev.district,
      area: prev.area || user.area || '',
      address: prev.address || user.address || '',
    }));
  }, [user]);

  const divisionConfig = useMemo(
    () => BD_DIVISIONS[form.division] || BD_DIVISIONS.Dhaka,
    [form.division]
  );

  const deliveryCharge = calculateDeliveryCharge({
    division: form.division,
    subtotal: cartSubtotal,
    freeShippingCoupon: hasFreeShippingCoupon,
    storeSettings,
  });

  const finalTotal = Math.max(0, cartSubtotal - couponDiscount + deliveryCharge);
  const isOnlineTransfer = form.paymentMethod !== 'Cash on Delivery';

  const handleDivisionChange = (nextDivision) => {
    const nextConfig = BD_DIVISIONS[nextDivision] || BD_DIVISIONS.Dhaka;
    setForm((prev) => ({
      ...prev,
      division: nextDivision,
      district: nextConfig.districts[0],
      area: '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to place a verified order.', 'error');
      navigate('/login?redirect=/checkout');
      return;
    }

    const validationErrors = validateCheckoutForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      showToast('Please review the highlighted checkout fields.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await placeOrder({
        customer: {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          division: form.division,
          district: form.district,
          area: form.area.trim(),
          address: form.address.trim(),
          instructions: form.instructions.trim(),
        },
        paymentMethod: form.paymentMethod,
        paymentReference: form.paymentReference.trim() || null,
      });

      if (!result.ok) {
        showToast(result.message, 'error');
        return;
      }

      navigate(`/orders/${result.order.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-zinc-950">No items to check out</h1>
        <p className="text-sm text-zinc-600">Add items to your shopping bag before proceeding to checkout.</p>
        <Link
          to="/shop"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-full bg-[#FDF2F4] flex items-center justify-center text-[#C8102E]">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-zinc-950">Sign in to complete checkout</h1>
        <p className="text-sm text-zinc-600 leading-relaxed">
          Your shopping bag is saved locally and will sync automatically when you sign in. Ruby Mart validates all pricing, promo codes, and inventory server-side on your account.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/login?redirect=/checkout"
            className="px-6 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25]"
          >
            Sign In to Checkout
          </Link>
          <Link
            to="/register"
            className="px-6 py-2.5 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">Checkout</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Enter your Bangladesh delivery address and select a verified payment option.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          <section className="rounded-2xl border border-zinc-200 p-6 space-y-5 bg-white">
            <h2 className="text-lg font-bold text-zinc-950">1. Delivery Address</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => {
                    setForm({ ...form, fullName: e.target.value });
                    setErrors((prev) => ({ ...prev, fullName: undefined }));
                  }}
                  placeholder="e.g. Tasnim Rahman"
                  className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none"
                />
                {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Phone Number (Bangladesh)
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => {
                    setForm({ ...form, phone: e.target.value });
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="01712345678"
                  className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none tabular-nums"
                />
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => {
                  setForm({ ...form, email: e.target.value });
                  setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="you@example.com"
                className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none"
              />
              {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Division</label>
                <select
                  value={form.division}
                  onChange={(e) => handleDivisionChange(e.target.value)}
                  className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg bg-white"
                >
                  {Object.keys(BD_DIVISIONS).map((div) => (
                    <option key={div} value={div}>{div}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">District</label>
                <select
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg bg-white"
                >
                  {divisionConfig.districts.map((dist) => (
                    <option key={dist} value={dist}>{dist}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Area / Thana</label>
                <input
                  type="text"
                  list="area-suggestions"
                  value={form.area}
                  onChange={(e) => {
                    setForm({ ...form, area: e.target.value });
                    setErrors((prev) => ({ ...prev, area: undefined }));
                  }}
                  placeholder="e.g. Banani"
                  className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg"
                />
                <datalist id="area-suggestions">
                  {divisionConfig.areas.map((a) => (
                    <option key={a} value={a} />
                  ))}
                </datalist>
                {errors.area && <p className="text-xs text-red-600 mt-1">{errors.area}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Full Delivery Address
              </label>
              <textarea
                rows={2}
                value={form.address}
                onChange={(e) => {
                  setForm({ ...form, address: e.target.value });
                  setErrors((prev) => ({ ...prev, address: undefined }));
                }}
                placeholder="House, Road, Block/Sector, Apartment or Floor"
                className="w-full p-3 text-sm border border-zinc-300 rounded-lg focus:border-[#C8102E] focus:outline-none"
              />
              {errors.address && <p className="text-xs text-red-600 mt-1">{errors.address}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Delivery Instructions (Optional)
              </label>
              <input
                type="text"
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                placeholder="e.g. Call before arrival, leave with building reception"
                className="w-full h-10 px-3 text-sm border border-zinc-300 rounded-lg"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-zinc-200 p-6 space-y-4 bg-white">
            <h2 className="text-lg font-bold text-zinc-950">2. Payment Method</h2>

            <div className="space-y-3">
              {PAYMENT_METHODS.filter((m) => {
                if (m.id === 'Cash on Delivery') return storeSettings?.codEnabled !== false;
                if (m.id === 'bKash') return storeSettings?.bkashEnabled !== false;
                if (m.id === 'Nagad') return storeSettings?.nagadEnabled !== false;
                if (m.id === 'Bank Transfer') return storeSettings?.bankTransferEnabled !== false;
                return true;
              }).map((method) => {
                const selected = form.paymentMethod === method.id;
                return (
                  <label
                    key={method.id}
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#C8102E] bg-[#FDF2F4]'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={selected}
                      onChange={() => setForm({ ...form, paymentMethod: method.id })}
                      className="mt-1 accent-[#C8102E]"
                    />
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-zinc-950">{method.title}</p>
                      <p className="text-xs text-zinc-600">{method.detail}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            {isOnlineTransfer && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3 text-xs text-amber-950">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Server-Verified Payment Workflow ({form.paymentMethod})
                    </p>
                    <p className="leading-relaxed">
                      Ruby Mart never marks digital or bank transfers as paid on the client. Placing this order creates a reservation with status <strong>Awaiting Server Verification</strong> until confirmed via our trusted payment provider webhook.
                    </p>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-zinc-800 mb-1">
                    Optional Sender Reference / TrxID (for verification matching)
                  </label>
                  <input
                    type="text"
                    value={form.paymentReference}
                    onChange={(e) => setForm({ ...form, paymentReference: e.target.value })}
                    placeholder="e.g. TrxID or sender number"
                    className="w-full h-9 px-3 text-sm bg-white border border-amber-300 rounded-lg text-zinc-900"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-zinc-50 p-6 space-y-5 lg:sticky lg:top-24">
          <h2 className="text-lg font-bold text-zinc-950">Order Summary</h2>

          <ul className="divide-y divide-zinc-200 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <li key={item.key} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-900 truncate">{item.product.name}</p>
                  <p className="text-xs text-zinc-500">
                    Qty {item.quantity} · {item.color} · {item.size}
                  </p>
                </div>
                <span className="font-semibold text-zinc-900 tabular-nums shrink-0">
                  {formatBDT(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2.5 text-sm border-t border-zinc-200 pt-4">
            <div className="flex justify-between">
              <dt className="text-zinc-600">Subtotal</dt>
              <dd className="font-semibold tabular-nums">{formatBDT(cartSubtotal)}</dd>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Promo Discount</dt>
                <dd className="font-semibold tabular-nums">-{formatBDT(couponDiscount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-zinc-600">Delivery ({form.division})</dt>
              <dd className="font-semibold tabular-nums">
                {deliveryCharge === 0 ? 'Free' : formatBDT(deliveryCharge)}
              </dd>
            </div>
            <div className="flex justify-between pt-3 border-t border-zinc-200 text-base">
              <dt className="font-bold text-zinc-950">Total Payable</dt>
              <dd className="font-bold text-zinc-950 tabular-nums">{formatBDT(finalTotal)}</dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>
              {submitting
                ? 'Validating & Placing Order...'
                : form.paymentMethod === 'Cash on Delivery'
                  ? `Place COD Order (${formatBDT(finalTotal)})`
                  : `Submit Order for Verification (${formatBDT(finalTotal)})`}
            </span>
          </button>

          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>Prices, promo codes, and stock availability are validated server-side via Cloud Functions.</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <CheckCircle2 className="h-4 w-4 text-[#C8102E] shrink-0" />
            <span>Free 7-day return & replacement across Bangladesh.</span>
          </div>
        </aside>
      </form>
    </div>
  );
}
