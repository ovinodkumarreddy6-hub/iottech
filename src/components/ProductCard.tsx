import { GitCompare, Heart, Plus, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../data/catalog';
import { ProductMedia } from './ProductMedia';

interface Props {
  product: Product;
  onSelect: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  wishlisted?: boolean;
  onToggleWishlist?: (productId: string) => void;
  compared?: boolean;
  onToggleCompare?: (productId: string) => void;
}

export function ProductCard({
  product,
  onSelect,
  onAddToCart,
  wishlisted = false,
  onToggleWishlist,
  compared = false,
  onToggleCompare,
}: Props) {
  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const hasDiscount = effectivePrice < product.price;
  const discountPct = hasDiscount ? Math.round(((product.price - effectivePrice) / product.price) * 100) : 0;
  const inStock = product.stock > 0;
  const lowStock = inStock && product.stock <= 12;

  return (
    <article className="group flex flex-col bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-xl overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB]/50 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDF2F7] dark:bg-[#0D1A33]">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4]"
          aria-label={`View specifications for ${product.name}`}
        >
          <ProductMedia
            product={product}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          {onToggleWishlist && (
            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className={`w-8 h-8 inline-flex items-center justify-center rounded-lg bg-white/95 border border-[#DCE4F0] shadow-sm transition-colors ${
                wishlisted ? 'text-[#DC2626]' : 'text-[#475569] hover:text-[#DC2626]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          )}
          {onToggleCompare && (
            <button
              type="button"
              onClick={() => onToggleCompare(product.id)}
              aria-label={compared ? 'Remove from comparison' : 'Compare component'}
              className={`w-8 h-8 inline-flex items-center justify-center rounded-lg border shadow-sm transition-colors ${
                compared
                  ? 'bg-[#071124] border-[#071124] text-[#06B6D4]'
                  : 'bg-white/95 border-[#DCE4F0] text-[#475569] hover:text-[#2563EB]'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col flex-1 p-5">
        <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] mb-1.5 truncate">
          <span className="font-mono text-[11px] text-[#2563EB] dark:text-[#06B6D4]">{product.modelNumber || product.brand}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.category}</span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="text-left text-[15px] font-semibold text-[#071124] dark:text-white hover:text-[#2563EB] dark:hover:text-[#06B6D4] transition-colors leading-snug mb-1.5 line-clamp-2"
        >
          {product.name}
        </button>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] line-clamp-2 leading-relaxed mb-3 flex-1">
          {product.description}
        </p>

        <div className="flex items-center gap-2 text-[11px] text-[#475569] mb-3">
          {product.operatingVoltage && <span className="truncate">{product.operatingVoltage.split('(')[0].trim()}</span>}
          {lowStock && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#D97706] font-medium whitespace-nowrap">Only {product.stock} left</span>
            </>
          )}
          {!inStock && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#DC2626] font-medium whitespace-nowrap">Out of stock</span>
            </>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#F1F5F9] dark:border-[#172544] gap-3">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-bold text-[#071124] dark:text-white tabular-nums">
                {formatINR(effectivePrice)}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-xs text-[#94A3B8] line-through tabular-nums">
                    {formatINR(product.price)}
                  </span>
                  <span className="text-[11px] font-semibold text-[#16A34A] tabular-nums">
                    −{discountPct}%
                  </span>
                </>
              )}
            </div>
            {product.rating !== undefined && (
              <div className="flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 tabular-nums">
                <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">{product.rating.toFixed(1)}</span>
                {product.reviewCount !== undefined && <span>({product.reviewCount})</span>}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!inStock}
            onClick={() => onAddToCart(product)}
            className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed bg-[#071124] dark:bg-[#06B6D4] text-white dark:text-[#060D1F] hover:bg-[#2563EB] dark:hover:bg-[#22D3EE]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            {inStock ? 'Add' : 'Sold Out'}
          </button>
        </div>
      </div>
    </article>
  );
}
