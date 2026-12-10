# Security Summary

**Reviewed Files**: 31
**Issues Resolved**: 10

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Client-Side Price & Stock Tampering | `firebase/firestore.rules`, `src/services/orderService.js` | 153–186 | Signed-in shoppers could write order totals directly to `orders/{orderId}` and decrement any product's `stock` to zero without server verification. | Critical | Fixed | Locked `products/{productId}` writes and `orders/{orderId}` creation in Firestore rules, and routed checkout exclusively through the `createValidatedOrder` Cloud Function. |
| Payment Webhook Length Crash & Body Signing | `firebase/functions/index.js` | 206–294 | `crypto.timingSafeEqual` threw an uncaught 500 `RangeError` on mismatched signature lengths, hashed re-stringified JSON instead of `req.rawBody`, lacked rate limiting, and updated orders non-transactionally. | High | Fixed | Added explicit byte-length checks before `timingSafeEqual`, verified signatures against `req.rawBody`, enforced IP rate limiting, validated `orderId` format, and executed updates inside an idempotent transaction. |
| Firestore Transaction Read-After-Write Bug | `firebase/functions/index.js` | 94–155 | `createValidatedOrder` called `tx.get(couponRef)` after `tx.update(productRef)`, which causes Firestore transactions to fail whenever a coupon is applied, and did not read `settings/store` or aggregate duplicate product variants. | High | Fixed | Refactored `createValidatedOrder` to read `settings/store`, `coupons/{code}`, and all unique `products/{id}` documents before performing any writes, summing quantities across variants and enforcing admin fee/payment toggles. |
| User Profile Role & Timestamp Validation | `firebase/firestore.rules` | 38–53, 122–136 | `isValidUserProfile` hardcoded `role == 'customer'` (blocking admin profile updates) and lacked server-timestamp immutability checks on `createdAt` and `updatedAt`. | High | Fixed | Enforced `role == 'customer'` and `request.time` timestamps on account creation, kept `role`, `uid`, and `createdAt` immutable for non-admins on update, and permitted valid admin profile updates. |
| Overly Broad Admin Order & Catalog Writes | `firebase/firestore.rules` | 183–210 | Admin updates on `orders` allowed mutating totals/items, and `categories`, `coupons`, `banners`, and `settings` lacked field/type validation helpers. | Medium | Fixed | Restricted admin order updates to `status`, `paymentStatus`, and `updatedAt == request.time` with strict enums, and added schema validation functions for categories, coupons, banners, and settings. |
| Client-Side Product Rating Mutation | `src/services/productService.js`, `firebase/functions/index.js` | 138–155 | Review submission attempted to update `products/{productId}` rating fields from the client browser and seeding used a mismatched `userId`. | Medium | Fixed | Removed client-side `products` mutations, added the server-side `onReviewCreated` Firestore trigger to aggregate ratings atomically, and matched seeded review `userId` to the admin actor. |
| Guest Order Checkout Bypass | `src/context/StoreContext.jsx`, `src/pages/CheckoutPage.jsx` | 382–459 | Unauthenticated users could submit checkout via a localStorage order fallback and were immediately blocked by the protected order-details route. | Medium | Fixed | Required customer sign-in on `/checkout` (preserving cart items for automatic merge upon login) and removed the client-side guest order bypass. |
| Open Redirect on Login | `src/pages/AuthPages.jsx` | 40–42 | The `redirect` query parameter was passed directly to `navigate()` without validating that it pointed to an internal route. | Medium | Fixed | Validated `redirectTarget` to accept only relative paths starting with a single `/` and fall back to `/account` otherwise. |
| Unvalidated Admin Image & Coupon Inputs | `src/services/adminService.js`, `src/admin/AdminDashboardPage.jsx` | 89–241 | Storage uploads lacked client-side MIME/size checks, coupon/order helpers lacked format allowlists, and inline delete/toggle handlers lacked error handling. | Low | Fixed | Added JPEG/PNG/WebP and 5 MB validation before upload, enforced coupon regex and status allowlists, and wrapped admin UI actions in `try/catch`. |
| Storage Delete Rule Blocked by Resource Check | `firebase/storage.rules` | 16–35 | `allow write` applied `isValidImage()` to deletions where `request.resource` is null, blocking admin image cleanup. | Low | Fixed | Split `write` into `allow create, update: if isAdmin() && isValidImage();` and `allow delete: if isAdmin();`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Secrets & Environment Variables | `.env.example`, `src/firebase/firebase.js`, `firebase/functions/index.js` | `PAYMENT_WEBHOOK_SECRET` and `GEMINI_API_KEY` are never prefixed with `VITE_` or exposed in client bundles; client Firebase config contains only public web SDK identifiers. |
| Dependencies | `package.json`, `bun.lock` | Verified with `bun audit` (0 vulnerabilities across 358 packages). |
| Role-Based Access Control | `firebase/firestore.rules`, `firebase/storage.rules`, `src/components/ProtectedRoute.jsx` | Admin privileges require verified `admin` custom claims, server-only `admins/{uid}` markers, or verified primary admin email; `admins/{uid}` is read-only from clients and writable only via `setAdminRole`. |
| Cross-User Data Isolation | `firebase/firestore.rules`, `src/services/cartService.js`, `src/services/orderService.js` | `users/{uid}`, `carts/{uid}`, `wishlists/{uid}`, and `orders/{orderId}` restrict reads and writes to the authenticated document owner (`request.auth.uid`) or verified admins. |
| Cross-Site Scripting (XSS) | `src/` | All user-provided inputs (names, reviews, addresses, search queries) are rendered via safe JSX bindings with no raw HTML injection (`dangerouslySetInnerHTML`, `innerHTML`, or `eval`). |

---

## PoC Verification

### 1. Client-Side Order Price Tampering & Arbitrary Stock Zeroing
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Server-Side Price Enforcement & Unrestricted Stock Decrement |
| Impact | Critical |
| Affected File | `firebase/firestore.rules:183-227`, `src/services/orderService.js:56-102` |
| Test Scenario | Authenticated customer submits a forged Firestore `orders` document with `total: 1` or sends an `updateDoc` on `products/rm-101` setting `stock: 0`. |

#### How It Was Fixed
Firestore rules now deny all client-side `create` operations on `orders` and all non-admin `update` operations on `products`, while `src/services/orderService.js` invokes the `createValidatedOrder` Cloud Function to compute prices, coupons, and delivery fees from authoritative Firestore documents.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malicious client attempts `setDoc(doc(db, 'orders', 'RM-FAKE'), { total: 1, ... })` or `updateDoc(doc(db, 'products', 'rm-101'), { stock: 0 })` | Request reaches Firestore Security Rules |
| 2 | Rules evaluate `match /orders/{orderId}` (`allow create: if false;` at `firebase/firestore.rules:218`) and `match /products/{productId}` (`allow update: if isValidId(productId) && isAdmin() && isValidProduct(incoming());` at `firebase/firestore.rules:199`) | Direct client write rejected (`permission-denied`) |
| 3 | Legitimate checkout calls `httpsCallable(functions, 'createValidatedOrder')` at `src/services/orderService.js:68` | Server reads product prices, coupons, and `settings/store` inside a transaction and writes the verified order |

#### Conclusion
**Fix Verified** - Neither forged order totals nor arbitrary product stock modifications can succeed from the browser.

---

### 2. Payment Webhook Signature Length Crash (`RangeError`) & Replayed Confirmation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unhandled Exception (Denial of Service) & Non-Idempotent Webhook Processing |
| Impact | High |
| Affected File | `firebase/functions/index.js:239-330` |
| Test Scenario | Attacker sends `POST /verifyPaymentWebhook` with header `x-ruby-signature: invalid` (length 7 vs 64-byte SHA-256 hex digest) or replays a `VERIFIED` callback for a COD order. |

#### How It Was Fixed
Added `timingSafeMatch()` to compare UTF-8 buffer byte lengths before calling `crypto.timingSafeEqual`, switched HMAC computation to `req.rawBody`, added IP rate limiting, and wrapped order confirmation inside a Firestore transaction with COD rejection and idempotency checks.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST` request arrives with `x-ruby-signature: invalid` | Passes rate limit at `firebase/functions/index.js:246` |
| 2 | `timingSafeMatch(signature, expectedSig)` checks `cleanProvided.length !== cleanExpected.length` at `firebase/functions/index.js:41` | Returns `false` without throwing `RangeError` |
| 3 | Handler responds with HTTP `403 { error: 'Invalid webhook signature.' }` at `firebase/functions/index.js:268`; valid requests for COD or already-paid orders are safely rejected or handled idempotently inside `db.runTransaction` (`firebase/functions/index.js:285-323`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Malformed signature headers return clean 403 responses and cannot crash the webhook endpoint or double-process orders.

---

### 3. Privilege Escalation & Admin Profile Update Lockout
#### Summary
| Field | Value |
|---|---|
| Issue Type | Self-Assigned Role Prevention & Rule Schema Mismatch |
| Impact | High |
| Affected File | `firebase/firestore.rules:38-53, 173-190` |
| Test Scenario | Customer sends `setDoc(doc(db, 'users', uid), { ..., role: 'admin' })` on signup or `updateDoc` changing `role` to `'admin'`. |

#### How It Was Fixed
`match /users/{userId}` requires `incoming().role == 'customer'` and `request.time` timestamps on `create`, enforces immutable `role`, `uid`, and `createdAt` for non-admin updates, and leaves `admins/{userId}` completely non-writable from clients.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Customer submits `role: 'admin'` during `users/{uid}` create or update | Request reaches Firestore rules |
| 2 | `allow create` evaluates `incoming().role == 'customer'` (`firebase/firestore.rules:178`); `allow update` evaluates `incoming().role == existing().role` (`firebase/firestore.rules:186`) | Rejected with `permission-denied` |
| 3 | Attempted write to `admins/{uid}` hits `allow list, write: if false;` (`firebase/firestore.rules:195`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Customers cannot self-assign admin privileges via `users` or `admins`, while verified admins can still update their own delivery profile fields.

---

### 4. Login Open-Redirect Parameter Validation
#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Open Redirect |
| Impact | Medium |
| Affected File | `src/pages/AuthPages.jsx:40-44` |
| Test Scenario | User visits `/login?redirect=//evil.example/phish` or `/login?redirect=https://evil.example` and signs in. |

#### How It Was Fixed
Added an internal-path validation check requiring `rawRedirect` to begin with `/` and not `//`, defaulting any external or protocol-relative target to `/account`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Query param `redirect=//evil.example/phish` is read via `useSearchParams()` | `rawRedirect` equals `//evil.example/phish` |
| 2 | `rawRedirect.startsWith('/') && !rawRedirect.startsWith('//')` evaluates to `false` at `src/pages/AuthPages.jsx:43` | Falls back to `'/account'` |
| 3 | Post-login `navigate(redirectTarget)` routes to `/account` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Sign-in redirects are confined to internal application routes.
