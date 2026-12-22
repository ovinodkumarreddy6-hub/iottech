import { useMemo, useState } from 'react';
import { Download, Search, SlidersHorizontal, X } from 'lucide-react';
import type { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';

interface Props {
  products: Product[];
  categories: Category[];
  initialSearch?: string;
  initialCategory?: string;
  wishlistIds: string[];
  compareIds: string[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
}

export function ProductsPage({
  products,
  categories,
  initialSearch = '',
  initialCategory = 'All',
  wishlistIds,
  compareIds,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  onToggleCompare,
}: Props) {
  const [queryText, setQueryText] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [maxPrice, setMaxPrice] = useState(12000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'price-asc' | 'price-desc' | 'rating'>('relevance');
  const [aiIds, setAiIds] = useState<string[] | null>(null);
  const [aiSummary, setAiSummary] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const handleAiSearch = async () => {
    if (!queryText.trim()) return;
    setAiLoading(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: queryText.trim(),
          catalog: products.map((p) => ({
            id: p.id,
            name: p.name,
            modelNumber: p.modelNumber,
            category: p.category,
            brand: p.brand,
            price: p.price,
            discountPrice: p.discountPrice,
            operatingVoltage: p.operatingVoltage,
            description: p.description,
            tags: p.tags,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI search unavailable.');
      setAiIds(Array.isArray(data.matchedIds) ? data.matchedIds : []);
      setAiSummary(data.summary || '');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI search failed.');
      setAiIds(null);
    } finally {
      setAiLoading(false);
    }
  };

  const filtered = useMemo(() => {
    let list = [...products];
    if (aiIds && aiIds.length > 0) {
      const orderMap = new Map(aiIds.map((id, i) => [id, i]));
      list = list
        .filter((p) => orderMap.has(p.id))
        .sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
    } else if (queryText.trim()) {
      const q = queryText.toLowerCase();
      list = list.filter((p) =>
        `${p.name} ${p.modelNumber || ''} ${p.brand} ${p.category} ${p.operatingVoltage || ''} ${p.protocols || ''} ${p.description} ${(p.tags || []).join(' ')}`
          .toLowerCase()
          .includes(q)
      );
    }
    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.category === selectedCategory);
    }
    list = list.filter((p) => (p.discountPrice ?? p.price) <= maxPrice);
    if (inStockOnly) list = list.filter((p) => p.stock > 0);
    if (!aiIds) {
      if (sortBy === 'price-asc') list.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
      else if (sortBy === 'price-desc') list.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
      else if (sortBy === 'rating') list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }
    return list;
  }, [products, queryText, selectedCategory, maxPrice, inStockOnly, sortBy, aiIds]);

  const handleExportCsv = () => {
    const escape = (val: unknown) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = ['Model Number', 'Product Name', 'Brand', 'Category', 'Operating Voltage', 'MRP (INR)', 'Sale Price (INR)', 'Stock', 'Suggested Qty'];
    const rows = filtered.map((p) => [
      escape(p.modelNumber || p.id),
      escape(p.name),
      escape(p.brand),
      escape(p.category),
      escape(p.operatingVoltage || ''),
      p.price,
      p.discountPrice ?? p.price,
      p.stock,
      1,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexora-tech-components-checklist.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      {/* Full-page Components Background Image */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-cover bg-center bg-fixed bg-no-repeat"
        style={{
          backgroundImage: "url('/assets/aistudio/WhatsApp_Image_2026-12-22_at_12.27.01_PM_755c4027.jpeg')",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[#F4F7FB]/78 dark:bg-[#060D1F]/82"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 bg-white/85 dark:bg-[#0B152B]/85 backdrop-blur-sm border border-[#DCE4F0] dark:border-[#1E3A5F] rounded-2xl p-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-[#071124] dark:text-white tracking-tight mb-1">
              Electronics component catalog
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
              Search by SKU, sensor type, microcontroller, protocol, or natural-language project requirement.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#071124] dark:text-white border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#13213F] disabled:opacity-50 whitespace-nowrap self-start"
          >
            <Download className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#06B6D4]" aria-hidden="true" />
            Export Checklist (CSV)
          </button>
        </div>

        <div className="bg-white/92 dark:bg-[#0B152B]/92 backdrop-blur-sm border border-[#DCE4F0] dark:border-[#1E3A5F] rounded-xl p-5 mb-6 space-y-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => {
                setQueryText(e.target.value);
                if (aiIds) { setAiIds(null); setAiSummary(''); }
              }}
              placeholder="e.g. MG996R, TB6612FNG, D1 R32, NE555, LM741, UT33D+, MB102, HC-SR04..."
              className="w-full pl-10 pr-10 py-2.5 text-sm border border-[#CBD5E1] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            {queryText && (
              <button type="button" onClick={() => { setQueryText(''); setAiIds(null); setAiSummary(''); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#071124]">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button type="button" onClick={handleAiSearch} disabled={aiLoading || !queryText.trim()} className="px-5 py-2.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-50 whitespace-nowrap">
            {aiLoading ? 'Analyzing...' : 'AI Component Search'}
          </button>
        </div>

        {(aiSummary || aiError) && (
          <div className={`px-3.5 py-2.5 rounded-lg text-xs flex justify-between gap-3 ${aiError ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]' : 'bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]'}`}>
            <span>{aiError || aiSummary}</span>
            {aiIds && <button type="button" onClick={() => { setAiIds(null); setAiSummary(''); }} className="font-semibold underline">Reset</button>}
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-[#F1F5F9]">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 text-xs font-medium border border-[#CBD5E1] rounded-lg bg-white text-[#071124]"
            >
              <option value="All">All 20 Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-[#475569]">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Max ₹{maxPrice.toLocaleString('en-IN')}</span>
              <input type="range" min={200} max={12000} step={200} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-28 accent-[#2563EB]" />
            </label>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#475569] cursor-pointer">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} className="accent-[#2563EB]" />
              In stock only
            </label>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            aria-label="Sort components"
            className="px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg bg-white"
          >
            <option value="relevance">Sort: Relevance</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      <div className="inline-flex items-center px-3 py-1 rounded-md bg-white/85 dark:bg-[#0B152B]/85 border border-[#DCE4F0] dark:border-[#1E3A5F] text-xs font-medium text-[#334155] dark:text-[#CBD5E1] mb-5 tabular-nums">
        Showing {filtered.length} {filtered.length === 1 ? 'component' : 'components'}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white/92 dark:bg-[#0B152B]/92 backdrop-blur-sm border border-[#DCE4F0] dark:border-[#1E3A5F] rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-[#071124] dark:text-white mb-1">No matching components</p>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8] mb-5">Clear filters or search by part number like ESP32, HC-SR04, or DHT11.</p>
          <button
            type="button"
            onClick={() => { setQueryText(''); setSelectedCategory('All'); setMaxPrice(12000); setInStockOnly(false); setAiIds(null); }}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#071124] dark:bg-[#06B6D4] dark:text-[#060D1F] rounded-lg hover:bg-[#2563EB]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onSelect={onSelectProduct}
              onAddToCart={onAddToCart}
              wishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              compared={compareIds.includes(product.id)}
              onToggleCompare={onToggleCompare}
            />
          ))}
        </div>
      )}
      </div>
    </div>
  );
}
