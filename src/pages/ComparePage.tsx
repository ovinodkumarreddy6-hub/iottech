import { GitCompare, ShoppingBag, Trash2 } from 'lucide-react';
import type { Product } from '../types';
import { formatINR } from '../data/catalog';
import { ProductMedia } from '../components/ProductMedia';

interface Props {
  products: Product[];
  onRemove: (productId: string) => void;
  onClearAll: () => void;
  onAddToCart: (product: Product) => void;
  onSelectProduct: (product: Product) => void;
  onBrowseCatalog: () => void;
}

export function ComparePage({
  products,
  onRemove,
  onClearAll,
  onAddToCart,
  onSelectProduct,
  onBrowseCatalog,
}: Props) {
  if (products.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-24 text-center">
        <GitCompare className="w-10 h-10 text-[#64748B] mx-auto mb-4" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold text-[#071124] mb-2">
          No components selected to compare
        </h1>
        <p className="text-sm text-[#64748B] mb-6 max-w-md mx-auto">
          Use the compare icon on any product card in the catalog to evaluate up to 4 boards, sensors, or drivers side by side.
        </p>
        <button
          type="button"
          onClick={onBrowseCatalog}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  const rows: Array<{ label: string; render: (p: Product) => React.ReactNode }> = [
    {
      label: 'Model Number',
      render: (p) => <span className="font-mono text-xs text-[#071124]">{p.modelNumber || '—'}</span>,
    },
    {
      label: 'Brand',
      render: (p) => <span className="text-xs text-[#334155]">{p.brand}</span>,
    },
    {
      label: 'Category',
      render: (p) => <span className="text-xs text-[#334155]">{p.category}</span>,
    },
    {
      label: 'Price',
      render: (p) => {
        const eff = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
        return (
          <div className="tabular-nums">
            <span className="text-sm font-bold text-[#071124]">{formatINR(eff)}</span>
            {eff < p.price && (
              <span className="text-xs text-[#94A3B8] line-through ml-2">{formatINR(p.price)}</span>
            )}
          </div>
        );
      },
    },
    {
      label: 'Stock',
      render: (p) => (
        <span className={`text-xs font-semibold tabular-nums ${p.stock <= 0 ? 'text-[#DC2626]' : p.stock <= 12 ? 'text-[#D97706]' : 'text-[#16A34A]'}`}>
          {p.stock <= 0 ? 'Out of stock' : `${p.stock} units`}
        </span>
      ),
    },
    {
      label: 'Rating',
      render: (p) => (
        <span className="text-xs font-medium text-[#071124] tabular-nums">
          {(p.rating ?? 4.8).toFixed(1)} / 5 ({p.reviewCount ?? 0} reviews)
        </span>
      ),
    },
    {
      label: 'Operating Voltage',
      render: (p) => <span className="font-mono text-xs text-[#334155]">{p.operatingVoltage || '—'}</span>,
    },
    {
      label: 'Current Draw',
      render: (p) => <span className="font-mono text-xs text-[#334155]">{p.currentConsumption || '—'}</span>,
    },
    {
      label: 'Protocols',
      render: (p) => <span className="text-xs text-[#334155]">{p.protocols || '—'}</span>,
    },
    {
      label: 'Interface Details',
      render: (p) => <span className="text-xs text-[#334155]">{p.interfaceDetails || '—'}</span>,
    },
    {
      label: 'Compatible Boards',
      render: (p) => (
        <span className="text-xs text-[#475569]">
          {p.compatibleBoards && p.compatibleBoards.length > 0 ? p.compatibleBoards.join(', ') : '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#071124] tracking-tight mb-1">
            Compare components ({products.length}/4)
          </h1>
          <p className="text-sm text-[#64748B]">
            Evaluate electrical specs, logic voltage, communication buses, and pricing side by side.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start">
          <button
            type="button"
            onClick={onClearAll}
            className="px-4 py-2 text-xs font-medium text-[#DC2626] border border-[#FECACA] bg-white rounded-lg hover:bg-[#FEF2F2]"
          >
            Clear All
          </button>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="px-4 py-2 text-xs font-semibold text-[#071124] border border-[#CBD5E1] bg-white rounded-lg hover:bg-[#F8FAFC]"
          >
            Add More
          </button>
        </div>
      </div>

      <div className="bg-white border border-[#DCE4F0] rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#DCE4F0]">
              <th className="w-44 px-5 py-4 text-xs font-semibold text-[#64748B] align-top bg-[#F8FAFC]">
                Specification
              </th>
              {products.map((p) => (
                <th key={p.id} className="px-5 py-4 align-top min-w-[200px]">
                  <div className="flex justify-end mb-2">
                    <button
                      type="button"
                      onClick={() => onRemove(p.id)}
                      aria-label={`Remove ${p.name} from comparison`}
                      className="text-[#94A3B8] hover:text-[#DC2626]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(p)}
                    className="block w-full text-left group"
                  >
                    <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-[#EDF2F7] mb-3">
                      <ProductMedia product={p} />
                    </div>
                    <p className="text-sm font-bold text-[#071124] group-hover:text-[#2563EB] transition-colors line-clamp-2">
                      {p.name}
                    </p>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {rows.map((row) => (
              <tr key={row.label} className="hover:bg-[#F8FAFC]/60">
                <td className="px-5 py-3.5 text-xs font-medium text-[#64748B] bg-[#F8FAFC] align-top">
                  {row.label}
                </td>
                {products.map((p) => (
                  <td key={p.id} className="px-5 py-3.5 align-top">
                    {row.render(p)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="px-5 py-4 text-xs font-medium text-[#64748B] bg-[#F8FAFC]">Action</td>
              {products.map((p) => (
                <td key={p.id} className="px-5 py-4">
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={p.stock <= 0}
                      onClick={() => onAddToCart(p)}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                      {p.stock <= 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(p)}
                      className="w-full py-2 text-xs font-medium text-[#334155] border border-[#DCE4F0] rounded-lg hover:bg-[#F8FAFC]"
                    >
                      View Specs &amp; Code
                    </button>
                  </div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
