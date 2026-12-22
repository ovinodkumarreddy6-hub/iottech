import { useState } from 'react';
import { ArrowLeft, LocateFixed, ShieldCheck, Truck } from 'lucide-react';
import type {
  CartItem,
  Coupon,
  DeliverySpeed,
  LiveCoordinates,
  PaymentMethod,
  UserProfile,
} from '../types';
import {
  EXPRESS_DELIVERY_CHARGE,
  FREE_DELIVERY_THRESHOLD,
  GST_RATE,
  STANDARD_DELIVERY_CHARGE,
  formatINR,
} from '../data/catalog';
import { InteractiveMapPreview, reverseGeocodeMock } from '../components/InteractiveMapPreview';

interface Props {
  items: CartItem[];
  appliedCoupon: Coupon | null;
  userProfile: UserProfile | null;
  onBackToCart: () => void;
  onPlaceOrder: (payload: {
    customerName: string;
    phone: string;
    email: string;
    deliveryNote: string;
    line1: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    landmark: string;
    coordinates: LiveCoordinates;
    deliverySpeed: DeliverySpeed;
    paymentMethod: PaymentMethod;
    deliveryCharge: number;
    couponDiscount: number;
    gstAmount: number;
  }) => Promise<void>;
}

const DEFAULT_COORDS: LiveCoordinates = { lat: 12.9716, lng: 77.5946 };

export function DeliveryPage({
  items,
  appliedCoupon,
  userProfile,
  onBackToCart,
  onPlaceOrder,
}: Props) {
  const [fullName, setFullName] = useState(userProfile?.name || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [deliveryNote, setDeliveryNote] = useState('');

  const [mapCenter, setMapCenter] = useState<LiveCoordinates>(DEFAULT_COORDS);
  const [pin, setPin] = useState<LiveCoordinates>(DEFAULT_COORDS);
  const [locating, setLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');

  const [line1, setLine1] = useState(userProfile?.addresses?.[0]?.line1 || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState(userProfile?.addresses?.[0]?.city || '');
  const [stateName, setStateName] = useState(userProfile?.addresses?.[0]?.state || '');
  const [postalCode, setPostalCode] = useState(userProfile?.addresses?.[0]?.postalCode || '');
  const [landmark, setLandmark] = useState('');

  const [deliverySpeed, setDeliverySpeed] = useState<DeliverySpeed>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const subtotal = items.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
  const couponDiscount =
    appliedCoupon && subtotal >= appliedCoupon.minOrder
      ? Math.round((subtotal * appliedCoupon.percentOff) / 100)
      : 0;
  const taxableAmount = Math.max(0, subtotal - couponDiscount);
  const gstAmount = Math.round(taxableAmount * GST_RATE);

  const deliveryCharge =
    deliverySpeed === 'pickup'
      ? 0
      : deliverySpeed === 'express'
      ? EXPRESS_DELIVERY_CHARGE
      : taxableAmount > FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_CHARGE;

  const grandTotal = taxableAmount + gstAmount + deliveryCharge;

  const applyMockAddress = (coords: LiveCoordinates, label: string) => {
    const resolved = reverseGeocodeMock(coords.lat, coords.lng);
    setMapCenter(coords);
    setPin(coords);
    setLine1(resolved.line1);
    setStreet(resolved.street);
    setCity(resolved.city);
    setStateName(resolved.state);
    setPostalCode(resolved.postalCode);
    setLandmark(resolved.landmark);
    setLocationNotice(label);
  };

  const handleUseCurrentLocation = () => {
    setLocating(true);
    setLocationNotice('');
    if (!navigator.geolocation) {
      applyMockAddress(DEFAULT_COORDS, 'GPS unavailable — pinned to default Bengaluru campus coordinates. Drag pin to adjust.');
      setLocating(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        applyMockAddress(coords, 'Live location captured. Drag the pin if you need to fine-tune your drop-off gate.');
        setLocating(false);
      },
      () => {
        applyMockAddress(DEFAULT_COORDS, 'Location permission blocked — using editable campus fallback pin. Drag to adjust.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !phone.trim() || !line1.trim() || !city.trim() || !postalCode.trim()) {
      setError('Please complete your name, mobile number, and required address fields.');
      return;
    }
    setSubmitting(true);
    try {
      await onPlaceOrder({
        customerName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        deliveryNote: deliveryNote.trim(),
        line1: line1.trim(),
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim() || 'Karnataka',
        postalCode: postalCode.trim(),
        landmark: landmark.trim(),
        coordinates: pin,
        deliverySpeed,
        paymentMethod,
        deliveryCharge,
        couponDiscount,
        gstAmount,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-10">
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-4">
            Your cart is empty. Add components before proceeding to delivery.
          </p>
          <button
            type="button"
            onClick={onBackToCart}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg"
          >
            Back to Cart
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={onBackToCart}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8] hover:text-[#2563EB] mb-4"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Cart
      </button>
      <h1 className="font-display text-3xl font-bold text-[#071124] dark:text-white tracking-tight mb-2">
        Delivery &amp; Live Location
      </h1>
      <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-8">
        Pin your hostel, lab, or home entrance directly on the map and choose your delivery speed.
      </p>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Details */}
          <section className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#071124] dark:text-white">
              Order Person Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@college.edu"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">Delivery Note (Optional)</label>
                <input
                  type="text"
                  value={deliveryNote}
                  onChange={(e) => setDeliveryNote(e.target.value)}
                  placeholder="Call at hostel gate / leave with lab desk"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>
          </section>

          {/* Direct Live Location Map */}
          <section className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#071124] dark:text-white">
                  Direct Live Location Pin
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Use GPS or drag the map pin to adjust your exact drop-off point.
                </p>
              </div>
              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors disabled:opacity-60"
              >
                <LocateFixed className="w-4 h-4" />
                {locating ? 'Locating…' : 'Use My Current Location'}
              </button>
            </div>

            {locationNotice && (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#EFF6FF] dark:bg-[#0F2540] border border-[#BFDBFE] dark:border-[#1E3A5F] text-xs text-[#1E3A8A] dark:text-[#93C5FD]">
                {locationNotice}
              </div>
            )}

            <InteractiveMapPreview center={mapCenter} pin={pin} onPinChange={setPin} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">House / Hostel / Room No. *</label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Hostel Block C, Room 204"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">Street / College Name</label>
                <input
                  type="text"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Engineering College Road"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bengaluru"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="Karnataka"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">PIN Code *</label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="560001"
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1">Landmark</label>
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near Robotics Lab Gate 2"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>
          </section>

          {/* Delivery Speed & Payment */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#071124] dark:text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#06B6D4]" />
                Delivery Speed
              </h2>
              {[
                {
                  id: 'standard' as DeliverySpeed,
                  title: 'Standard Delivery (3–5 days)',
                  price: taxableAmount > FREE_DELIVERY_THRESHOLD ? 'Free' : formatINR(STANDARD_DELIVERY_CHARGE),
                },
                {
                  id: 'express' as DeliverySpeed,
                  title: 'Express Campus Delivery (1–2 days)',
                  price: formatINR(EXPRESS_DELIVERY_CHARGE),
                },
                {
                  id: 'pickup' as DeliverySpeed,
                  title: 'Self-Pickup',
                  price: 'Free',
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    deliverySpeed === opt.id
                      ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#0F2540]'
                      : 'border-[#DCE4F0] dark:border-[#1E3A5F]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-sm text-[#071124] dark:text-white">
                    <input
                      type="radio"
                      name="deliverySpeed"
                      checked={deliverySpeed === opt.id}
                      onChange={() => setDeliverySpeed(opt.id)}
                    />
                    {opt.title}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-[#071124] dark:text-[#06B6D4]">
                    {opt.price}
                  </span>
                </label>
              ))}
            </section>

            <section className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[#071124] dark:text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#06B6D4]" />
                Payment Option
              </h2>
              {[
                { id: 'upi' as PaymentMethod, label: 'UPI (GPay / PhonePe / BHIM)' },
                { id: 'card' as PaymentMethod, label: 'Card (Credit / Debit)' },
                { id: 'cod' as PaymentMethod, label: 'Cash on Delivery (COD)' },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer text-sm text-[#071124] dark:text-white transition-colors ${
                    paymentMethod === opt.id
                      ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-[#0F2540]'
                      : 'border-[#DCE4F0] dark:border-[#1E3A5F]'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                  />
                  {opt.label}
                </label>
              ))}
            </section>
          </div>
        </div>

        {/* Summary Sidebar */}
        <aside className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-4 sticky top-24">
          <h2 className="font-display text-lg font-bold text-[#071124] dark:text-white">
            Order Summary
          </h2>
          <ul className="space-y-2.5 text-xs text-[#475569] dark:text-[#CBD5E1] max-h-52 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.productId} className="flex justify-between gap-2">
                <span className="truncate">
                  {item.quantity}× {item.name}
                </span>
                <span className="tabular-nums shrink-0 font-medium text-[#071124] dark:text-white">
                  {formatINR(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 text-sm border-t border-[#F1F5F9] dark:border-[#172544] pt-4">
            <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
              <dt>Subtotal</dt>
              <dd className="tabular-nums text-[#071124] dark:text-white">{formatINR(subtotal)}</dd>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <dt>Promo ({appliedCoupon?.code})</dt>
                <dd className="tabular-nums">−{formatINR(couponDiscount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
              <dt>GST (18%)</dt>
              <dd className="tabular-nums text-[#071124] dark:text-white">{formatINR(gstAmount)}</dd>
            </div>
            <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
              <dt>Delivery</dt>
              <dd className="tabular-nums text-[#071124] dark:text-white">
                {deliveryCharge === 0 ? 'Free' : formatINR(deliveryCharge)}
              </dd>
            </div>
            <div className="flex justify-between text-base font-bold text-[#071124] dark:text-white border-t border-[#F1F5F9] dark:border-[#172544] pt-3">
              <dt>Grand Total</dt>
              <dd className="tabular-nums">{formatINR(grandTotal)}</dd>
            </div>
          </dl>

          {error && (
            <p className="text-xs text-[#DC2626] bg-[#FEF2F2] dark:bg-[#2B161B] border border-[#FECACA] dark:border-[#7F1D1D] rounded-lg p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full px-5 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors disabled:opacity-60"
          >
            {submitting ? 'Placing Order…' : `Place Order · ${formatINR(grandTotal)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
