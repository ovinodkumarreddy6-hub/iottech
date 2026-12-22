import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Search } from 'lucide-react';
import type { AppRoute, Category, Product } from '../types';
import { formatINR } from '../data/catalog';
import { ProductCard } from '../components/ProductCard';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { mergeReviews, saveLocalReview } from '../data/reviews';

interface Recommendation {
  productId: string;
  reason: string;
}

interface Props {
  products: Product[];
  categories: Category[];
  recentlyViewedIds: string[];
  wishlistIds: string[];
  compareIds: string[];
  userInterests: string[];
  recentOrderNames: string[];
  cartProductNames: string[];
  onNavigate: (route: AppRoute) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onSelectCategory: (categoryName: string) => void;
  onSearchSubmit: (queryText: string) => void;
}

export function HomePage({
  products,
  categories,
  recentlyViewedIds,
  wishlistIds,
  compareIds,
  userInterests,
  recentOrderNames,
  cartProductNames,
  onNavigate,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  onToggleCompare,
  onSelectCategory,
  onSearchSubmit,
}: Props) {
  const [searchText, setSearchText] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [shelf, setShelf] = useState<'featured' | 'trending' | 'bestseller' | 'new' | 'kit'>('featured');
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recLoading, setRecLoading] = useState(false);
  const [recError, setRecError] = useState('');
  const [reviewTick, setReviewTick] = useState(0);
  void reviewTick;
  const allReviews = mergeReviews(null);

  const suggestions = searchText.trim()
    ? products
        .filter((p) =>
          `${p.name} ${p.modelNumber || ''} ${p.brand} ${p.category} ${p.description} ${(p.tags || []).join(' ')}`
            .toLowerCase()
            .includes(searchText.toLowerCase())
        )
        .slice(0, 6)
    : [];

  const shelfProducts =
    shelf === 'featured'
      ? products.filter((p) => p.featured).slice(0, 6)
      : products.filter((p) => p.collectionTag === shelf).slice(0, 6);

  const recentlyViewed = recentlyViewedIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p))
    .slice(0, 3);

  const fetchRecommendations = async () => {
    setRecLoading(true);
    setRecError('');
    try {
      const res = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          interests: userInterests.length ? userInterests : ['ESP32 Development Boards', 'Sensors and Modules'],
          recentOrders: recentOrderNames,
          cartItems: cartProductNames,
          catalog: products.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.price,
            discountPrice: p.discountPrice,
            description: p.description,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load AI picks.');
      setRecommendations(Array.isArray(data.recommendations) ? data.recommendations : []);
    } catch (err) {
      setRecError(err instanceof Error ? err.message : 'Unable to fetch recommendations.');
    } finally {
      setRecLoading(false);
    }
  };

  return (
    <div className="space-y-16">
      {/* Dark-Navy Futuristic Hero */}
      <section className="bg-[#060D1F] text-white border-b border-[#172544]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-medium text-[#06B6D4] mb-3 tracking-wide">
                AI + IoT Electronics Marketplace · 20 Specialized Categories
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-extrabold tracking-tight leading-[1.06] mb-5 [text-wrap:balance]">
                Precision boards, sensors &amp; embedded kits
              </h1>
              <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed mb-7 max-w-xl">
                Source ESP32, Arduino, Raspberry Pi, STM32, sensors, displays, and robotics modules backed by pinout guides, sample firmware, GST invoices, and an AI engineering assistant.
              </p>

              {/* Autocomplete Search */}
              <div className="relative mb-7 max-w-xl">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setShowSuggestions(false);
                    onSearchSubmit(searchText);
                  }}
                  className="flex items-center bg-[#0D1A33] border border-[#243B67] rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#06B6D4]"
                >
                  <Search className="w-4 h-4 text-[#06B6D4] ml-4 shrink-0" />
                  <input
                    type="text"
                    value={searchText}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                    onChange={(e) => {
                      setSearchText(e.target.value);
                      setShowSuggestions(true);
                    }}
                    placeholder="Try ESP32 DevKit V1, HC-SR04, MQ-135, L298N..."
                    className="w-full px-3 py-3 text-sm bg-transparent text-white placeholder:text-[#64748B] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-3 text-xs font-semibold text-[#06B6D4] hover:text-white border-l border-[#243B67] whitespace-nowrap shrink-0"
                  >
                    Search
                  </button>
                </form>

                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-[#0B152B] border border-[#243B67] rounded-xl shadow-2xl z-30 divide-y divide-[#172544] overflow-hidden">
                    {suggestions.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onMouseDown={() => {
                          setShowSuggestions(false);
                          onSelectProduct(p);
                        }}
                        className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-[#13213F] transition-colors"
                      >
                        <div className="min-w-0 pr-3">
                          <div className="text-sm font-medium text-white truncate">{p.name}</div>
                          <div className="text-xs text-[#94A3B8] font-mono">
                            {p.modelNumber || p.brand} · {p.category}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#06B6D4] tabular-nums shrink-0">
                          {formatINR(p.discountPrice ?? p.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('products')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#060D1F] bg-[#06B6D4] rounded-lg hover:bg-[#22D3EE] transition-colors whitespace-nowrap"
                >
                  Browse Full Catalog
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('learn')}
                  className="px-4 py-3 text-sm font-semibold text-[#E2E8F0] hover:text-white transition-colors whitespace-nowrap"
                >
                  Learning Center →
                </button>
              </div>
            </motion.div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-[#1E3A5F] bg-[#0B152B]">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-12-22_at_12.08.23_PM_ddaaab47.jpeg"
                  alt="NEXORA TECH glowing microchip circuit board"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Summary Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mt-10 pt-8 border-t border-[#172544] text-sm">
            <div>
              <p className="text-xs text-[#64748B] mb-1">Coupons Available</p>
              <p className="font-mono font-semibold text-white">NEXORA10 · MAKER15</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B] mb-1">Tax Compliance</p>
              <p className="font-semibold text-white">18% GST Invoices</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B] mb-1">Order Fulfillment</p>
              <p className="font-semibold text-white">7-Stage ESD Tracking</p>
            </div>
            <div>
              <p className="text-xs text-[#64748B] mb-1">Free Shipping</p>
              <p className="font-semibold text-white tabular-nums">Orders over ₹999</p>
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Product Collection Shelf */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#071124] tracking-tight">
              Curated electronics
            </h2>
            <p className="text-sm text-[#64748B] mt-1">
              Tested development boards, precision sensors, and ready-to-flash project bundles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#E8EEF6] rounded-lg" role="tablist">
            {[
              { id: 'featured', label: 'Featured' },
              { id: 'bestseller', label: 'Best Sellers' },
              { id: 'trending', label: 'Trending' },
              { id: 'new', label: 'New Arrivals' },
              { id: 'kit', label: 'IoT Kits' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={shelf === tab.id}
                onClick={() => setShelf(tab.id as typeof shelf)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  shelf === tab.id ? 'bg-white text-[#071124] shadow-sm' : 'text-[#475569] hover:text-[#071124]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {shelfProducts.map((product) => (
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
      </section>

      {/* All 20 Product Categories Directory */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#071124] tracking-tight">
              Shop by category (20)
            </h2>
            <p className="text-sm text-[#64748B] mt-1">
              From ESP32 and STM32 silicon to robotics chassis and final-year capstone kits.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {categories.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.name)}
              className="group text-left p-4 bg-white border border-[#DCE4F0] rounded-xl hover:border-[#2563EB] transition-colors"
            >
              <span className="font-mono text-[11px] text-[#2563EB]">{String(idx + 1).padStart(2, '0')}</span>
              <h3 className="text-sm font-semibold text-[#071124] group-hover:text-[#2563EB] transition-colors mt-1 truncate">
                {cat.name}
              </h3>
              <p className="text-xs text-[#64748B] line-clamp-1 mt-0.5">{cat.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* AI Compatible Recommendations */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#0B152B] text-white border border-[#1E3A5F] rounded-2xl p-6 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                AI component pairing
              </h2>
              <p className="text-sm text-[#94A3B8] mt-1">
                Match compatible boards, voltage-safe sensors, drivers, and displays to your cart and interests.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchRecommendations}
              disabled={recLoading}
              className="px-5 py-2.5 text-xs font-semibold text-[#060D1F] bg-[#06B6D4] rounded-lg hover:bg-[#22D3EE] disabled:opacity-60 whitespace-nowrap self-start"
            >
              {recLoading ? 'Analyzing...' : 'Recommend Components'}
            </button>
          </div>
          {recError && <p className="text-xs text-[#FCA5A5] mb-3">{recError}</p>}
          {recommendations.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {recommendations.map((rec) => {
                const match = products.find((p) => p.id === rec.productId);
                if (!match) return null;
                return (
                  <div key={rec.productId} className="p-5 rounded-xl bg-[#060D1F] border border-[#1E3A5F] flex flex-col justify-between">
                    <div>
                      <p className="font-mono text-[11px] text-[#06B6D4] mb-1">{match.modelNumber || match.brand}</p>
                      <button type="button" onClick={() => onSelectProduct(match)} className="text-left text-sm font-semibold text-white hover:text-[#06B6D4] mb-2">
                        {match.name}
                      </button>
                      <p className="text-xs text-[#94A3B8] leading-relaxed mb-4">{rec.reason}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#172544]">
                      <span className="text-sm font-bold text-white tabular-nums">{formatINR(match.discountPrice ?? match.price)}</span>
                      <button type="button" onClick={() => onAddToCart(match)} className="text-xs font-semibold text-[#06B6D4] hover:underline">
                        Add to Cart
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#94A3B8]">
              Use the button above—or open the AI Engineer assistant at bottom right—for a full smart home or robotics Bill of Materials.
            </p>
          )}
        </div>
      </section>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-xl font-bold text-[#071124] dark:text-white mb-5">Recently viewed</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {recentlyViewed.map((product) => (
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
        </section>
      )}

      {/* Customer Reviews & Ratings Showcase */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6">
        <CustomerReviewsSection
          heading="Customer Reviews & Ratings"
          reviews={allReviews}
          showProductBadge
          onSelectProductById={(productId) => {
            const match = products.find((p) => p.id === productId);
            if (match) onSelectProduct(match);
          }}
          onSubmitReview={(input) => {
            saveLocalReview({
              id: `rev-${Date.now()}`,
              productId: 'nx-esp32-devkit-v1',
              productName: 'NEXORA TECH Marketplace',
              userId: 'guest',
              userName: input.userName,
              rating: input.rating,
              title: input.title || undefined,
              comment: input.comment,
              verified: false,
              helpfulCount: 0,
              dateLabel: 'Just now',
            });
            setReviewTick((t) => t + 1);
          }}
        />
      </div>
    </div>
  );
}
