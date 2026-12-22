import { useState } from 'react';
import { CheckCircle2, Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import type { Address, CartItem, Coupon, PaymentMethod, UserProfile } from '../types';
import {
  FREE_DELIVERY_THRESHOLD,
  GST_RATE,
  STANDARD_DELIVERY_CHARGE,
  formatINR,
} from '../data/catalog';
import { ProductMedia } from './ProductMedia';

interface Props {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  coupons: Coupon[];
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  userProfile: UserProfile | null;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onPlaceOrder: (payload: {
    address: Address;
    paymentMethod: PaymentMethod;
    upiId?: string;
    couponCode?: string;
    couponDiscount: number;
    gstAmount: number;
  }) => Promise<string>;
  onTrackOrder: (orderId: string) => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  coupons,
  onUpdateQuantity,
  onRemoveItem,
  userProfile,
  isAuthenticated,
  onRequireAuth,
  onPlaceOrder,
  onTrackOrder,
}: Props) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [upiId, setUpiId] = useState('');
  const [recipient, setRecipient] = useState(userProfile?.name || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrderId, setConfirmedOrderId] = useState('');

  if (!open) return null;

  const subtotal = items.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const discountedSubtotal = items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const catalogDiscount = Math.max(0, subtotal - discountedSubtotal);
  const couponDiscount =
    appliedCoupon && discountedSubtotal >= appliedCoupon.minOrder
      ? Math.round((discountedSubtotal * appliedCoupon.percentOff) / 100)
      : 0;
  const taxableAmount = Math.max(0, discountedSubtotal - couponDiscount);
  const gstAmount = Math.round(taxableAmount * GST_RATE);
  const deliveryCharge =
    taxableAmount === 0 || taxableAmount >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_CHARGE;
  const total = taxableAmount + gstAmount + deliveryCharge;

  const handleClose = () => {
    setError('');
    if (step === 'confirmed') setStep('cart');
    onClose();
  };

  const handleApplyCoupon = () => {
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    const match = coupons.find((c) => c.active && c.code === code);
    if (!match) {
      setCouponError('Invalid coupon code. Try NEXORA10, MAKER15, or IOTLAB20.');
      setAppliedCoupon(null);
      return;
    }
    if (discountedSubtotal < match.minOrder) {
      setCouponError(`Minimum order ${formatINR(match.minOrder)} required for ${match.code}.`);
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(match);
  };

  const applySavedAddress = (addr: Address) => {
    setRecipient(addr.recipient);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setCity(addr.city);
    setStateName(addr.state);
    setPostalCode(addr.postalCode);
  };

  const handleCheckoutStart = () => {
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    if (userProfile?.addresses?.length && !line1) {
      applySavedAddress(userProfile.addresses[0]);
    } else if (!recipient && userProfile?.name) {
      setRecipient(userProfile.name);
      setPhone(userProfile.phone || '');
    }
    setError('');
    setStep('checkout');
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!recipient.trim() || !phone.trim() || !line1.trim() || !city.trim() || !stateName.trim() || !postalCode.trim()) {
      setError('Please complete all delivery address fields.');
      return;
    }
    if (paymentMethod === 'upi' && !upiId.includes('@')) {
      setError('Enter a valid UPI ID (e.g. engineer@upi).');
      return;
    }
    setSubmitting(true);
    try {
      const orderId = await onPlaceOrder({
        address: {
          id: `addr-${Date.now()}`,
          label: 'Delivery',
          recipient: recipient.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          city: city.trim(),
          state: stateName.trim(),
          postalCode: postalCode.trim(),
        },
        paymentMethod,
        upiId: paymentMethod === 'upi' ? upiId.trim() : undefined,
        couponCode: appliedCoupon?.code,
        couponDiscount,
        gstAmount,
      });
      setConfirmedOrderId(orderId);
      setAppliedCoupon(null);
      setCouponInput('');
      setStep('confirmed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#060D1F]/60 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label="Smart shopping cart">
      <div className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#DCE4F0] shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 bg-[#060D1F] text-white">
          <h2 className="font-display text-lg font-bold">
            {step === 'cart' && `Cart (${items.reduce((s, i) => s + i.quantity, 0)})`}
            {step === 'checkout' && 'Checkout & Payment'}
            {step === 'confirmed' && 'Order Placed'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart drawer"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#13213F]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === 'confirmed' ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-12 h-12 text-[#16A34A] mx-auto mb-4" />
              <h3 className="font-display text-xl font-bold text-[#071124] mb-2">
                Order confirmed
              </h3>
              <p className="text-sm text-[#64748B] mb-2">
                Order ID: <span className="font-mono font-bold text-[#071124]">{confirmedOrderId}</span>
              </p>
              <p className="text-xs text-[#64748B] mb-8">
                A printable GST tax invoice is now available in your Orders page.
              </p>
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const id = confirmedOrderId;
                    handleClose();
                    onTrackOrder(id);
                  }}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
                >
                  Track 7-Stage Delivery
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 text-sm font-medium text-[#334155] border border-[#DCE4F0] rounded-lg hover:bg-[#F8FAFC]"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : step === 'checkout' ? (
            <form id="nx-checkout-form" onSubmit={handleConfirmOrder} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                  {error}
                </div>
              )}

              {userProfile?.addresses && userProfile.addresses.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-[#334155]">Saved addresses</p>
                  {userProfile.addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className="w-full text-left p-2.5 text-xs border border-[#DCE4F0] rounded-lg hover:border-[#2563EB]"
                    >
                      <span className="font-semibold text-[#071124]">{addr.label}</span>
                      <span className="text-[#64748B]"> · {addr.line1}, {addr.city}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Recipient</label>
                  <input type="text" value={recipient} onChange={(e) => setRecipient(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" required />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">Phone</label>
                  <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg" required />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Street Address</label>
                <input type="text" value={line1} onChange={(e) => setLine1(e.target.value)} className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg" required />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <input type="text" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" required />
                <input type="text" placeholder="State" value={stateName} onChange={(e) => setStateName(e.target.value)} className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg" required />
                <input type="text" placeholder="PIN" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg" required />
              </div>

              <div className="pt-2 space-y-2">
                <p className="text-xs font-medium text-[#334155]">Payment Method</p>
                {[
                  { id: 'cod' as PaymentMethod, label: 'Cash on Delivery', desc: 'Pay upon anti-static parcel delivery' },
                  { id: 'upi' as PaymentMethod, label: 'UPI Payment', desc: 'Instant UPI handle reference' },
                  { id: 'razorpay' as PaymentMethod, label: 'Razorpay Checkout', desc: 'Cards, NetBanking & Wallets (test reference)' },
                ].map((opt) => (
                  <label key={opt.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer ${paymentMethod === opt.id ? 'border-[#2563EB] bg-[#EFF6FF]/60' : 'border-[#DCE4F0]'}`}>
                    <input type="radio" name="payMethod" checked={paymentMethod === opt.id} onChange={() => setPaymentMethod(opt.id)} className="mt-0.5 accent-[#2563EB]" />
                    <div>
                      <div className="text-xs font-semibold text-[#071124]">{opt.label}</div>
                      <div className="text-[11px] text-[#64748B]">{opt.desc}</div>
                    </div>
                  </label>
                ))}
              </div>

              {paymentMethod === 'upi' && (
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="yourname@okaxis"
                  className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                />
              )}

              <button type="button" onClick={() => setStep('cart')} className="text-xs font-medium text-[#64748B] hover:text-[#071124]">
                ← Back to cart
              </button>
            </form>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm font-semibold text-[#071124] mb-1">Your cart is empty</p>
              <p className="text-xs text-[#64748B]">Add ESP32 boards, sensors, drivers, or starter kits to continue.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <ul className="divide-y divide-[#F1F5F9]">
                {items.map((item) => (
                  <li key={item.productId} className="flex gap-3.5 py-3.5">
                    <div className="w-18 h-14 rounded-lg overflow-hidden bg-[#EDF2F7] shrink-0">
                      <ProductMedia product={{ name: item.name, imageUrl: item.imageUrl, category: item.brand, modelNumber: item.modelNumber }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-xs font-semibold text-[#071124] truncate">{item.name}</h3>
                        <button type="button" onClick={() => onRemoveItem(item.productId)} aria-label={`Remove ${item.name}`} className="text-[#94A3B8] hover:text-[#DC2626]">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="font-mono text-[11px] text-[#64748B] mb-2">{item.modelNumber || item.brand}</p>
                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#DCE4F0] rounded-md">
                          <button type="button" onClick={() => onUpdateQuantity(item.productId, -1)} className="w-6 h-6 inline-flex items-center justify-center hover:bg-[#F8FAFC]"><Minus className="w-3 h-3" /></button>
                          <span className="w-7 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                          <button type="button" onClick={() => onUpdateQuantity(item.productId, 1)} className="w-6 h-6 inline-flex items-center justify-center hover:bg-[#F8FAFC]"><Plus className="w-3 h-3" /></button>
                        </div>
                        <span className="text-xs font-bold text-[#071124] tabular-nums">{formatINR(item.unitPrice * item.quantity)}</span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              {/* Coupon Box */}
              <div className="pt-3 border-t border-[#F1F5F9]">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#334155] mb-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#2563EB]" /> Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="NEXORA10 / MAKER15"
                    className="flex-1 px-3 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#071124] rounded-lg hover:bg-[#2563EB]"
                  >
                    Apply
                  </button>
                </div>
                {couponError && <p className="text-[11px] text-[#DC2626] mt-1">{couponError}</p>}
                {appliedCoupon && (
                  <p className="text-[11px] text-[#16A34A] mt-1 font-medium">
                    Applied {appliedCoupon.code} ({appliedCoupon.percentOff}% off)
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {step !== 'confirmed' && items.length > 0 && (
          <div className="border-t border-[#DCE4F0] px-6 py-4 bg-[#F8FAFC] space-y-1.5 text-xs">
            <div className="flex justify-between text-[#64748B]">
              <span>Subtotal (MRP)</span>
              <span className="tabular-nums">{formatINR(subtotal)}</span>
            </div>
            {catalogDiscount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <span>Marketplace Discount</span>
                <span className="tabular-nums">−{formatINR(catalogDiscount)}</span>
              </div>
            )}
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <span>Coupon ({appliedCoupon?.code})</span>
                <span className="tabular-nums">−{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#64748B]">
              <span>GST (18% Tax Invoice)</span>
              <span className="tabular-nums">{formatINR(gstAmount)}</span>
            </div>
            <div className="flex justify-between text-[#64748B]">
              <span>Shipping ({taxableAmount >= FREE_DELIVERY_THRESHOLD ? 'Free ≥ ₹1,999' : 'Standard'})</span>
              <span className="tabular-nums">{deliveryCharge === 0 ? 'Free' : formatINR(deliveryCharge)}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-[#071124] pt-2 border-t border-[#DCE4F0]">
              <span>Grand Total</span>
              <span className="tabular-nums">{formatINR(total)}</span>
            </div>

            {step === 'cart' ? (
              <button type="button" onClick={handleCheckoutStart} className="w-full mt-2 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]">
                {isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}
              </button>
            ) : (
              <button type="submit" form="nx-checkout-form" disabled={submitting} className="w-full mt-2 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-60">
                {submitting ? 'Confirming...' : `Place Order · ${formatINR(total)}`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
