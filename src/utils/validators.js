export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidBDPhone(phone) {
  if (typeof phone !== 'string') return false;
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^(\+88)?01[3-9]\d{8}$/.test(cleaned);
}

export function validateCheckoutForm(values) {
  const errors = {};
  if (!values.fullName || values.fullName.trim().length < 3) {
    errors.fullName = 'Please enter your full name (at least 3 characters).';
  }
  if (!isValidBDPhone(values.phone || '')) {
    errors.phone = 'Enter a valid Bangladesh mobile number (e.g. 01712345678).';
  }
  if (!isValidEmail(values.email || '')) {
    errors.email = 'Enter a valid email address for order updates.';
  }
  if (!values.division) {
    errors.division = 'Select a division.';
  }
  if (!values.district) {
    errors.district = 'Select a district.';
  }
  if (!values.area || values.area.trim().length < 2) {
    errors.area = 'Enter your delivery area or thana.';
  }
  if (!values.address || values.address.trim().length < 8) {
    errors.address = 'Provide house, road, and floor details (at least 8 characters).';
  }
  if (!values.paymentMethod) {
    errors.paymentMethod = 'Select a payment method.';
  }
  return errors;
}

export function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}
