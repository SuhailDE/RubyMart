const { onCall, onRequest, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const crypto = require('crypto');

initializeApp();
const db = getFirestore();
const adminAuth = getAuth();

const BOOTSTRAP_ADMIN_UID = 'Qa2ksHwHWrUHRJ2sGqblZXuf8YA2';
const BOOTSTRAP_ADMIN_EMAIL = 'suhail0168@gmail.com';
const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_COUPON_RE = /^[A-Z0-9_-]{2,32}$/;
const VALID_BD_PHONE_RE = /^(\+88)?01[3-9]\d{8}$/;
const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Per-instance rate limiter for sensitive endpoints
const rateBuckets = new Map();
function enforceRateLimit(key, maxRequests = 15, windowMs = 60000) {
  const now = Date.now();
  const bucket = rateBuckets.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > bucket.resetAt) {
    bucket.count = 0;
    bucket.resetAt = now + windowMs;
  }
  bucket.count += 1;
  rateBuckets.set(key, bucket);
  if (bucket.count > maxRequests) {
    throw new HttpsError('resource-exhausted', 'Too many requests. Please wait before retrying.');
  }
}

function calculateDiscountedPrice(price, discountPercent = 0) {
  const safePrice = Number(price) || 0;
  const safeDiscount = Math.min(Math.max(Number(discountPercent) || 0, 0), 90);
  return Math.round(safePrice * (1 - safeDiscount / 100));
}

function timingSafeMatch(providedHex, expectedHex) {
  if (typeof providedHex !== 'string' || typeof expectedHex !== 'string') return false;
  const cleanProvided = providedHex.trim().toLowerCase();
  const cleanExpected = expectedHex.trim().toLowerCase();
  if (cleanProvided.length === 0 || cleanProvided.length !== cleanExpected.length) {
    return false;
  }
  const a = Buffer.from(cleanProvided, 'utf8');
  const b = Buffer.from(cleanExpected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

/**
 * Trusted server-side order creation:
 * Recomputes all item prices, coupon discounts, store settings delivery fees,
 * and decrements stock atomically inside a Firestore transaction (reads before writes).
 */
exports.createValidatedOrder = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in is required to place an order.');
  }
  const uid = request.auth.uid;
  enforceRateLimit(`order:${uid}`, 8, 60000);

  const { items, customer, paymentMethod, couponCode, paymentReference } = request.data || {};
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new HttpsError('invalid-argument', 'Order must include between 1 and 50 items.');
  }

  const allowedMethods = ['Cash on Delivery', 'bKash', 'Nagad', 'Bank Transfer'];
  if (!allowedMethods.includes(paymentMethod)) {
    throw new HttpsError('invalid-argument', 'Unsupported payment method.');
  }

  const fullName = String(customer?.fullName || '').trim();
  const phoneClean = String(customer?.phone || '').replace(/[\s-]/g, '');
  const emailClean = String(customer?.email || '').trim();
  const division = String(customer?.division || '').trim();
  const address = String(customer?.address || '').trim();

  if (
    fullName.length < 3 ||
    !VALID_BD_PHONE_RE.test(phoneClean) ||
    !VALID_EMAIL_RE.test(emailClean) ||
    !division ||
    address.length < 8
  ) {
    throw new HttpsError('invalid-argument', 'Complete and valid Bangladesh delivery details are required.');
  }

  let normalizedCouponCode = null;
  if (couponCode) {
    const candidate = String(couponCode).trim().toUpperCase();
    if (!VALID_COUPON_RE.test(candidate)) {
      throw new HttpsError('invalid-argument', 'Invalid coupon format.');
    }
    normalizedCouponCode = candidate;
  }

  const normalizedEntries = [];
  const requestedQtyByProduct = new Map();
  for (const entry of items) {
    const productId = String(entry?.productId || '').trim();
    const qty = Math.floor(Number(entry?.quantity) || 0);
    if (!VALID_ID_RE.test(productId) || qty <= 0 || qty > 20) {
      throw new HttpsError('invalid-argument', 'Invalid item identifier or quantity.');
    }
    normalizedEntries.push({
      productId,
      qty,
      size: String(entry?.size || 'Standard').slice(0, 40),
      color: String(entry?.color || 'Default').slice(0, 40),
    });
    requestedQtyByProduct.set(productId, (requestedQtyByProduct.get(productId) || 0) + qty);
  }

  const orderId = `RM-2026-${crypto.randomInt(1000, 9999)}-${Date.now().toString().slice(-4)}`;

  const createdOrder = await db.runTransaction(async (tx) => {
    // 1. Execute ALL reads before any writes (Firestore transaction requirement)
    const settingsRef = db.collection('settings').doc('store');
    const uniqueProductIds = Array.from(requestedQtyByProduct.keys());
    const productRefs = uniqueProductIds.map((pid) => db.collection('products').doc(pid));
    const couponRef = normalizedCouponCode
      ? db.collection('coupons').doc(normalizedCouponCode)
      : null;

    const [settingsSnap, couponSnap, ...productSnaps] = await Promise.all([
      tx.get(settingsRef),
      couponRef ? tx.get(couponRef) : Promise.resolve(null),
      ...productRefs.map((ref) => tx.get(ref)),
    ]);

    const settings = settingsSnap.exists
      ? settingsSnap.data()
      : {
          dhakaDeliveryFee: 70,
          outsideDhakaDeliveryFee: 130,
          freeDeliveryThreshold: 3000,
          codEnabled: true,
          bkashEnabled: true,
          nagadEnabled: true,
          bankTransferEnabled: true,
        };

    // Enforce admin-configured payment method toggles
    if (
      (paymentMethod === 'Cash on Delivery' && settings.codEnabled === false) ||
      (paymentMethod === 'bKash' && settings.bkashEnabled === false) ||
      (paymentMethod === 'Nagad' && settings.nagadEnabled === false) ||
      (paymentMethod === 'Bank Transfer' && settings.bankTransferEnabled === false)
    ) {
      throw new HttpsError('failed-precondition', `${paymentMethod} is currently disabled.`);
    }

    const productMap = new Map();
    productSnaps.forEach((snap, idx) => {
      const pid = uniqueProductIds[idx];
      if (!snap.exists) {
        throw new HttpsError('not-found', `Product ${pid} no longer exists.`);
      }
      const data = snap.data();
      const totalRequested = requestedQtyByProduct.get(pid) || 0;
      if (!data.isActive || Number(data.stock) < totalRequested) {
        throw new HttpsError('failed-precondition', `${data.name} has insufficient stock.`);
      }
      productMap.set(pid, { ref: snap.ref, data });
    });

    let subtotal = 0;
    const verifiedItems = [];
    for (const entry of normalizedEntries) {
      const { data: product } = productMap.get(entry.productId);
      const unitPrice = calculateDiscountedPrice(product.price, product.discountPercent);
      subtotal += unitPrice * entry.qty;
      verifiedItems.push({
        productId: product.id || entry.productId,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        unitPrice,
        quantity: entry.qty,
        size: entry.size,
        color: entry.color,
        image: product.image || null,
        svgType: product.svgType || null,
      });
    }

    let discount = 0;
    let freeShippingCoupon = false;
    let appliedCode = null;
    if (couponSnap && couponSnap.exists) {
      const coupon = couponSnap.data();
      if (coupon.isActive !== false && subtotal >= (Number(coupon.minSubtotal) || 0)) {
        appliedCode = normalizedCouponCode;
        if (coupon.type === 'percent') {
          const pct = Math.min(Math.max(Number(coupon.value) || 0, 0), 90);
          discount = Math.round((subtotal * pct) / 100);
        } else if (coupon.type === 'free_shipping') {
          freeShippingCoupon = true;
        }
      }
    }

    const freeThreshold = Number(settings.freeDeliveryThreshold ?? 3000);
    const dhakaFee = Number(settings.dhakaDeliveryFee ?? 70);
    const outsideFee = Number(settings.outsideDhakaDeliveryFee ?? 130);
    const deliveryCharge =
      freeShippingCoupon || subtotal >= freeThreshold
        ? 0
        : division === 'Dhaka'
          ? dhakaFee
          : outsideFee;

    const total = Math.max(0, subtotal - discount + deliveryCharge);
    const isCod = paymentMethod === 'Cash on Delivery';

    const orderDoc = {
      id: orderId,
      userId: uid,
      status: 'Pending',
      paymentMethod,
      paymentStatus: isCod ? 'Pending (COD)' : 'Awaiting Server Verification',
      paymentReference: paymentReference ? String(paymentReference).trim().slice(0, 80) : null,
      couponCode: appliedCode,
      customer: {
        fullName: fullName.slice(0, 120),
        phone: String(customer.phone).trim().slice(0, 24),
        email: emailClean.slice(0, 180),
        division: division.slice(0, 40),
        district: String(customer.district || '').trim().slice(0, 60),
        area: String(customer.area || '').trim().slice(0, 80),
        address: address.slice(0, 300),
        instructions: String(customer.instructions || '').trim().slice(0, 200),
      },
      items: verifiedItems,
      subtotal,
      discount,
      deliveryCharge,
      total,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    // 2. Execute ALL writes after reads complete
    for (const [pid, totalRequested] of requestedQtyByProduct.entries()) {
      const { ref, data } = productMap.get(pid);
      tx.update(ref, {
        stock: Number(data.stock) - totalRequested,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    tx.set(db.collection('orders').doc(orderId), orderDoc);

    return {
      ...orderDoc,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });

  return { ok: true, orderId, total: createdOrder.total, order: createdOrder };
});

/**
 * Trusted server-side payment provider webhook (bKash / Nagad / Bank gateway).
 * Verifies raw request body HMAC-SHA256 using process.env.PAYMENT_WEBHOOK_SECRET
 * with constant-time comparison and transactional idempotency.
 */
exports.verifyPaymentWebhook = onRequest(async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    enforceRateLimit(`webhook:${req.ip || 'unknown'}`, 30, 60000);
  } catch {
    res.status(429).json({ error: 'Too many requests.' });
    return;
  }

  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  const signature = req.get('x-ruby-signature') || '';
  if (!secret || !signature) {
    res.status(401).json({ error: 'Missing webhook verification signature.' });
    return;
  }

  const payloadForHmac = req.rawBody
    ? req.rawBody
    : Buffer.from(JSON.stringify(req.body || {}), 'utf8');

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadForHmac)
    .digest('hex');

  if (!timingSafeMatch(signature, expectedSig)) {
    res.status(403).json({ error: 'Invalid webhook signature.' });
    return;
  }

  const { orderId, transactionId, gatewayStatus, paidAmount } = req.body || {};
  const cleanOrderId = String(orderId || '').trim();
  const cleanTrxId = String(transactionId || '').trim();
  const numericPaid = Number(paidAmount);

  if (
    !VALID_ID_RE.test(cleanOrderId) ||
    cleanTrxId.length < 4 ||
    gatewayStatus !== 'VERIFIED' ||
    !Number.isFinite(numericPaid) ||
    numericPaid <= 0
  ) {
    res.status(400).json({ error: 'Invalid or unverified payment payload.' });
    return;
  }

  try {
    const result = await db.runTransaction(async (tx) => {
      const orderRef = db.collection('orders').doc(cleanOrderId);
      const snap = await tx.get(orderRef);
      if (!snap.exists) {
        return { status: 404, body: { error: 'Order not found.' } };
      }

      const order = snap.data();
      if (order.paymentMethod === 'Cash on Delivery') {
        return { status: 400, body: { error: 'COD orders cannot be marked paid via digital gateway webhook.' } };
      }

      if (order.paymentStatus === 'Paid (Verified)') {
        return { status: 200, body: { ok: true, idempotent: true, orderId: cleanOrderId } };
      }

      if (numericPaid < Number(order.total)) {
        return { status: 400, body: { error: 'Paid amount does not match verified order total.' } };
      }

      tx.update(orderRef, {
        paymentStatus: 'Paid (Verified)',
        status: order.status === 'Pending' ? 'Confirmed' : order.status,
        paymentReference: cleanTrxId.slice(0, 80),
        updatedAt: FieldValue.serverTimestamp(),
      });

      return { status: 200, body: { ok: true, orderId: cleanOrderId } };
    });

    res.status(result.status).json(result.body);
  } catch (err) {
    console.error('Webhook processing error:', err?.message);
    res.status(500).json({ error: 'Failed to process verified payment update.' });
  }
});

/**
 * Server-side review rating aggregator triggered when a verified review is created.
 * Keeps products/{productId} locked to admin-only client writes while updating ratings atomically.
 */
exports.onReviewCreated = onDocumentCreated('reviews/{reviewId}', async (event) => {
  const review = event.data?.data();
  const productId = String(review?.productId || '').trim();
  const rating = Number(review?.rating);
  if (!VALID_ID_RE.test(productId) || !Number.isFinite(rating) || rating < 1 || rating > 5) {
    return;
  }

  const productRef = db.collection('products').doc(productId);
  await db.runTransaction(async (tx) => {
    const productSnap = await tx.get(productRef);
    if (!productSnap.exists) return;
    const product = productSnap.data();
    const prevCount = Math.max(0, Number(product.reviewCount) || 0);
    const prevRating = Number(product.rating) || 0;
    const nextCount = prevCount + 1;
    const nextAvg = Number((((prevRating * prevCount) + rating) / nextCount).toFixed(1));

    tx.update(productRef, {
      reviewCount: nextCount,
      rating: Math.min(5, Math.max(1, nextAvg)),
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
});

/**
 * Admin-only callable function to grant or revoke admin custom claims and admins/{uid} markers.
 */
exports.setAdminRole = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }
  enforceRateLimit(`admin-role:${request.auth.uid}`, 10, 60000);

  const callerSnap = await db.collection('admins').doc(request.auth.uid).get();
  const hasExistingAdmin = !(await db.collection('admins').limit(1).get()).empty;
  const isInitialBootstrap =
    !hasExistingAdmin &&
    request.auth.token?.email === BOOTSTRAP_ADMIN_EMAIL &&
    request.auth.token?.email_verified === true;
  const isCallerAdmin =
    request.auth.uid === BOOTSTRAP_ADMIN_UID ||
    request.auth.token?.admin === true ||
    callerSnap.exists ||
    isInitialBootstrap;
  if (!isCallerAdmin) {
    throw new HttpsError('permission-denied', 'Only verified administrators can manage admin roles.');
  }

  const { targetUid, targetEmail, grant } = request.data || {};
  const cleanTargetUid = String(targetUid || '').trim();
  const cleanTargetEmail = String(targetEmail || '').trim().toLowerCase();
  if (typeof grant !== 'boolean' || (!cleanTargetUid && !cleanTargetEmail)) {
    throw new HttpsError('invalid-argument', 'A valid targetUid or targetEmail and boolean grant are required.');
  }
  if (cleanTargetUid && !VALID_ID_RE.test(cleanTargetUid)) {
    throw new HttpsError('invalid-argument', 'Invalid targetUid format.');
  }
  if (cleanTargetEmail && !VALID_EMAIL_RE.test(cleanTargetEmail)) {
    throw new HttpsError('invalid-argument', 'Invalid targetEmail format.');
  }

  let targetUser;
  try {
    targetUser = cleanTargetUid
      ? await adminAuth.getUser(cleanTargetUid)
      : await adminAuth.getUserByEmail(cleanTargetEmail);
  } catch (err) {
    throw new HttpsError('not-found', `Target Firebase Auth user not found: ${err?.message || ''}`);
  }

  if (grant && !targetUser.emailVerified) {
    throw new HttpsError(
      'failed-precondition',
      'Target account must have a verified email before admin privileges can be granted.'
    );
  }

  const nextClaims = { ...(targetUser.customClaims || {}) };
  if (grant) {
    nextClaims.admin = true;
  } else {
    delete nextClaims.admin;
  }

  await adminAuth.setCustomUserClaims(targetUser.uid, nextClaims);

  const markerRef = db.collection('admins').doc(targetUser.uid);
  if (grant) {
    await markerRef.set({
      uid: targetUser.uid,
      email: (targetUser.email || cleanTargetEmail).slice(0, 180),
      grantedAt: FieldValue.serverTimestamp(),
      grantedBy: request.auth.uid,
    });
  } else {
    await markerRef.delete();
  }

  const userProfileRef = db.collection('users').doc(targetUser.uid);
  const userProfileSnap = await userProfileRef.get();
  if (userProfileSnap.exists) {
    await userProfileRef.update({
      role: grant ? 'admin' : 'customer',
      updatedAt: FieldValue.serverTimestamp(),
    });
  }

  return {
    ok: true,
    targetUid: targetUser.uid,
    email: targetUser.email || '',
    emailVerified: targetUser.emailVerified,
    admin: grant,
  };
});
