import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  Heart,
  LogOut,
  Package,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { BD_DIVISIONS, formatBDT, formatDate } from '../utils/formatters';
import ProductCard from '../components/ProductCard';
import ProductVisual from '../components/ProductVisual';
import { fetchOrderById } from '../services/orderService';
import { deleteUserFile, fetchUserFiles, uploadUserFile } from '../services/fileService';
import { sendCurrentUserVerificationEmail } from '../services/authService';
import AdminDashboardPage from '../admin/AdminDashboardPage';

const ORDER_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

function formatFileSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AccountPage() {
  useDocumentTitle('My Account', 'Manage your Ruby Mart profile and saved delivery details.');
  const { user, orders, wishlist, updateProfile, refreshUserSession, logoutUser } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.displayName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [division, setDivision] = useState(user?.division || 'Dhaka');
  const [area, setArea] = useState(user?.area || '');
  const [address, setAddress] = useState(user?.address || '');
  const [saving, setSaving] = useState(false);
  const [verifyingAdmin, setVerifyingAdmin] = useState(false);

  const [userFiles, setUserFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.displayName || '');
      setPhone(user.phone || '');
      setDivision(user.division || 'Dhaka');
      setArea(user.area || '');
      setAddress(user.address || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user?.uid || user.isAdmin) {
      setUserFiles([]);
      return undefined;
    }
    setFilesLoading(true);
    fetchUserFiles(user.uid)
      .then((rows) => {
        if (active) setUserFiles(rows);
      })
      .catch((err) => {
        if (active) {
          showToast(err?.message || 'Unable to load your uploaded files.', 'error');
        }
      })
      .finally(() => {
        if (active) setFilesLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast, user?.isAdmin, user?.uid]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-500">
          <User className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-zinc-950">Sign in to view your account</h1>
        <p className="text-sm text-zinc-600">
          Manage your Bangladesh delivery addresses and track active orders.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link to="/login" className="px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold">
            Sign In
          </Link>
          <Link to="/register" className="px-5 py-2.5 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (user.isAdmin) {
    return <AdminDashboardPage />;
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({
        displayName: name,
        phone,
        division,
        area,
        address,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const uploaded = await uploadUserFile(user.uid, file);
      setUserFiles((prev) => [uploaded, ...prev]);
      showToast(`${uploaded.fileName} uploaded.`);
    } catch (error) {
      showToast(error?.message || 'File upload failed.', 'error');
    } finally {
      setUploadingFile(false);
      input.value = '';
    }
  };

  const handleDeleteFile = async (fileRecord) => {
    try {
      await deleteUserFile(fileRecord);
      setUserFiles((prev) => prev.filter((f) => f.id !== fileRecord.id));
      showToast('File removed.', 'info');
    } catch (error) {
      showToast(error?.message || 'Unable to delete file.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
            Welcome, {user.displayName}
          </h1>
          <p className="text-sm text-zinc-600 mt-1">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {user.isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-semibold hover:bg-zinc-800"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Admin Dashboard</span>
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logoutUser();
              navigate('/');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {user.email?.toLowerCase() === 'suhail0168@gmail.com' && !user.isAdmin && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 space-y-3 text-sm text-amber-950">
          <p className="font-bold">Admin Verification Required for {user.email}</p>
          <p className="text-xs leading-relaxed">
            Your account is currently signed in with <span className="font-semibold">emailVerified: {String(Boolean(user.emailVerified))}</span> and no <span className="font-mono-data">{`{ admin: true }`}</span> token claim yet, so Firebase security rules classify this session as <span className="font-semibold">customer</span>. Verify your email (or sign in via Google Sign-In) and refresh your session to activate the Admin Dashboard.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {!user.emailVerified && (
              <button
                type="button"
                disabled={verifyingAdmin}
                onClick={async () => {
                  setVerifyingAdmin(true);
                  try {
                    await sendCurrentUserVerificationEmail();
                    showToast(`Verification email sent to ${user.email}.`);
                  } catch (err) {
                    showToast(err?.message || 'Unable to send verification email.', 'error');
                  } finally {
                    setVerifyingAdmin(false);
                  }
                }}
                className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A40D25] disabled:opacity-60 cursor-pointer"
              >
                Send Verification Email
              </button>
            )}
            <button
              type="button"
              disabled={verifyingAdmin}
              onClick={async () => {
                setVerifyingAdmin(true);
                try {
                  const updated = await refreshUserSession();
                  if (updated?.isAdmin) {
                    showToast('Admin session verified.');
                    navigate('/admin');
                  } else {
                    showToast('Email is still unverified or claim not applied yet.', 'info');
                  }
                } catch (err) {
                  showToast(err?.message || 'Unable to refresh session.', 'error');
                } finally {
                  setVerifyingAdmin(false);
                }
              }}
              className="px-4 py-2 rounded-lg border border-amber-400 bg-white text-xs font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-60 cursor-pointer"
            >
              {verifyingAdmin ? 'Refreshing...' : 'Refresh Admin Status'}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Link to="/orders" className="rounded-xl border border-zinc-200 p-5 hover:border-zinc-400 transition-colors">
          <p className="text-xs font-semibold text-zinc-500">Total Orders</p>
          <p className="font-display text-2xl font-bold text-zinc-950 mt-1 tabular-nums">{orders.length}</p>
        </Link>
        <Link to="/wishlist" className="rounded-xl border border-zinc-200 p-5 hover:border-zinc-400 transition-colors">
          <p className="text-xs font-semibold text-zinc-500">Saved Wishlist</p>
          <p className="font-display text-2xl font-bold text-zinc-950 mt-1 tabular-nums">{wishlist.length}</p>
        </Link>
        <div className="rounded-xl border border-zinc-200 p-5">
          <p className="text-xs font-semibold text-zinc-500">Uploaded Files</p>
          <p className="font-display text-2xl font-bold text-zinc-950 mt-1 tabular-nums">{userFiles.length}</p>
        </div>
        <div className="rounded-xl border border-zinc-200 p-5">
          <p className="text-xs font-semibold text-zinc-500">Account Role</p>
          <p className="font-display text-2xl font-bold text-zinc-950 mt-1 capitalize">{user.role}</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 space-y-4">
        <h2 className="text-lg font-bold text-zinc-950">Profile & Default Delivery Address</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="01712345678"
              className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Division</label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
            >
              {Object.keys(BD_DIVISIONS).map((div) => (
                <option key={div} value={div}>{div}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Area</label>
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="e.g. Banani"
              className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Street Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House, Road, Block"
            className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Profile Changes'}
        </button>
      </form>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-zinc-950">My Uploaded Files</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Upload payment slips, receipts, or delivery documents (JPEG, PNG, WebP, PDF, TXT, CSV under 10 MB).
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploadingFile ? 'Uploading...' : 'Upload File'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,text/csv"
              onChange={handleFileUpload}
              disabled={uploadingFile}
              className="sr-only"
            />
          </label>
        </div>

        {filesLoading ? (
          <p className="text-sm text-zinc-500 py-4">Loading your uploaded files...</p>
        ) : userFiles.length === 0 ? (
          <p className="text-sm text-zinc-500 py-4 border-t border-zinc-100">
            No files uploaded yet.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 border-t border-zinc-100">
            {userFiles.map((file) => (
              <li key={file.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-[#C8102E] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{file.fileName}</p>
                    <p className="text-xs text-zinc-500">
                      {formatFileSize(file.sizeBytes)} · Uploaded {formatDate(file.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={file.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleDeleteFile(file)}
                    className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                    aria-label={`Delete ${file.fileName}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function OrdersPage() {
  useDocumentTitle('My Orders', 'Track your Ruby Mart orders and receipts.');
  const { orders } = useStore();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="pb-6 border-b border-zinc-200 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">My Orders</h1>
          <p className="text-sm text-zinc-600 mt-1">Review recent purchases and shipment progress.</p>
        </div>
        <Link to="/shop" className="text-sm font-semibold text-[#C8102E] hover:underline">
          Continue Shopping
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-12 text-center space-y-3">
          <Package className="h-8 w-8 text-zinc-400 mx-auto" />
          <p className="text-base font-semibold text-zinc-900">No orders placed yet</p>
          <Link
            to="/shop"
            className="inline-flex px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold"
          >
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block rounded-xl border border-zinc-200 p-5 hover:border-zinc-400 transition-colors bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono-data text-sm font-semibold text-zinc-950">{order.id}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Placed {formatDate(order.createdAt)} · {order.items.length}{' '}
                    {order.items.length === 1 ? 'item' : 'items'} · {order.paymentMethod}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-zinc-950 tabular-nums">{formatBDT(order.total)}</p>
                  <p className="text-xs font-semibold text-[#C8102E] mt-0.5">
                    {order.status} · {order.paymentStatus}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetailsPage() {
  const { id } = useParams();
  const { orders } = useStore();
  const cachedOrder = orders.find((o) => o.id === id);
  const [remoteOrder, setRemoteOrder] = useState(null);
  const [orderError, setOrderError] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(false);

  useEffect(() => {
    let active = true;
    setOrderError(null);
    if (cachedOrder || !id) {
      setRemoteOrder(null);
      setLoadingOrder(false);
      return;
    }
    setLoadingOrder(true);
    fetchOrderById(id)
      .then((res) => {
        if (active) setRemoteOrder(res);
      })
      .catch((err) => {
        if (active) {
          setRemoteOrder(null);
          let msg = err?.message || 'Unable to load order from Firestore.';
          if (msg.startsWith('{')) {
            try {
              const parsed = JSON.parse(msg);
              if (parsed?.error) msg = parsed.error;
            } catch {
              // keep raw message
            }
          }
          setOrderError(msg);
        }
      })
      .finally(() => {
        if (active) setLoadingOrder(false);
      });
    return () => {
      active = false;
    };
  }, [cachedOrder, id]);

  const order = cachedOrder || remoteOrder;

  useDocumentTitle(order ? `Order ${order.id}` : 'Order Details');

  if (loadingOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-zinc-500">
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-zinc-950">
          {orderError ? 'Unable to Access Order' : 'Order Not Found'}
        </h1>
        {orderError && <p className="text-sm text-red-700">{orderError}</p>}
        <Link to="/orders" className="inline-flex px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const activeStepIndex = ORDER_STEPS.indexOf(order.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <Link to="/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 mb-2">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Orders</span>
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 font-mono-data">
            {order.id}
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Placed on {formatDate(order.createdAt)} · Payment Status:{' '}
            <span className="font-semibold text-zinc-900">{order.paymentStatus}</span>
          </p>
        </div>

        <div className="text-left sm:text-right">
          <p className="text-xs text-zinc-500">Order Status</p>
          <p className="text-lg font-bold text-[#C8102E]">{order.status}</p>
        </div>
      </div>

      {activeStepIndex >= 0 && (
        <div className="rounded-xl border border-zinc-200 p-5 bg-zinc-50">
          <div className="grid grid-cols-5 gap-2">
            {ORDER_STEPS.map((step, idx) => {
              const reached = idx <= activeStepIndex;
              return (
                <div key={step} className="space-y-2">
                  <div className={`h-1.5 rounded-full ${reached ? 'bg-[#C8102E]' : 'bg-zinc-200'}`} />
                  <p className={`text-xs font-semibold ${reached ? 'text-zinc-950' : 'text-zinc-400'}`}>
                    {step}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-bold text-zinc-950">Ordered Items</h2>
          <div className="divide-y divide-zinc-200 border-y border-zinc-200">
            {order.items.map((item, idx) => (
              <div key={`${item.productId}-${idx}`} className="py-4 flex items-center gap-4">
                <div className="w-16 h-14 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0">
                  <ProductVisual image={item.image} svgType={item.svgType} alt={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <Link to={`/product/${item.slug}`} className="text-sm font-semibold text-zinc-900 hover:text-[#C8102E]">
                    {item.name}
                  </Link>
                  <p className="text-xs text-zinc-500">
                    Qty {item.quantity} · {item.color} · {item.size} · {item.sku}
                  </p>
                </div>
                <span className="text-sm font-bold text-zinc-900 tabular-nums">
                  {formatBDT(item.unitPrice * item.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-xl border border-zinc-200 p-5 space-y-2 text-sm">
            <h2 className="font-bold text-zinc-950">Delivery Information</h2>
            <p className="font-medium text-zinc-900">{order.customer.fullName}</p>
            <p className="text-zinc-600">{order.customer.phone} · {order.customer.email}</p>
            <p className="text-zinc-600">
              {order.customer.address}, {order.customer.area}, {order.customer.district},{' '}
              {order.customer.division}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 space-y-2.5 text-sm">
            <h2 className="font-bold text-zinc-950">Payment Breakdown</h2>
            <div className="flex justify-between">
              <span className="text-zinc-600">Method</span>
              <span className="font-medium text-zinc-900">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-600">Subtotal</span>
              <span className="tabular-nums">{formatBDT(order.subtotal)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.couponCode})</span>
                <span className="tabular-nums">-{formatBDT(order.discount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-zinc-600">Delivery</span>
              <span className="tabular-nums">
                {order.deliveryCharge === 0 ? 'Free' : formatBDT(order.deliveryCharge)}
              </span>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-zinc-200 font-bold text-base">
              <span>Total</span>
              <span className="tabular-nums">{formatBDT(order.total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function WishlistPage() {
  useDocumentTitle('Wishlist', 'Products saved to your Ruby Mart wishlist.');
  const { products, wishlist } = useStore();
  const savedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="pb-6 border-b border-zinc-200">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
          Saved Wishlist <span className="text-zinc-500 font-normal tabular-nums">({savedProducts.length})</span>
        </h1>
        <p className="text-sm text-zinc-600 mt-1">Keep track of items you want to purchase later.</p>
      </div>

      {savedProducts.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-12 text-center space-y-3">
          <Heart className="h-8 w-8 text-zinc-400 mx-auto" />
          <p className="text-base font-semibold text-zinc-900">Your wishlist is empty</p>
          <p className="text-sm text-zinc-600">Tap the heart icon on any product to save it here.</p>
          <Link
            to="/shop"
            className="inline-flex px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {savedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
