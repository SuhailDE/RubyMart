import { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { FAQS } from '../data/catalog';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useToast } from '../context/ToastContext';
import { isValidEmail } from '../utils/validators';

export function AboutPage() {
  useDocumentTitle('About Us', 'Learn about Ruby Mart — Your Everyday Shopping Destination across Bangladesh.');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-4">
        <p className="text-xs font-semibold text-[#C8102E]">Our Story</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-zinc-950 tracking-tight">
          Built for Everyday Reliability Across Bangladesh.
        </h1>
        <p className="text-base text-zinc-600 leading-relaxed">
          Ruby Mart brings together electronics, apparel, kitchen craft, skincare, groceries, books, and kids essentials under one transparent marketplace. Headquartered in Banani, Dhaka, we partner directly with verified manufacturers and local artisans so households across all 64 districts receive genuine goods with clear BDT pricing.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-8 border-y border-zinc-200">
        <div>
          <p className="font-display text-3xl font-bold text-zinc-950 tabular-nums">64</p>
          <p className="text-sm text-zinc-600 mt-1">Districts covered via courier & express Dhaka dispatch</p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold text-zinc-950 tabular-nums">10</p>
          <p className="text-sm text-zinc-600 mt-1">Curated everyday shopping categories</p>
        </div>
        <div>
          <p className="font-display text-3xl font-bold text-zinc-950 tabular-nums">7 Days</p>
          <p className="text-sm text-zinc-600 mt-1">Transparent return and replacement guarantee</p>
        </div>
      </div>

      <div className="space-y-4 text-sm text-zinc-700 leading-relaxed">
        <h2 className="text-xl font-bold text-zinc-950">Why Shop With Ruby Mart</h2>
        <p>
          Every item listed in our catalog undergoes stock verification prior to dispatch. For digital payments via bKash, Nagad, or bank transfer, orders are only marked paid following verified server-side confirmation—protecting both customers and merchants from unconfirmed transaction errors.
        </p>
      </div>
    </div>
  );
}

export function ContactPage() {
  useDocumentTitle('Contact Us', 'Reach Ruby Mart customer support in Dhaka, Bangladesh.');
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !isValidEmail(form.email) || !form.message.trim()) {
      showToast('Please enter your name, a valid email, and your message.', 'error');
      return;
    }
    showToast('Your message has been received. Our Dhaka support desk will reply within 1 business day.');
    setForm({ name: '', email: '', subject: '', message: '' });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#C8102E]">Customer Support</p>
            <h1 className="font-display text-3xl font-bold text-zinc-950 mt-1">Contact Ruby Mart</h1>
            <p className="text-sm text-zinc-600 mt-2 leading-relaxed">
              Questions about delivery timelines, corporate bulk orders, or warranty claims? Reach our team Saturday through Thursday, 9:00 AM – 8:00 PM BST.
            </p>
          </div>

          <div className="space-y-4 text-sm text-zinc-700 pt-2">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-[#C8102E] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-zinc-900">Dhaka Office & Hub</p>
                <p>House 42, Road 11, Banani, Dhaka 1213, Bangladesh</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-[#C8102E] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-zinc-900">Hotline</p>
                <p>+880 9612-782900</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-[#C8102E] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-zinc-900">Email</p>
                <p>support@rubymart.com.bd</p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-zinc-50 p-6 sm:p-8 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Subject / Order ID (Optional)</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Message</label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="w-full p-3 text-sm bg-white border border-zinc-300 rounded-lg"
              required
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors cursor-pointer"
          >
            Send Message
          </button>
        </form>
      </div>
    </div>
  );
}

export function FaqPage() {
  useDocumentTitle('Frequently Asked Questions', 'Shipping, returns, and payment answers for Ruby Mart.');
  const [openId, setOpenId] = useState(FAQS[0].id);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <p className="text-xs font-semibold text-[#C8102E]">Help Center</p>
        <h1 className="font-display text-3xl font-bold text-zinc-950 mt-1">
          Frequently Asked Questions
        </h1>
      </div>

      <div className="divide-y divide-zinc-200 border-y border-zinc-200">
        {FAQS.map((faq) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="py-4">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="w-full flex items-center justify-between gap-4 text-left text-sm sm:text-base font-semibold text-zinc-900 cursor-pointer"
                aria-expanded={isOpen}
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`h-4 w-4 text-zinc-500 shrink-0 transition-transform ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <p className="mt-3 text-sm text-zinc-600 leading-relaxed">{faq.answer}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  useDocumentTitle('Privacy Policy', 'How Ruby Mart protects customer data and order records.');
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-sm text-zinc-700 leading-relaxed">
      <h1 className="font-display text-3xl font-bold text-zinc-950">Privacy Policy</h1>
      <p>
        Ruby Mart collects only the contact, delivery address, and order details necessary to fulfill purchases and provide customer support across Bangladesh.
      </p>
      <h2 className="text-lg font-bold text-zinc-950">Data Protection & Payment Security</h2>
      <p>
        Customer account credentials and order histories are protected by strict access controls. Payment confirmations for mobile financial services (bKash, Nagad) and bank transfers are verified exclusively through trusted server-side validation endpoints. We never sell personal contact details to third parties.
      </p>
    </div>
  );
}

export function TermsPage() {
  useDocumentTitle('Terms & Conditions', 'Terms of use for shopping on Ruby Mart.');
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6 text-sm text-zinc-700 leading-relaxed">
      <h1 className="font-display text-3xl font-bold text-zinc-950">Terms & Conditions</h1>
      <p>
        All prices displayed on Ruby Mart are listed in Bangladeshi Taka (BDT ৳). Promotional codes are subject to minimum subtotal requirements and stock availability.
      </p>
      <h2 className="text-lg font-bold text-zinc-950">Orders, Pricing & Returns</h2>
      <p>
        Final order totals, discounts, and stock allocations are verified prior to dispatch. Unused items in original sealed packaging may be returned or exchanged within 7 calendar days of delivery.
      </p>
    </div>
  );
}
