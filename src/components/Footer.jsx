import { useState } from 'react';
import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';
import { useStore } from '../context/StoreContext';
import { isValidEmail } from '../utils/validators';
import { useToast } from '../context/ToastContext';

export default function Footer() {
  const { categories, subscribeNewsletter } = useStore();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      showToast('Please enter a valid email address.', 'error');
      return;
    }
    subscribeNewsletter(email);
    setEmail('');
  };

  return (
    <footer className="bg-zinc-50 border-t border-zinc-200 text-zinc-700 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-zinc-200">
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" aria-label="Ruby Mart Home">
              <BrandMark />
            </Link>
            <p className="text-sm text-zinc-600 leading-relaxed max-w-sm">
              Your Everyday Shopping Destination. Curated electronics, apparel, kitchenware, skincare, and pantry essentials delivered across all 64 districts of Bangladesh.
            </p>
            <div className="text-xs text-zinc-500 space-y-1">
              <p>Dhaka Fulfillment Center: House 42, Road 11, Banani, Dhaka 1213</p>
              <p>Customer Care: support@rubymart.com.bd · +880 9612-782900</p>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900">Categories</h3>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="text-zinc-600 hover:text-[#C8102E] transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900">Customer Care</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/account" className="text-zinc-600 hover:text-[#C8102E] transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/orders" className="text-zinc-600 hover:text-[#C8102E] transition-colors">
                  Track Orders
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="text-zinc-600 hover:text-[#C8102E] transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/faq" className="text-zinc-600 hover:text-[#C8102E] transition-colors">
                  Shipping & FAQ
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-zinc-600 hover:text-[#C8102E] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/about" className="text-zinc-600 hover:text-[#C8102E] transition-colors">
                  About Ruby Mart
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-zinc-900">Newsletter</h3>
            <p className="text-sm text-zinc-600">
              Receive seasonal arrivals and verified restock alerts.
            </p>
            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Newsletter email address"
                className="flex-1 h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:border-[#C8102E] focus:outline-none"
              />
              <button
                type="submit"
                className="h-10 px-4 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Subscribe
              </button>
            </form>
            <p className="text-xs text-zinc-500 pt-1">
              Accepted Payments: Cash on Delivery · bKash · Nagad · Bank Transfer
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Ruby Mart Retail Ltd. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link to="/privacy-policy" className="hover:text-zinc-900 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-zinc-900 transition-colors">
              Terms & Conditions
            </Link>
            <Link to="/admin" className="hover:text-zinc-900 transition-colors">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
