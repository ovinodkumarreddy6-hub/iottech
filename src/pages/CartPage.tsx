import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import type { CartItem, Coupon } from '../types';
import {
  FREE_DELIVERY_THRESHOLD,
  GST_RATE,
  STANDARD_DELIVERY_CHARGE,
  formatINR,
} from '../data/catalog';

interface Props {
  items: CartItem[];
  coupons: Coupon[];
  appliedCoupon: Coupon | null;
  onApplyCoupon: (coupon: Coupon | null) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToDelivery: () => void;
  onBrowseCatalog: () => void;
}

export function CartPage({
  items,
  coupons,
  appliedCoupon,
  onApplyCoupon,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToDelivery,
  onBrowseCatalog,
}: Props) {
  const [promoInput, setPromoInput] = useState(appliedCoupon?.code || '');
  const [promoError, setPromoError] = useState('');

  const mrpSubtotal = items.reduce((s, item) => s + item.price * item.quantity, 0);
  const subtotal = items.reduce((s, item) => s + item.unitPrice * item.quantity, 0);
  const catalogDiscount = Math.max(0, mrpSubtotal - subtotal);
  const couponDiscount =
    appliedCoupon && subtotal >= appliedCoupon.minOrder
      ? Math.round((subtotal * appliedCoupon.percentOff) / 100)
      : 0;
  const taxableAmount = Math.max(0, subtotal - couponDiscount);
  const gstAmount = Math.round(taxableAmount * GST_RATE);
  const deliveryFee =
    taxableAmount === 0 || taxableAmount > FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_CHARGE;
  const grandTotal = taxableAmount + gstAmount + deliveryFee;

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      onApplyCoupon(null);
      setPromoError('');
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.active);
    if (!found) {
      setPromoError('Invalid promo code. Try NEXORA10, MAKER15, or IOTLAB20.');
      return;
    }
    if (subtotal < found.minOrder) {
      setPromoError(`Minimum order ${formatINR(found.minOrder)} required for ${found.code}.`);
      return;
    }
    setPromoError('');
    onApplyCoupon(found);
  };

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-12">
          <ShoppingBag className="w-10 h-10 text-[#94A3B8] mx-auto mb-4" />
          <h1 className="font-display text-2xl font-bold text-[#071124] dark:text-white mb-2">
            Your cart is empty
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-6">
            Add development boards, sensors, robotics kits, or generate a full project blueprint.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
          >
            Browse Components &amp; Kits
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-8">
        <h1 className="font-display text-3xl font-bold text-[#071124] dark:text-white tracking-tight">
          Shopping Cart
        </h1>
        <span className="text-sm text-[#64748B] dark:text-[#94A3B8] tabular-nums">
          {items.reduce((s, i) => s + i.quantity, 0)} items
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Line Items */}
        <div className="lg:col-span-2 space-y-4">
          {items.map((item) => (
            <div
              key={item.productId}
              className="flex flex-col sm:flex-row sm:items-center gap-4 p-5 bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-xl"
            >
              <div className="w-20 h-20 rounded-lg overflow-hidden bg-[#EDF2F7] dark:bg-[#0D1A33] shrink-0">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-mono text-[#64748B]">
                    {item.brand.slice(0, 4)}
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono text-[#2563EB] dark:text-[#06B6D4] mb-0.5">
                  {item.modelNumber || item.brand}
                </p>
                <h2 className="text-[15px] font-semibold text-[#071124] dark:text-white leading-snug">
                  {item.name}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                  Unit price: {formatINR(item.unitPrice)}
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-5">
                <div className="inline-flex items-center border border-[#CBD5E1] dark:border-[#1E3A5F] rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.productId, -1)}
                    aria-label={`Decrease quantity of ${item.name}`}
                    className="w-9 h-9 flex items-center justify-center text-[#071124] dark:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#13213F]"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-semibold tabular-nums text-[#071124] dark:text-white">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQuantity(item.productId, 1)}
                    aria-label={`Increase quantity of ${item.name}`}
                    disabled={item.quantity >= item.stock}
                    className="w-9 h-9 flex items-center justify-center text-[#071124] dark:text-white hover:bg-[#F1F5F9] dark:hover:bg-[#13213F] disabled:opacity-40"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[78px]">
                  <p className="text-sm font-bold text-[#071124] dark:text-white tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.productId)}
                  aria-label={`Remove ${item.name}`}
                  className="p-2 text-[#64748B] hover:text-[#DC2626] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <aside className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-5 sticky top-24">
          <h2 className="font-display text-lg font-bold text-[#071124] dark:text-white">
            Order Summary
          </h2>

          <form onSubmit={handleApplyPromo} className="space-y-2">
            <label htmlFor="promo-code" className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              Promo Code
            </label>
            <div className="flex gap-2">
              <input
                id="promo-code"
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
                placeholder="NEXORA10"
                className="flex-1 px-3 py-2 text-sm font-mono uppercase rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#071124] dark:bg-[#13213F] text-white hover:bg-[#2563EB] transition-colors"
              >
                Apply
              </button>
            </div>
            {promoError && <p className="text-xs text-[#DC2626]">{promoError}</p>}
            {appliedCoupon && couponDiscount > 0 && (
              <div className="flex items-center justify-between text-xs text-[#16A34A]">
                <span>{appliedCoupon.code} applied (−{appliedCoupon.percentOff}%)</span>
                <button
                  type="button"
                  onClick={() => {
                    onApplyCoupon(null);
                    setPromoInput('');
                  }}
                  className="underline"
                >
                  Remove
                </button>
              </div>
            )}
          </form>

          <dl className="space-y-2.5 text-sm border-t border-[#F1F5F9] dark:border-[#172544] pt-4">
            <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
              <dt>Subtotal</dt>
              <dd className="tabular-nums text-[#071124] dark:text-white">{formatINR(subtotal)}</dd>
            </div>
            {catalogDiscount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <dt>You save on MRP</dt>
                <dd className="tabular-nums">−{formatINR(catalogDiscount)}</dd>
              </div>
            )}
            {couponDiscount > 0 && (
              <div className="flex justify-between text-[#16A34A]">
                <dt>Promo Discount</dt>
                <dd className="tabular-nums">−{formatINR(couponDiscount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
              <dt>GST (18%)</dt>
              <dd className="tabular-nums text-[#071124] dark:text-white">{formatINR(gstAmount)}</dd>
            </div>
            <div className="flex justify-between text-[#475569] dark:text-[#94A3B8]">
              <dt>Delivery Fee</dt>
              <dd className="tabular-nums text-[#071124] dark:text-white">
                {deliveryFee === 0 ? 'Free' : formatINR(deliveryFee)}
              </dd>
            </div>
            {deliveryFee > 0 && (
              <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                Add {formatINR(Math.max(1, FREE_DELIVERY_THRESHOLD + 1 - taxableAmount))} more for free delivery.
              </p>
            )}
            <div className="flex justify-between text-base font-bold text-[#071124] dark:text-white border-t border-[#F1F5F9] dark:border-[#172544] pt-3">
              <dt>Grand Total</dt>
              <dd className="tabular-nums">{formatINR(grandTotal)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={onProceedToDelivery}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors"
          >
            Proceed to Delivery
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
