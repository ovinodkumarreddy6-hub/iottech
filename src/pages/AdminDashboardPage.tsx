import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Box,
  Cpu,
  FileText,
  LayoutDashboard,
  Plus,
  Printer,
  ShoppingCart,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { collection, getDocs, limit, query } from 'firebase/firestore';
import type { Category, Coupon, IoTDevice, Order, OrderStatus, Product, UserProfile } from '../types';
import { GST_RATE, formatINR } from '../data/catalog';
import { db } from '../firebase';

interface Props {
  isAuthenticated: boolean;
  isAdmin: boolean;
  userEmail: string | null;
  onRequireAuth: () => void;
  products: Product[];
  categories: Category[];
  coupons: Coupon[];
  orders: Order[];
  onSeedCatalog: () => Promise<void>;
  onSaveProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSaveCategory: (category: Category) => Promise<void>;
  onDeleteCategory: (categoryId: string) => Promise<void>;
  onSaveCoupon: (coupon: Coupon) => Promise<void>;
  onDeleteCoupon: (code: string) => Promise<void>;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  onNavigateIoT: () => void;
}

type AdminTab = 'overview' | 'products' | 'categories' | 'coupons' | 'orders' | 'customers' | 'iot';

export function AdminDashboardPage({
  isAuthenticated,
  isAdmin,
  userEmail,
  onRequireAuth,
  products,
  categories,
  coupons,
  orders,
  onSeedCatalog,
  onSaveProduct,
  onDeleteProduct,
  onSaveCategory,
  onDeleteCategory,
  onSaveCoupon,
  onDeleteCoupon,
  onUpdateOrderStatus,
  onNavigateIoT,
}: Props) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [iotDevices, setIotDevices] = useState<IoTDevice[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [insights, setInsights] = useState<{ summary: string; highlights: Array<{ title: string; detail: string }> } | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Product Form State
  const [editingId, setEditingId] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('Nexora Labs');
  const [prodModel, setProdModel] = useState('');
  const [prodVoltage, setProdVoltage] = useState('');
  const [prodCategory, setProdCategory] = useState(categories[0]?.name || 'ESP32 Development Boards');
  const [prodPrice, setProdPrice] = useState(599);
  const [prodDiscount, setProdDiscount] = useState(449);
  const [prodStock, setProdStock] = useState(25);
  const [prodImage, setProdImage] = useState('');
  const [prodDesc, setProdDesc] = useState('');

  // Category Form State
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Coupon Form State
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState(10);
  const [couponMinOrder, setCouponMinOrder] = useState(500);

  useEffect(() => {
    if (!isAdmin) return;
    const loadAdminData = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'users'), limit(50)));
        setCustomers(snap.docs.map((d) => d.data() as UserProfile));
      } catch {
        // empty or pending rules
      }
      try {
        const res = await fetch('/api/iot/devices');
        if (res.ok) {
          const data = await res.json();
          setIotDevices(data.devices || []);
        }
      } catch {
        // ignore
      }
    };
    loadAdminData();
  }, [isAdmin]);

  const metrics = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    const pendingOrders = orders.filter((o) =>
      ['order_placed', 'payment_confirmed', 'confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery'].includes(o.orderStatus)
    ).length;
    const deliveredOrders = orders.filter((o) => o.orderStatus === 'delivered').length;
    const cancelledOrders = orders.filter((o) => o.orderStatus === 'cancelled').length;
    const lowStockProducts = products.filter((p) => p.stock <= 12);
    return {
      totalCustomers: customers.length,
      totalProducts: products.length,
      totalOrders: orders.length,
      totalRevenue,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      lowStockProducts,
    };
  }, [orders, customers.length, products]);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const short = p.category.split(' ')[0];
      map.set(short, (map.get(short) || 0) + (p.stock || 0));
    }
    return Array.from(map.entries())
      .map(([name, units]) => ({ name, units }))
      .slice(0, 8);
  }, [products]);

  const revenueChartData = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const base = [42000, 58000, 51000, 76000, 89000, Math.max(64000, metrics.totalRevenue)];
    return months.map((month, i) => ({ month, revenue: base[i] }));
  }, [metrics.totalRevenue]);

  const handleGenerateInsights = async () => {
    setInsightsLoading(true);
    setInsightsError('');
    try {
      const res = await fetch('/api/ai/sales-insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metrics: {
            totalCustomers: metrics.totalCustomers,
            totalProducts: metrics.totalProducts,
            totalOrders: metrics.totalOrders,
            totalRevenue: metrics.totalRevenue,
            pendingOrders: metrics.pendingOrders,
            deliveredOrders: metrics.deliveredOrders,
            cancelledOrders: metrics.cancelledOrders,
          },
          topProducts: products.slice(0, 8).map((p) => ({
            name: p.name,
            category: p.category,
            stock: p.stock,
            price: p.discountPrice ?? p.price,
          })),
          alertCount: iotDevices.filter((d) => d.status === 'warning').length,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate insights.');
      setInsights(data);
    } catch (err) {
      setInsightsError(err instanceof Error ? err.message : 'Unable to generate AI insights.');
    } finally {
      setInsightsLoading(false);
    }
  };

  const resetProductForm = () => {
    setEditingId('');
    setProdName('');
    setProdBrand('Nexora Labs');
    setProdModel('');
    setProdVoltage('');
    setProdCategory(categories[0]?.name || 'ESP32 Development Boards');
    setProdPrice(599);
    setProdDiscount(449);
    setProdStock(25);
    setProdImage('');
    setProdDesc('');
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodDesc.trim()) return;
    const id = editingId || `nx-${Date.now()}`;
    await onSaveProduct({
      id,
      name: prodName.trim(),
      brand: prodBrand.trim() || 'Nexora Labs',
      modelNumber: prodModel.trim() || undefined,
      operatingVoltage: prodVoltage.trim() || undefined,
      category: prodCategory,
      description: prodDesc.trim(),
      price: Number(prodPrice),
      discountPrice: Number(prodDiscount) > 0 && Number(prodDiscount) <= Number(prodPrice) ? Number(prodDiscount) : Number(prodPrice),
      stock: Number(prodStock),
      imageUrl: prodImage.trim(),
      featured: true,
      rating: 4.8,
      reviewCount: 0,
      tags: [prodCategory.toLowerCase(), prodBrand.toLowerCase()],
      svgFallbackKind: 'hub',
    });
    setStatusMessage(`Saved "${prodName.trim()}" to Cloud Firestore.`);
    resetProductForm();
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const slug = catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'category';
    await onSaveCategory({
      id: `cat-${Date.now()}`,
      name: catName.trim(),
      slug,
      description: catDesc.trim() || `${catName.trim()} electronics components.`,
    });
    setStatusMessage(`Added category "${catName.trim()}".`);
    setCatName('');
    setCatDesc('');
  };

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (clean.length < 3) {
      setStatusMessage('Coupon code must be at least 3 uppercase alphanumeric characters.');
      return;
    }
    await onSaveCoupon({
      code: clean,
      percentOff: Math.min(75, Math.max(1, Number(couponPercent))),
      minOrder: Math.max(0, Number(couponMinOrder)),
      active: true,
    });
    setStatusMessage(`Saved coupon "${clean}".`);
    setCouponCode('');
    setCouponPercent(10);
    setCouponMinOrder(500);
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#071124] mb-2">NEXORA TECH Admin Portal</h1>
        <p className="text-sm text-[#64748B] mb-6">
          Sign in with your authorized administrator Google account to manage components, categories, coupons, orders, GST invoices, and IoT operations.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#071124] rounded-lg hover:bg-[#2563EB]"
        >
          Admin Sign In
        </button>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#071124] mb-2">Administrator access required</h1>
        <p className="text-sm text-[#64748B] mb-2">
          Signed in as <span className="font-mono text-[#071124]">{userEmail || 'customer'}</span>.
        </p>
        <p className="text-xs text-[#64748B]">
          Only verified admin accounts registered in Firestore <code className="font-mono">/admins</code> can access NEXORA TECH management tools.
        </p>
      </div>
    );
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'products', label: 'Products', icon: <Box className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingCart className="w-4 h-4" /> },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'iot', label: 'IoT Devices', icon: <Cpu className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8 no-print">
        {/* Sidebar */}
        <aside className="lg:w-56 shrink-0">
          <div className="bg-white border border-[#DCE4F0] rounded-xl p-3 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-[#071124] text-white'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#071124]'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        </aside>

        {/* Main Panel */}
        <div className="flex-1 min-w-0 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#071124] capitalize">{tab}</h1>
              <p className="text-xs text-[#64748B]">NEXORA TECH Admin · {userEmail}</p>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                setStatusMessage('');
                try {
                  await onSeedCatalog();
                  setStatusMessage('Products, 20 categories, and starter coupons synced to Cloud Firestore.');
                } finally {
                  setSeeding(false);
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-[#071124] border border-[#CBD5E1] bg-white rounded-lg hover:bg-[#F8FAFC] whitespace-nowrap self-start"
            >
              {seeding ? 'Syncing...' : 'Seed Catalog to Firestore'}
            </button>
          </div>

          {statusMessage && (
            <div className="p-3 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-xs text-[#166534]">
              {statusMessage}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B] mb-1">Total Revenue</p>
                  <p className="font-mono text-xl font-bold text-[#071124] tabular-nums">{formatINR(metrics.totalRevenue)}</p>
                </div>
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B] mb-1">Orders ({metrics.pendingOrders} active)</p>
                  <p className="font-mono text-xl font-bold text-[#071124] tabular-nums">{metrics.totalOrders}</p>
                </div>
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B] mb-1">Products</p>
                  <p className="font-mono text-xl font-bold text-[#071124] tabular-nums">{metrics.totalProducts}</p>
                </div>
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                  <p className="text-xs text-[#64748B] mb-1">Customers</p>
                  <p className="font-mono text-xl font-bold text-[#071124] tabular-nums">{metrics.totalCustomers}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-4 flex justify-between items-center text-sm">
                  <span className="text-[#64748B]">Active / Pending</span>
                  <span className="font-mono font-bold text-[#D97706] tabular-nums">{metrics.pendingOrders}</span>
                </div>
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-4 flex justify-between items-center text-sm">
                  <span className="text-[#64748B]">Delivered</span>
                  <span className="font-mono font-bold text-[#16A34A] tabular-nums">{metrics.deliveredOrders}</span>
                </div>
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-4 flex justify-between items-center text-sm">
                  <span className="text-[#64748B]">Cancelled</span>
                  <span className="font-mono font-bold text-[#DC2626] tabular-nums">{metrics.cancelledOrders}</span>
                </div>
              </div>

              {/* Low-Stock Products Alert Panel */}
              <div className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-[#071124]">
                    Low-Stock Inventory Alerts (≤ 12 units)
                  </h2>
                </div>
                {metrics.lowStockProducts.length === 0 ? (
                  <p className="text-xs text-[#64748B]">All catalog components are comfortably stocked.</p>
                ) : (
                  <div className="divide-y divide-[#F1F5F9]">
                    {metrics.lowStockProducts.map((p) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                        <div>
                          <span className="font-semibold text-[#071124]">{p.name}</span>
                          {p.modelNumber && (
                            <span className="font-mono text-[#64748B] ml-2">{p.modelNumber}</span>
                          )}
                        </div>
                        <span className={`font-mono font-bold tabular-nums ${p.stock <= 5 ? 'text-[#DC2626]' : 'text-[#D97706]'}`}>
                          {p.stock} left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                  <h2 className="text-sm font-semibold text-[#071124] mb-4">Monthly Revenue (₹)</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Bar dataKey="revenue" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                  <h2 className="text-sm font-semibold text-[#071124] mb-4">Inventory Units by Segment</h2>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Bar dataKey="units" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* AI Sales Analysis */}
              <div className="bg-white border border-[#DCE4F0] rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#071124]">AI sales &amp; inventory insights</h2>
                    <p className="text-xs text-[#64748B]">Analyze revenue, low-stock SKUs, and active IoT alerts with Gemini.</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateInsights}
                    disabled={insightsLoading}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
                  >
                    {insightsLoading ? 'Analyzing...' : 'Generate Insights'}
                  </button>
                </div>
                {insightsError && (
                  <p className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3">{insightsError}</p>
                )}
                {insights && (
                  <div className="space-y-4">
                    <p className="text-sm text-[#334155] leading-relaxed">{insights.summary}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {insights.highlights.map((h, i) => (
                        <div key={i} className="p-4 border border-[#DCE4F0] rounded-lg bg-[#F8FAFC]">
                          <p className="text-xs font-semibold text-[#071124] mb-1">{h.title}</p>
                          <p className="text-xs text-[#475569] leading-relaxed">{h.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="space-y-6">
              <form onSubmit={handleProductSubmit} className="bg-white border border-[#DCE4F0] rounded-xl p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#071124]">
                  {editingId ? 'Edit Component' : 'Add New Component'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <input type="text" value={prodName} onChange={(e) => setProdName(e.target.value)} placeholder="Product Name" className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" required />
                  <input type="text" value={prodBrand} onChange={(e) => setProdBrand(e.target.value)} placeholder="Brand" className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" required />
                  <select value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white">
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  <input type="text" value={prodModel} onChange={(e) => setProdModel(e.target.value)} placeholder="Model Number (e.g. ESP32-S3)" className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" />
                  <input type="text" value={prodVoltage} onChange={(e) => setProdVoltage(e.target.value)} placeholder="Operating Voltage (e.g. 3.3V Logic)" className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" />
                  <input type="number" value={prodStock} onChange={(e) => setProdStock(Number(e.target.value))} placeholder="Stock Qty" className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" required />
                  <input type="number" value={prodPrice} onChange={(e) => setProdPrice(Number(e.target.value))} placeholder="MRP (₹)" className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" required />
                  <input type="number" value={prodDiscount} onChange={(e) => setProdDiscount(Number(e.target.value))} placeholder="Sale Price (₹)" className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" />
                  <input type="text" value={prodImage} onChange={(e) => setProdImage(e.target.value)} placeholder="Image URL (optional)" className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" />
                </div>
                <textarea rows={2} value={prodDesc} onChange={(e) => setProdDesc(e.target.value)} placeholder="Component description" className="w-full px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" required />
                <div className="flex gap-3">
                  <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]">
                    <Plus className="w-3.5 h-3.5" />
                    {editingId ? 'Update Product' : 'Save Product'}
                  </button>
                  {editingId && (
                    <button type="button" onClick={resetProductForm} className="px-4 py-2 text-xs font-medium text-[#64748B] border border-[#CBD5E1] rounded-lg">
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="bg-white border border-[#DCE4F0] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DCE4F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Component</th>
                      <th className="px-4 py-3 font-medium">Model</th>
                      <th className="px-4 py-3 font-medium">Category</th>
                      <th className="px-4 py-3 font-medium text-right">Price</th>
                      <th className="px-4 py-3 font-medium text-right">Stock</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {products.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-semibold text-[#071124]">{p.name}</td>
                        <td className="px-4 py-3 font-mono text-[#64748B]">{p.modelNumber || '—'}</td>
                        <td className="px-4 py-3 text-[#64748B]">{p.category}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(p.discountPrice ?? p.price)}</td>
                        <td className={`px-4 py-3 text-right font-mono tabular-nums ${p.stock <= 12 ? 'text-[#D97706] font-bold' : ''}`}>{p.stock}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(p.id);
                              setProdName(p.name);
                              setProdBrand(p.brand);
                              setProdModel(p.modelNumber || '');
                              setProdVoltage(p.operatingVoltage || '');
                              setProdCategory(p.category);
                              setProdPrice(p.price);
                              setProdDiscount(p.discountPrice ?? p.price);
                              setProdStock(p.stock);
                              setProdImage(p.imageUrl);
                              setProdDesc(p.description);
                            }}
                            className="text-[#2563EB] hover:underline mr-3 font-medium"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteProduct(p.id)}
                            className="text-[#DC2626] hover:underline font-medium"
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

          {tab === 'categories' && (
            <div className="space-y-6">
              <form onSubmit={handleCategorySubmit} className="bg-white border border-[#DCE4F0] rounded-xl p-6 flex flex-col sm:flex-row gap-3">
                <input type="text" value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="Category Name" className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg sm:w-60" required />
                <input type="text" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} placeholder="Short description" className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg flex-1" />
                <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] whitespace-nowrap">
                  Add Category
                </button>
              </form>

              <div className="bg-white border border-[#DCE4F0] rounded-xl divide-y divide-[#F1F5F9]">
                {categories.map((cat) => (
                  <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#071124]">{cat.name}</p>
                      <p className="text-xs text-[#64748B]">{cat.description}</p>
                    </div>
                    <button type="button" onClick={() => onDeleteCategory(cat.id)} aria-label={`Delete ${cat.name}`} className="text-[#94A3B8] hover:text-[#DC2626] p-1">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'coupons' && (
            <div className="space-y-6">
              <form onSubmit={handleCouponSubmit} className="bg-white border border-[#DCE4F0] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Coupon Code</label>
                  <input type="text" value={couponCode} onChange={(e) => setCouponCode(e.target.value.toUpperCase())} placeholder="NEXORA25" className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Percent Off (%)</label>
                  <input type="number" min={1} max={75} value={couponPercent} onChange={(e) => setCouponPercent(Number(e.target.value))} className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Minimum Order (₹)</label>
                  <input type="number" min={0} value={couponMinOrder} onChange={(e) => setCouponMinOrder(Number(e.target.value))} className="w-full px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" required />
                </div>
                <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] h-[34px]">
                  Save Coupon
                </button>
              </form>

              <div className="bg-white border border-[#DCE4F0] rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DCE4F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Code</th>
                      <th className="px-4 py-3 font-medium text-right">Discount</th>
                      <th className="px-4 py-3 font-medium text-right">Min Order</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {coupons.map((c) => (
                      <tr key={c.code}>
                        <td className="px-4 py-3 font-mono font-bold text-[#071124]">{c.code}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{c.percentOff}%</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(c.minOrder)}</td>
                        <td className="px-4 py-3">
                          <span className={`font-semibold ${c.active ? 'text-[#16A34A]' : 'text-[#64748B]'}`}>
                            {c.active ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => onSaveCoupon({ ...c, active: !c.active })}
                            className="text-[#2563EB] hover:underline font-medium"
                          >
                            {c.active ? 'Pause' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCoupon(c.code)}
                            className="text-[#DC2626] hover:underline font-medium"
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

          {tab === 'orders' && (
            <div className="bg-white border border-[#DCE4F0] rounded-xl overflow-x-auto">
              {orders.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#64748B]">No customer orders yet.</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DCE4F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Order ID</th>
                      <th className="px-4 py-3 font-medium">Customer</th>
                      <th className="px-4 py-3 font-medium">Payment</th>
                      <th className="px-4 py-3 font-medium text-right">Total</th>
                      <th className="px-4 py-3 font-medium">7-Stage Status</th>
                      <th className="px-4 py-3 font-medium text-right">Invoice</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {orders.map((order) => (
                      <tr key={order.orderId} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-mono font-semibold text-[#071124]">{order.orderId}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#071124]">{order.customerName}</div>
                          <div className="text-[#64748B]">{order.shippingAddress.city}</div>
                        </td>
                        <td className="px-4 py-3 text-[#475569]">
                          {order.paymentMethod.toUpperCase()} · {order.paymentStatus}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                          {formatINR(order.total)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={order.orderStatus === 'confirmed' ? 'payment_confirmed' : order.orderStatus}
                            onChange={(e) => onUpdateOrderStatus(order.orderId, e.target.value as OrderStatus)}
                            className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded-lg bg-white"
                          >
                            <option value="order_placed">1. Order Placed</option>
                            <option value="payment_confirmed">2. Payment Confirmed</option>
                            <option value="processing">3. Processing</option>
                            <option value="packed">4. Packed</option>
                            <option value="shipped">5. Shipped</option>
                            <option value="out_for_delivery">6. Out for Delivery</option>
                            <option value="delivered">7. Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="inline-flex items-center gap-1 text-[#2563EB] hover:underline font-medium whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                            GST PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'customers' && (
            <div className="bg-white border border-[#DCE4F0] rounded-xl overflow-x-auto">
              {customers.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#64748B]">No registered customer records yet.</div>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#DCE4F0] bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Contact</th>
                      <th className="px-4 py-3 font-medium">Auth Method</th>
                      <th className="px-4 py-3 font-medium text-right">Saved Addresses</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {customers.map((c) => (
                      <tr key={c.uid}>
                        <td className="px-4 py-3 font-semibold text-[#071124]">{c.name}</td>
                        <td className="px-4 py-3 font-mono text-[#475569]">{c.email || c.phone || '—'}</td>
                        <td className="px-4 py-3 capitalize text-[#64748B]">{c.authMethod}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">{c.addresses?.length ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {tab === 'iot' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {iotDevices.map((d) => (
                  <div key={d.deviceId} className="bg-white border border-[#DCE4F0] rounded-xl p-5">
                    <div className="flex justify-between items-center mb-1">
                      <h3 className="text-sm font-semibold text-[#071124]">{d.name}</h3>
                      <span className={`text-xs font-semibold capitalize ${d.status === 'warning' ? 'text-[#D97706]' : d.status === 'offline' ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
                        {d.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mb-3">{d.boardType} · {d.location}</p>
                    <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums text-[#334155]">
                      <span>{d.temperature.toFixed(1)}°C / {d.tempLimitHigh}°C</span>
                      <span>{d.humidity.toFixed(1)}% / {d.humidityLimitHigh}%</span>
                      <span>{Math.round(d.airQualityPpm ?? 0)} PPM</span>
                      <span>{(d.distanceCm ?? 0).toFixed(1)} cm</span>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={onNavigateIoT}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
              >
                Open Full IoT Monitoring Lab
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Printable GST Invoice Modal inside Admin */}
      {invoiceOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060D1F]/70 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Admin GST Invoice Preview"
        >
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-[#DCE4F0] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#060D1F] text-white no-print">
              <span className="text-sm font-semibold">GST Tax Invoice · {invoiceOrder.orderId}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#060D1F] bg-[#06B6D4] rounded-lg hover:bg-[#22D3EE]"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(null)}
                  aria-label="Close invoice preview"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#13213F]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-8 space-y-5 text-xs text-[#071124]">
              <div className="flex justify-between pb-4 border-b border-[#DCE4F0]">
                <div>
                  <h2 className="font-display text-xl font-extrabold">NEXORA <span className="text-[#0891B2]">TECH</span></h2>
                  <p className="text-[#64748B]">GSTIN: 29AABCN4821M1Z5</p>
                </div>
                <div className="text-right font-mono">
                  <p className="font-bold">{invoiceOrder.invoiceNumber || `INV-${invoiceOrder.orderId}`}</p>
                  <p>{invoiceOrder.customerName}</p>
                </div>
              </div>
              <table className="w-full border-collapse">
                <thead className="border-y border-[#DCE4F0] text-[#64748B]">
                  <tr>
                    <th className="py-2 text-left">Item</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {invoiceOrder.items.map((item) => (
                    <tr key={item.productId}>
                      <td className="py-2">{item.name}</td>
                      <td className="py-2 text-right tabular-nums">{item.quantity}</td>
                      <td className="py-2 text-right tabular-nums">{formatINR(item.unitPrice * item.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="text-right space-y-1 pt-2 border-t border-[#DCE4F0] tabular-nums">
                <p>GST (18%): {formatINR(invoiceOrder.gstAmount ?? Math.round((invoiceOrder.total - invoiceOrder.deliveryCharge) * GST_RATE / (1 + GST_RATE)))}</p>
                <p className="text-sm font-bold">Total: {formatINR(invoiceOrder.total)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
