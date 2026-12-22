import { useState } from 'react';
import { Bell, Code2, Download, Heart, LogOut, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { Address, Category, NotificationItem, Order, Product, SavedProject, UserProfile } from '../types';
import { formatINR } from '../data/catalog';
import { deleteSavedProject, loadSavedProjects } from '../data/blueprints';
import { ProductMedia } from '../components/ProductMedia';

interface Props {
  profile: UserProfile | null;
  categories: Category[];
  orders: Order[];
  wishlistProducts: Product[];
  notifications: NotificationItem[];
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onSaveProfile: (updates: { name: string; phone: string; addresses: Address[]; interests: string[] }) => Promise<void>;
  onMarkNotificationRead: (id: string) => Promise<void>;
  onRemoveWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onSignOut: () => Promise<void>;
  onTrackOrder: (orderId: string) => void;
}

export function ProfilePage({
  profile,
  categories,
  orders,
  wishlistProducts,
  notifications,
  isAuthenticated,
  onRequireAuth,
  onSaveProfile,
  onMarkNotificationRead,
  onRemoveWishlist,
  onAddToCart,
  onSelectProduct,
  onSignOut,
  onTrackOrder,
}: Props) {
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [interests, setInterests] = useState<string[]>(profile?.interests || []);
  const [addresses, setAddresses] = useState<Address[]>(profile?.addresses || []);
  const [newLabel, setNewLabel] = useState('Home');
  const [newLine1, setNewLine1] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newState, setNewState] = useState('');
  const [newPostal, setNewPostal] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => loadSavedProjects());

  const handleDownloadSavedCode = (proj: SavedProject) => {
    if (!proj.code) return;
    const blob = new Blob([proj.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = proj.codeFilename || `${proj.id}.ino`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!isAuthenticated || !profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#071124] mb-2">Customer Profile</h1>
        <p className="text-sm text-[#64748B] mb-6">
          Sign in to manage your mobile number, saved delivery addresses, wishlist, notifications, and order history.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  const toggleInterest = (catName: string) => {
    setInterests((prev) =>
      prev.includes(catName) ? prev.filter((x) => x !== catName) : [...prev, catName].slice(0, 10)
    );
  };

  const addAddress = () => {
    if (!newLine1.trim() || !newCity.trim() || !newState.trim() || !newPostal.trim()) return;
    if (addresses.length >= 5) return;
    const addr: Address = {
      id: `addr-${Date.now()}`,
      label: newLabel.trim() || 'Address',
      recipient: name.trim() || profile.name,
      phone: phone.trim() || profile.phone || '',
      line1: newLine1.trim(),
      city: newCity.trim(),
      state: newState.trim(),
      postalCode: newPostal.trim(),
    };
    setAddresses((prev) => [...prev, addr]);
    setNewLine1('');
    setNewCity('');
    setNewState('');
    setNewPostal('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMessage('');
    try {
      await onSaveProfile({ name: name.trim() || profile.name, phone: phone.trim(), addresses, interests });
      setSavedMessage('Profile saved to Cloud Firestore.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#071124] tracking-tight">
            {profile.name}
          </h1>
          <p className="text-sm text-[#64748B]">
            {profile.email || profile.phone} · Signed in via {profile.authMethod === 'phone' ? 'Phone OTP' : 'Google'}
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#334155] border border-[#CBD5E1] bg-white rounded-lg hover:bg-[#F8FAFC] self-start"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          Sign Out
        </button>
      </div>

      {/* Wishlist Section */}
      <section className="bg-white border border-[#DCE4F0] rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Heart className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#071124]">
            Saved Wishlist ({wishlistProducts.length})
          </h2>
        </div>
        {wishlistProducts.length === 0 ? (
          <p className="text-xs text-[#64748B]">
            No components saved yet. Click the heart icon on any ESP32 board, sensor, or kit to keep it here.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {wishlistProducts.map((p) => {
              const eff = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
              return (
                <div key={p.id} className="flex gap-3 p-3 border border-[#DCE4F0] rounded-xl items-center">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(p)}
                    className="w-16 h-14 rounded-lg overflow-hidden bg-[#EDF2F7] shrink-0"
                  >
                    <ProductMedia product={p} />
                  </button>
                  <div className="flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(p)}
                      className="block text-left text-xs font-semibold text-[#071124] hover:text-[#2563EB] truncate w-full"
                    >
                      {p.name}
                    </button>
                    <p className="font-mono text-[11px] text-[#64748B] truncate">{p.modelNumber || p.brand}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs font-bold text-[#071124] tabular-nums">{formatINR(eff)}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAddToCart(p)}
                          disabled={p.stock <= 0}
                          aria-label={`Add ${p.name} to cart`}
                          className="p-1.5 text-white bg-[#2563EB] rounded-md hover:bg-[#1D4ED8] disabled:opacity-40"
                        >
                          <ShoppingBag className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveWishlist(p.id)}
                          aria-label={`Remove ${p.name} from wishlist`}
                          className="p-1.5 text-[#94A3B8] hover:text-[#DC2626] rounded-md border border-[#DCE4F0]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Saved AI Projects, Circuits & Code */}
      <section className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Code2 className="w-4 h-4 text-[#06B6D4]" aria-hidden="true" />
          <h2 className="font-display text-base font-bold text-[#071124] dark:text-white">
            Saved AI Projects, Circuits &amp; Code ({savedProjects.length})
          </h2>
        </div>
        {savedProjects.length === 0 ? (
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Save blueprints from the AI Project Generator, Circuit Designer, or Code Generator to keep them here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {savedProjects.map((proj) => (
              <div
                key={proj.id}
                className="p-4 rounded-xl border border-[#DCE4F0] dark:border-[#1E3A5F] bg-[#F8FAFC] dark:bg-[#0D1A33] flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#2563EB] dark:text-[#06B6D4]">
                  <span className="uppercase">{proj.kind} · {proj.board}</span>
                  <span className="text-[#64748B]">{proj.createdAt}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#071124] dark:text-white leading-snug">{proj.title}</h3>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] line-clamp-2 flex-1">{proj.summary}</p>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#172544]">
                  {proj.code && (
                    <button
                      type="button"
                      onClick={() => handleDownloadSavedCode(proj)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#2563EB] text-white hover:bg-[#1D4ED8]"
                    >
                      <Download className="w-3 h-3" />
                      Code
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSavedProjects(deleteSavedProject(proj.id))}
                    aria-label={`Delete ${proj.title}`}
                    className="p-1.5 text-[#94A3B8] hover:text-[#DC2626] rounded-md border border-[#DCE4F0] dark:border-[#1E3A5F]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 bg-white border border-[#DCE4F0] rounded-2xl p-6 space-y-6">
          <h2 className="font-display text-lg font-bold text-[#071124]">Account details &amp; preferences</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">Mobile Number</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919876543210"
                className="w-full px-3.5 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-[#334155] mb-2">Engineering interests (max 10, used for AI picks)</p>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
              {categories.map((cat) => {
                const active = interests.includes(cat.name);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleInterest(cat.name)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                      active
                        ? 'bg-[#071124] text-white border-[#071124]'
                        : 'bg-white text-[#475569] border-[#DCE4F0] hover:border-[#2563EB]'
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#F1F5F9] space-y-3">
            <p className="text-xs font-semibold text-[#071124]">Saved addresses ({addresses.length}/5)</p>
            {addresses.map((addr) => (
              <div key={addr.id} className="flex items-start justify-between gap-3 p-3 border border-[#DCE4F0] rounded-lg text-xs">
                <div>
                  <span className="font-semibold text-[#071124]">{addr.label}</span>
                  <p className="text-[#475569] mt-0.5">
                    {addr.line1}, {addr.city}, {addr.state} {addr.postalCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddresses((prev) => prev.filter((a) => a.id !== addr.id))}
                  aria-label="Remove address"
                  className="text-[#94A3B8] hover:text-[#DC2626]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            {addresses.length < 5 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Label"
                  className="px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
                <input
                  type="text"
                  value={newLine1}
                  onChange={(e) => setNewLine1(e.target.value)}
                  placeholder="Street address"
                  className="px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg col-span-1 sm:col-span-3"
                />
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="City"
                  className="px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
                <input
                  type="text"
                  value={newState}
                  onChange={(e) => setNewState(e.target.value)}
                  placeholder="State"
                  className="px-2.5 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                />
                <input
                  type="text"
                  value={newPostal}
                  onChange={(e) => setNewPostal(e.target.value)}
                  placeholder="Postal code"
                  className="px-2.5 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
                />
                <button
                  type="button"
                  onClick={addAddress}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-[#2563EB] border border-[#BFDBFE] rounded-lg hover:bg-[#EFF6FF]"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
            {savedMessage && <span className="text-xs font-medium text-[#16A34A]">{savedMessage}</span>}
          </div>
        </form>

        {/* Notifications + Recent Orders */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Bell className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#071124]">Notifications</h2>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#64748B]">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-[#F1F5F9]">
                {notifications.slice(0, 6).map((n) => (
                  <li key={n.id} className="py-3 flex items-start justify-between gap-3">
                    <div>
                      <p className={`text-xs font-semibold ${n.read ? 'text-[#475569]' : 'text-[#071124]'}`}>
                        {n.title}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => onMarkNotificationRead(n.id)}
                        className="text-[11px] font-medium text-[#2563EB] hover:underline whitespace-nowrap"
                      >
                        Mark read
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-[#DCE4F0] rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-[#071124] mb-4">Recent orders</h2>
            {orders.length === 0 ? (
              <p className="text-xs text-[#64748B]">No orders yet.</p>
            ) : (
              <ul className="divide-y divide-[#F1F5F9]">
                {orders.slice(0, 5).map((o) => (
                  <li key={o.orderId} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-mono font-semibold text-[#071124]">{o.orderId}</p>
                      <p className="text-[#64748B] capitalize">{o.orderStatus.replace(/_/g, ' ')}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-[#071124] tabular-nums">{formatINR(o.total)}</p>
                      <button
                        type="button"
                        onClick={() => onTrackOrder(o.orderId)}
                        className="text-[#2563EB] hover:underline"
                      >
                        Track
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
