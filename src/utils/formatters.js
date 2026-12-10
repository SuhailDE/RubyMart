export function formatBDT(amount) {
  const safeValue = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
  return `৳${safeValue.toLocaleString('en-IN')}`;
}

export function getDiscountedPrice(price, discountPercent = 0) {
  const base = Number(price) || 0;
  const discount = Math.min(Math.max(Number(discountPercent) || 0, 0), 90);
  if (discount <= 0) return Math.round(base);
  return Math.round(base * (1 - discount / 100));
}

export function calculateDeliveryCharge({
  division,
  subtotal,
  freeShippingCoupon = false,
  storeSettings = null,
}) {
  if (subtotal <= 0) return 0;
  const freeThreshold = Number(storeSettings?.freeDeliveryThreshold ?? 3000);
  const dhakaFee = Number(storeSettings?.dhakaDeliveryFee ?? 70);
  const outsideFee = Number(storeSettings?.outsideDhakaDeliveryFee ?? 130);
  if (freeShippingCoupon || subtotal >= freeThreshold) return 0;
  return division === 'Dhaka' ? dhakaFee : outsideFee;
}

export function formatDate(isoString) {
  if (!isoString) return '';
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export const BD_DIVISIONS = {
  Dhaka: {
    districts: ['Dhaka', 'Gazipur', 'Narayanganj', 'Tangail', 'Narsingdi', 'Savar'],
    areas: ['Dhanmondi', 'Gulshan', 'Banani', 'Uttara', 'Mirpur', 'Mohammadpur', 'Motijheel', 'Bashundhara R/A'],
  },
  Chattogram: {
    districts: ['Chattogram', "Cox's Bazar", 'Cumilla', 'Feni', 'Noakhali'],
    areas: ['Agrabad', 'Nasirabad', 'GEC Circle', 'Halishahar', 'Panchlaish'],
  },
  Sylhet: {
    districts: ['Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
    areas: ['Zindabazar', 'Amberkhana', 'Shahjalal Upashahar', 'Subid Bazar'],
  },
  Rajshahi: {
    districts: ['Rajshahi', 'Bogura', 'Pabna', 'Natore'],
    areas: ['Shaheb Bazar', 'Uposhohor', 'Padma Residential', 'Kazla'],
  },
  Khulna: {
    districts: ['Khulna', 'Jashore', 'Kushtia', 'Satkhira'],
    areas: ['Shib Bari', 'Sonadanga', 'Khalishpur', 'Boyra'],
  },
  Barishal: {
    districts: ['Barishal', 'Patuakhali', 'Bhola'],
    areas: ['Sadar Road', 'Nathullabad', 'Rupatali'],
  },
  Rangpur: {
    districts: ['Rangpur', 'Dinajpur', 'Kurigram'],
    areas: ['Jahaj Company More', 'Dhap', 'Carmichael College Area'],
  },
  Mymensingh: {
    districts: ['Mymensingh', 'Jamalpur', 'Netrokona'],
    areas: ['Ganginarpar', 'Charpara', 'Maskanda'],
  },
};
