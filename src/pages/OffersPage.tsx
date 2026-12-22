import { Check, Copy, Tag } from 'lucide-react';
import { useState } from 'react';
import type { Coupon, Product } from '../types';
import { formatINR } from '../data/catalog';
import { ProductCard } from '../components/ProductCard';

interface Props {
  coupons: Coupon[];
  products: Product[];
  wishlistIds: string[];
  compareIds: string[];
  onSelectProduct: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  onToggleWishlist: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onNotify: (msg: string) => void;
}

export function OffersPage({
  coupons,
  products,
  wishlistIds,
  compareIds,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  onToggleCompare,
  onNotify,
}: Props) {
  const [copiedCode, setCopiedCode] = useState('');

  const discounted = products.filter((p) => p.discountPrice && p.discountPrice < p.price);

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      onNotify(`Copied coupon ${code}. Apply it on the Cart page.`);
      window.setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      onNotify(`Coupon code: ${code}`);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <p className="text-xs font-mono text-[#2563EB] dark:text-[#06B6D4] mb-1">DEALS &amp; STUDENT PROMOS</p>
        <h1 className="font-display text-3xl font-bold text-[#071124] dark:text-white tracking-tight">
          Offers &amp; Discounted Electronics
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mt-1">
          Copy a promo code below for extra savings at checkout. Free standard shipping applies automatically above ₹999.
        </p>
      </div>

      {/* Coupons */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {coupons.filter((c) => c.active).map((coupon) => (
          <div
            key={coupon.code}
            className="rounded-2xl bg-[#060D1F] border border-[#1E3A5F] p-6 flex flex-col justify-between gap-4 text-white"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[#06B6D4] mb-2">
                <Tag className="w-3.5 h-3.5" />
                {coupon.percentOff}% OFF
              </span>
              <h2 className="font-display text-2xl font-extrabold tracking-wide font-mono">{coupon.code}</h2>
              <p className="text-xs text-[#94A3B8] mt-1">
                Valid on orders above {formatINR(coupon.minOrder)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCoupon(coupon.code)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#06B6D4] hover:bg-[#22D3EE] text-[#060D1F] transition-colors"
            >
              {copiedCode === coupon.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedCode === coupon.code ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
        ))}
      </div>

      {/* Discounted Products */}
      <section className="space-y-5">
        <h2 className="font-display text-xl font-bold text-[#071124] dark:text-white">
          Best Discounted Hardware ({discounted.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {discounted.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
              wishlisted={wishlistIds.includes(p.id)}
              onToggleWishlist={onToggleWishlist}
              compared={compareIds.includes(p.id)}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
