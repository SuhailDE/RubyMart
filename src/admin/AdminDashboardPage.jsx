import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  Database,
  ExternalLink,
  FileText,
  LogOut,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatBDT, formatDate } from '../utils/formatters';
import {
  deleteCategoryAdmin,
  deleteCouponAdmin,
  deleteProductAdmin,
  deleteReviewAdmin,
  fetchAllFilesAdmin,
  fetchAllOrdersAdmin,
  fetchCustomersAdmin,
  saveBannerAdmin,
  saveCategoryAdmin,
  saveCouponAdmin,
  saveProductAdmin,
  saveSettingsAdmin,
  updateOrderStatusAdmin,
  uploadCatalogImage,
} from '../services/adminService';
import { ADMIN_UID } from '../services/authService';
import { useToast } from '../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';

const ORDER_STATUSES = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
];

const PAYMENT_STATUSES = [
  'Pending (COD)',
  'Awaiting Server Verification',
  'Paid (Verified)',
  'Refunded',
];

const EMPTY_PRODUCT_FORM = {
  id: '',
  name: '',
  slug: '',
  brand: '',
  categorySlug: 'electronics',
  subcategory: '',
  sku: '',
  price: 1500,
  discountPercent: 0,
  stock: 10,
  sizesText: 'Standard',
  colorsText: 'Default',
  description: '',
  image: '',
  featured: false,
  trending: false,
  bestSeller: false,
  newArrival: true,
  isActive: true,
};

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard', 'Ruby Mart store operations, inventory, and orders.');
  const { showToast } = useToast();
  const navigate = useNavigate();
  const {
    user,
    products,
    categories,
    coupons,
    banners,
    reviews,
    storeSettings,
    catalogError,
    seededInFirestore,
    seedFirestore,
    refreshCatalog,
    logoutUser,
  } = useStore();

  const [activeTab, setActiveTab] = useState('overview');
  const [adminOrders, setAdminOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [allFiles, setAllFiles] = useState([]);
  const [selectedUserUid, setSelectedUserUid] = useState(null);
  const [adminLoadError, setAdminLoadError] = useState(null);
  const [seeding, setSeeding] = useState(false);

  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [showProductForm, setShowProductForm] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    type: 'percent',
    value: 10,
    minSubtotal: 1000,
    description: '',
  });

  const [newCategory, setNewCategory] = useState({ name: '', slug: '', description: '' });
  const [settingsForm, setSettingsForm] = useState(storeSettings);

  useEffect(() => {
    setSettingsForm(storeSettings);
  }, [storeSettings]);

  const loadAdminCollections = async () => {
    setAdminLoadError(null);
    try {
      const [ordersRes, customersRes, filesRes] = await Promise.all([
        fetchAllOrdersAdmin(),
        fetchCustomersAdmin(),
        fetchAllFilesAdmin(),
      ]);
      setAdminOrders(ordersRes);
      setCustomers(customersRes);
      setAllFiles(filesRes);
      if (customersRes.length > 0) {
        setSelectedUserUid((prev) => prev || customersRes[0].uid);
      }
    } catch (error) {
      let msg = error?.message || 'Unable to load admin orders, users, and files.';
      if (msg.startsWith('{')) {
        try {
          const parsed = JSON.parse(msg);
          if (parsed?.error) msg = parsed.error;
        } catch {
          // keep original message
        }
      }
      setAdminLoadError(msg);
      showToast(msg, 'error');
    }
  };

  useEffect(() => {
    loadAdminCollections();
  }, []);

  const filesByUser = useMemo(() => {
    const map = {};
    for (const file of allFiles) {
      const uid = file.userId;
      if (!uid) continue;
      if (!map[uid]) map[uid] = [];
      map[uid].push(file);
    }
    return map;
  }, [allFiles]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.uid === selectedUserUid) || null,
    [customers, selectedUserUid]
  );

  const selectedUserFiles = useMemo(
    () => (selectedUserUid ? filesByUser[selectedUserUid] || [] : []),
    [filesByUser, selectedUserUid]
  );

  const totalSales = useMemo(
    () => adminOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0),
    [adminOrders]
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= 15),
    [products]
  );

  const bestSellers = useMemo(
    () => [...products].sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0)).slice(0, 5),
    [products]
  );

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedFirestore();
      await loadAdminCollections();
    } catch (error) {
      showToast(error?.message || 'Unable to seed Firestore. Check deployed rules.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleImageUpload = async (e) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadCatalogImage(file, 'products');
      setProductForm((prev) => ({ ...prev, image: url }));
      showToast('Product image uploaded to Firebase Storage.');
    } catch (error) {
      showToast(error?.message || 'Upload failed. Check Firebase Storage setup and rules.', 'error');
    } finally {
      setUploadingImg(false);
      input.value = '';
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const cat = categories.find((c) => c.slug === productForm.categorySlug);
    const slug =
      productForm.slug.trim() ||
      productForm.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const parsedSizes = String(productForm.sizesText || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedColors = String(productForm.colorsText || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await saveProductAdmin({
        ...productForm,
        slug,
        categoryName: cat?.name || 'General',
        sizes: parsedSizes.length > 0 ? parsedSizes : ['Standard'],
        colors: parsedColors.length > 0 ? parsedColors : ['Default'],
        highlights: productForm.highlights || ['Quality checked by Ruby Mart'],
        svgType: cat?.svgType || 'electronics',
      });
      showToast('Product saved to Firestore.');
      setShowProductForm(false);
      setProductForm(EMPTY_PRODUCT_FORM);
      await refreshCatalog();
    } catch (error) {
      showToast(error?.message || 'Failed to save product.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProductAdmin(deleteTarget.id);
      showToast(`${deleteTarget.name} deleted.`);
      setDeleteTarget(null);
      await refreshCatalog();
    } catch (error) {
      showToast(error?.message || 'Delete failed.', 'error');
    }
  };

  const handleOrderUpdate = async (orderId, nextStatus, nextPaymentStatus) => {
    try {
      await updateOrderStatusAdmin(orderId, nextStatus, nextPaymentStatus);
      setAdminOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: nextStatus, paymentStatus: nextPaymentStatus || o.paymentStatus }
            : o
        )
      );
      showToast(`Order ${orderId} updated.`);
    } catch (error) {
      showToast(error?.message || 'Unable to update order.', 'error');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    if (!newCoupon.code.trim()) return;
    try {
      await saveCouponAdmin(newCoupon);
      showToast(`Coupon ${newCoupon.code.toUpperCase()} saved.`);
      setNewCoupon({ code: '', type: 'percent', value: 10, minSubtotal: 1000, description: '' });
      await refreshCatalog();
    } catch (error) {
      showToast(error?.message || 'Unable to save coupon.', 'error');
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim()) return;
    const slug =
      newCategory.slug.trim() ||
      newCategory.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    try {
      await saveCategoryAdmin({ ...newCategory, slug, svgType: 'electronics', image: null });
      showToast(`Category ${newCategory.name} saved.`);
      setNewCategory({ name: '', slug: '', description: '' });
      await refreshCatalog();
    } catch (error) {
      showToast(error?.message || 'Unable to save category.', 'error');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await saveSettingsAdmin(settingsForm);
      showToast('Store delivery and payment settings saved.');
      await refreshCatalog();
    } catch (error) {
      showToast(error?.message || 'Unable to save settings.', 'error');
    }
  };

  const userDirectorySection = (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 rounded-2xl border border-zinc-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-950">
              All Firestore Users ({customers.length})
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Click any user to inspect their uploaded files.
            </p>
          </div>
          <span className="text-xs font-semibold text-zinc-600 tabular-nums">
            {allFiles.length} total files
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold">Created</th>
                <th className="py-3 px-4 font-semibold text-right">Files</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-sm text-zinc-500">
                    No user documents loaded from Firestore yet.
                  </td>
                </tr>
              ) : (
                customers.map((c) => {
                  const userFiles = filesByUser[c.uid] || [];
                  const isSelected = selectedUserUid === c.uid;
                  return (
                    <tr
                      key={c.uid}
                      onClick={() => setSelectedUserUid(c.uid)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#FDF2F4]' : 'hover:bg-zinc-50'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-zinc-900">{c.displayName || 'Customer'}</p>
                        <p className="text-xs text-zinc-500 capitalize">
                          {c.role === 'admin' || c.uid === ADMIN_UID || c.uid === user?.uid
                            ? 'admin'
                            : c.role || 'customer'}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-zinc-700">{c.email}</td>
                      <td className="py-3 px-4 text-xs text-zinc-600 whitespace-nowrap">
                        {formatDate(c.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 rounded-md bg-zinc-100 text-xs font-semibold text-zinc-800 tabular-nums">
                          {userFiles.length}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="lg:col-span-5 rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-zinc-100">
          <div>
            <h3 className="text-base font-bold text-zinc-950">
              {selectedCustomer
                ? `Uploaded Files — ${selectedCustomer.displayName || selectedCustomer.email}`
                : 'User Uploaded Files'}
            </h3>
            {selectedCustomer && (
              <p className="text-xs text-zinc-500 mt-0.5">
                {selectedCustomer.email} · Joined {formatDate(selectedCustomer.createdAt)}
              </p>
            )}
          </div>
          <span className="text-xs font-semibold text-[#C8102E] tabular-nums shrink-0">
            {selectedUserFiles.length} {selectedUserFiles.length === 1 ? 'file' : 'files'}
          </span>
        </div>

        {!selectedCustomer ? (
          <p className="text-sm text-zinc-500 py-6 text-center">
            Select a user from the list to view their uploaded files.
          </p>
        ) : selectedUserFiles.length === 0 ? (
          <p className="text-sm text-zinc-500 py-6 text-center">
            This user has not uploaded any files yet.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 max-h-96 overflow-y-auto">
            {selectedUserFiles.map((file) => (
              <li key={file.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-[#C8102E] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">{file.fileName}</p>
                    <p className="text-xs text-zinc-500">
                      {file.contentType} · {formatBytes(file.sizeBytes)} · {formatDate(file.createdAt)}
                    </p>
                  </div>
                </div>
                {file.downloadUrl && (
                  <a
                    href={file.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 shrink-0"
                  >
                    <span>View</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#C8102E] text-white text-xs font-semibold">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin</span>
            </span>
            <p className="text-xs font-semibold text-zinc-600">
              Signed in as {user?.email || 'suhail0168@gmail.com'} · rubymart-e0c92
            </p>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950 mt-2">
            Ruby Mart Admin Dashboard
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Inspect all Firestore users and uploaded files, and manage catalog, inventory, orders, coupons, banners, and settings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] disabled:opacity-60 cursor-pointer"
          >
            <Database className="h-4 w-4" />
            <span>
              {seeding
                ? 'Seeding Firestore...'
                : seededInFirestore
                  ? 'Re-Sync Seed Data'
                  : 'Seed Initial Catalog to Firestore'}
            </span>
          </button>
          <Link
            to="/shop"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
          >
            View Storefront
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logoutUser();
              navigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-zinc-300 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {(catalogError || adminLoadError) && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-800 space-y-1">
          <p className="font-semibold text-red-950">Firestore Connection / Security Rules Notice</p>
          {catalogError && <p>Catalog: {catalogError}</p>}
          {adminLoadError && <p>Admin Collections: {adminLoadError}</p>}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-zinc-100 rounded-xl w-fit">
        {[
          { id: 'overview', label: 'Overview & Users' },
          { id: 'products', label: 'Products & Inventory' },
          { id: 'orders', label: 'Orders' },
          { id: 'merchandising', label: 'Categories, Coupons & Settings' },
          { id: 'customers', label: 'Users, Files & Reviews' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border border-zinc-200 p-5 bg-white space-y-2">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-semibold">Total Sales</span>
                <TrendingUp className="h-4 w-4 text-[#C8102E]" />
              </div>
              <p className="font-display text-2xl font-bold text-zinc-950 tabular-nums">
                {formatBDT(totalSales)}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 p-5 bg-white space-y-2">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-semibold">Total Orders</span>
                <ShoppingCart className="h-4 w-4 text-[#C8102E]" />
              </div>
              <p className="font-display text-2xl font-bold text-zinc-950 tabular-nums">
                {adminOrders.length}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 p-5 bg-white space-y-2">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-semibold">Registered Users</span>
                <Users className="h-4 w-4 text-[#C8102E]" />
              </div>
              <p className="font-display text-2xl font-bold text-zinc-950 tabular-nums">
                {customers.length}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 p-5 bg-white space-y-2">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-semibold">Uploaded Files</span>
                <FileText className="h-4 w-4 text-[#C8102E]" />
              </div>
              <p className="font-display text-2xl font-bold text-zinc-950 tabular-nums">
                {allFiles.length}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 p-5 bg-white space-y-2">
              <div className="flex items-center justify-between text-zinc-500">
                <span className="text-xs font-semibold">Total Products</span>
                <Boxes className="h-4 w-4 text-[#C8102E]" />
              </div>
              <p className="font-display text-2xl font-bold text-zinc-950 tabular-nums">
                {products.length}
              </p>
            </div>
          </div>

          {userDirectorySection}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-zinc-950 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  Low-Stock Products (&le; 15)
                </h2>
                <span className="text-xs text-zinc-500 tabular-nums">{lowStockProducts.length} items</span>
              </div>
              <ul className="divide-y divide-zinc-100 text-sm">
                {lowStockProducts.slice(0, 6).map((p) => (
                  <li key={p.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-zinc-900">{p.name}</p>
                      <p className="text-xs text-zinc-500 font-mono-data">{p.sku}</p>
                    </div>
                    <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded tabular-nums">
                      {p.stock} left
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
              <h2 className="text-base font-bold text-zinc-950">Best-Selling Products</h2>
              <ul className="divide-y divide-zinc-100 text-sm">
                {bestSellers.map((p) => (
                  <li key={p.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-zinc-900">{p.name}</p>
                      <p className="text-xs text-zinc-500">
                        {p.categoryName} · {p.reviewCount} reviews
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-zinc-900">
                      {formatBDT(p.price)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-zinc-950">Catalog Products ({products.length})</h2>
            <button
              type="button"
              onClick={() => {
                setProductForm(EMPTY_PRODUCT_FORM);
                setShowProductForm((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{showProductForm ? 'Close Form' : 'Add Product'}</span>
            </button>
          </div>

          {showProductForm && (
            <form
              onSubmit={handleSaveProduct}
              className="rounded-2xl border border-zinc-200 bg-zinc-50 p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-zinc-950">
                {productForm.id ? `Edit ${productForm.name}` : 'Create New Product'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Brand</label>
                  <input
                    type="text"
                    required
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    placeholder="RM-ELC-201"
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Category</label>
                  <select
                    value={productForm.categorySlug}
                    onChange={(e) => setProductForm({ ...productForm, categorySlug: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  >
                    {categories.length === 0 ? (
                      <option value="electronics">Electronics (seed or add categories first)</option>
                    ) : (
                      categories.map((c) => (
                        <option key={c.id} value={c.slug}>{c.name}</option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Price (BDT ৳)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="90"
                    value={productForm.discountPercent}
                    onChange={(e) =>
                      setProductForm({ ...productForm, discountPercent: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: Number(e.target.value) })}
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Image URL or Firebase Storage Upload
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={productForm.image || ''}
                      onChange={(e) => setProductForm({ ...productForm, image: e.target.value })}
                      placeholder="https://... or upload below"
                      className="flex-1 h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-800 hover:bg-zinc-100 cursor-pointer shrink-0">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploadingImg ? 'Uploading...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Subcategory</label>
                  <input
                    type="text"
                    value={productForm.subcategory || ''}
                    onChange={(e) => setProductForm({ ...productForm, subcategory: e.target.value })}
                    placeholder="e.g. Audio"
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Sizes / Options (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={productForm.sizesText || ''}
                    onChange={(e) => setProductForm({ ...productForm, sizesText: e.target.value })}
                    placeholder="S, M, L or Standard"
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Colors (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={productForm.colorsText || ''}
                    onChange={(e) => setProductForm({ ...productForm, colorsText: e.target.value })}
                    placeholder="Black, White"
                    className="w-full h-10 px-3 text-sm bg-white border border-zinc-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                  className="w-full p-3 text-sm bg-white border border-zinc-300 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap gap-5 text-xs font-medium text-zinc-700">
                {[
                  ['featured', 'Featured'],
                  ['trending', 'Trending'],
                  ['bestSeller', 'Best Seller'],
                  ['newArrival', 'New Arrival'],
                  ['isActive', 'Active in Store'],
                ].map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(productForm[key])}
                      onChange={(e) => setProductForm({ ...productForm, [key]: e.target.checked })}
                      className="accent-[#C8102E]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#C8102E] text-white text-sm font-semibold hover:bg-[#A40D25] cursor-pointer"
              >
                Save Product to Firestore
              </button>
            </form>
          )}

          <div className="rounded-2xl border border-zinc-200 bg-white overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
                <tr>
                  <th className="py-3 px-4 font-semibold">SKU</th>
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-4 font-semibold">Stock</th>
                  <th className="py-3 px-4 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-mono-data text-xs text-zinc-600">{p.sku}</td>
                    <td className="py-3 px-4 font-medium text-zinc-900">{p.name}</td>
                    <td className="py-3 px-4 text-zinc-600">{p.categoryName}</td>
                    <td className="py-3 px-4 tabular-nums font-semibold">{formatBDT(p.price)}</td>
                    <td className="py-3 px-4 tabular-nums">{p.stock}</td>
                    <td className="py-3 px-4 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setProductForm({
                            ...p,
                            sizesText: Array.isArray(p.sizes) ? p.sizes.join(', ') : 'Standard',
                            colorsText: Array.isArray(p.colors) ? p.colors.join(', ') : 'Default',
                          });
                          setShowProductForm(true);
                        }}
                        className="text-xs font-semibold text-[#C8102E] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(p)}
                        className="text-xs font-semibold text-zinc-500 hover:text-red-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="rounded-2xl border border-zinc-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-500">
              <tr>
                <th className="py-3 px-4 font-semibold">Order ID</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Total</th>
                <th className="py-3 px-4 font-semibold">Payment Status</th>
                <th className="py-3 px-4 font-semibold">Order Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {adminOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-zinc-500">
                    No Firestore orders recorded yet.
                  </td>
                </tr>
              ) : (
                adminOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 px-4 font-mono-data font-semibold">
                      <Link to={`/orders/${order.id}`} className="hover:text-[#C8102E]">
                        {order.id}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-zinc-900">{order.customer?.fullName}</p>
                      <p className="text-xs text-zinc-500">{order.customer?.district}</p>
                    </td>
                    <td className="py-3 px-4 text-zinc-600">{formatDate(order.createdAt)}</td>
                    <td className="py-3 px-4 font-semibold tabular-nums">{formatBDT(order.total)}</td>
                    <td className="py-3 px-4">
                      <select
                        value={order.paymentStatus}
                        onChange={(e) => handleOrderUpdate(order.id, order.status, e.target.value)}
                        className="h-8 px-2 text-xs bg-white border border-zinc-300 rounded-md"
                      >
                        {PAYMENT_STATUSES.map((ps) => (
                          <option key={ps} value={ps}>{ps}</option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={order.status}
                        onChange={(e) => handleOrderUpdate(order.id, e.target.value, order.paymentStatus)}
                        className="h-8 px-2 text-xs bg-white border border-zinc-300 rounded-md"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'merchandising' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-5">
            <h2 className="text-base font-bold text-zinc-950">Promo Coupons</h2>
            <form onSubmit={handleCreateCoupon} className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="CODE (e.g. EID15)"
                value={newCoupon.code}
                onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                className="h-9 px-3 text-sm border border-zinc-300 rounded-lg uppercase"
                required
              />
              <select
                value={newCoupon.type}
                onChange={(e) => setNewCoupon({ ...newCoupon, type: e.target.value })}
                className="h-9 px-3 text-sm border border-zinc-300 rounded-lg bg-white"
              >
                <option value="percent">Percentage Off</option>
                <option value="free_shipping">Free Shipping</option>
              </select>
              <input
                type="number"
                placeholder="Value (%)"
                value={newCoupon.value}
                onChange={(e) => setNewCoupon({ ...newCoupon, value: Number(e.target.value) })}
                className="h-9 px-3 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
              <input
                type="number"
                placeholder="Min Subtotal ৳"
                value={newCoupon.minSubtotal}
                onChange={(e) => setNewCoupon({ ...newCoupon, minSubtotal: Number(e.target.value) })}
                className="h-9 px-3 text-sm border border-zinc-300 rounded-lg tabular-nums"
              />
              <input
                type="text"
                placeholder="Description"
                value={newCoupon.description}
                onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                className="col-span-2 h-9 px-3 text-sm border border-zinc-300 rounded-lg"
              />
              <button
                type="submit"
                className="col-span-2 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A40D25] cursor-pointer"
              >
                Save Coupon
              </button>
            </form>

            <ul className="divide-y divide-zinc-100 text-sm">
              {coupons.map((c) => (
                <li key={c.code} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-mono-data font-semibold text-zinc-900">{c.code}</p>
                    <p className="text-xs text-zinc-500">{c.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteCouponAdmin(c.code);
                        await refreshCatalog();
                        showToast(`Coupon ${c.code} removed.`);
                      } catch (error) {
                        showToast(error?.message || 'Unable to delete coupon.', 'error');
                      }
                    }}
                    className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer"
                    aria-label={`Delete coupon ${c.code}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-6">
            <form
              onSubmit={handleCreateCategory}
              className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-3"
            >
              <h2 className="text-base font-bold text-zinc-950">Add Category</h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Category Name"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  className="h-9 px-3 text-sm border border-zinc-300 rounded-lg"
                  required
                />
                <input
                  type="text"
                  placeholder="slug (optional)"
                  value={newCategory.slug}
                  onChange={(e) => setNewCategory({ ...newCategory, slug: e.target.value })}
                  className="h-9 px-3 text-sm border border-zinc-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                placeholder="Short description"
                value={newCategory.description}
                onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                className="w-full h-9 px-3 text-sm border border-zinc-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
              >
                Save Category
              </button>

              {categories.length > 0 && (
                <ul className="divide-y divide-zinc-100 text-xs pt-2 border-t border-zinc-100 max-h-48 overflow-y-auto">
                  {categories.map((cat) => (
                    <li key={cat.id} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-semibold text-zinc-900">{cat.name}</span>{' '}
                        <span className="text-zinc-400 font-mono-data">/{cat.slug}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await deleteCategoryAdmin(cat.id);
                            await refreshCatalog();
                            showToast(`Category "${cat.name}" deleted.`);
                          } catch (error) {
                            showToast(error?.message || 'Unable to delete category.', 'error');
                          }
                        }}
                        className="text-zinc-400 hover:text-red-600 cursor-pointer p-1"
                        aria-label={`Delete category ${cat.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>

            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4"
            >
              <h2 className="text-base font-bold text-zinc-950">Delivery & Payment Settings</h2>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">Dhaka Fee ৳</label>
                  <input
                    type="number"
                    value={settingsForm.dhakaDeliveryFee}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, dhakaDeliveryFee: Number(e.target.value) })
                    }
                    className="w-full h-9 px-2.5 text-sm border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">Outside Dhaka ৳</label>
                  <input
                    type="number"
                    value={settingsForm.outsideDhakaDeliveryFee}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        outsideDhakaDeliveryFee: Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-2.5 text-sm border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-600 mb-1">Free Over ৳</label>
                  <input
                    type="number"
                    value={settingsForm.freeDeliveryThreshold}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        freeDeliveryThreshold: Number(e.target.value),
                      })
                    }
                    className="w-full h-9 px-2.5 text-sm border border-zinc-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-xs font-medium">
                {[
                  ['codEnabled', 'Cash on Delivery'],
                  ['bkashEnabled', 'bKash'],
                  ['nagadEnabled', 'Nagad'],
                  ['bankTransferEnabled', 'Bank Transfer'],
                ].map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settingsForm[key])}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, [key]: e.target.checked })
                      }
                      className="accent-[#C8102E]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#C8102E] text-white text-xs font-semibold hover:bg-[#A40D25] cursor-pointer"
              >
                Save Store Settings
              </button>
            </form>

            {banners.length > 0 && (
              <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-3">
                <h2 className="text-base font-bold text-zinc-950">Homepage Banners</h2>
                {banners.map((b) => (
                  <div key={b.id} className="flex items-center justify-between text-xs border-b border-zinc-100 pb-2">
                    <div>
                      <p className="font-semibold text-zinc-900">{b.title}</p>
                      <p className="text-zinc-500">Code: {b.code}</p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await saveBannerAdmin({ ...b, isActive: b.isActive === false });
                          await refreshCatalog();
                          showToast('Banner status updated.');
                        } catch (error) {
                          showToast(error?.message || 'Unable to update banner.', 'error');
                        }
                      }}
                      className="font-semibold text-[#C8102E] cursor-pointer"
                    >
                      {b.isActive === false ? 'Activate' : 'Active'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="space-y-8">
          {userDirectorySection}

          <div className="rounded-2xl border border-zinc-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-zinc-950">Customer Reviews ({reviews.length})</h2>
            <ul className="divide-y divide-zinc-100 text-sm">
              {reviews.map((r) => (
                <li key={r.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-zinc-900">{r.title}</p>
                    <p className="text-xs text-zinc-600 mt-0.5">{r.comment}</p>
                    <p className="text-xs text-zinc-400 mt-1">
                      {r.author} · {r.rating}/5
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await deleteReviewAdmin(r.id);
                        await refreshCatalog();
                        showToast('Review removed.');
                      } catch (error) {
                        showToast(error?.message || 'Unable to remove review.', 'error');
                      }
                    }}
                    className="p-1.5 text-zinc-400 hover:text-red-600 cursor-pointer shrink-0"
                    aria-label="Delete review"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        message={`Remove "${deleteTarget?.name}" from Firestore catalog? This action cannot be undone.`}
        confirmLabel="Delete Product"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
