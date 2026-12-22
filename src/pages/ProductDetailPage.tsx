import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, GitCompare, Heart, Minus, Plus, Star } from 'lucide-react';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import type { Product, Review } from '../types';
import { formatINR } from '../data/catalog';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { ProductMedia } from '../components/ProductMedia';
import { ProductCard } from '../components/ProductCard';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { mergeReviews, saveLocalReview, type EnhancedReview } from '../data/reviews';

interface Props {
  product: Product;
  allProducts: Product[];
  wishlisted: boolean;
  compared: boolean;
  onBack: () => void;
  onSelectProduct: (p: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onToggleWishlist: (id: string) => void;
  onToggleCompare: (id: string) => void;
  currentUserId: string | null;
  currentUserName: string | null;
  onRequireAuth: () => void;
}

type DetailTab = 'specs' | 'pinout' | 'arduino' | 'esp32' | 'faqs';

export function ProductDetailPage({
  product,
  allProducts,
  wishlisted,
  compared,
  onBack,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onToggleCompare,
  currentUserId,
  currentUserName,
  onRequireAuth,
}: Props) {
  const gallery = product.gallery && product.gallery.length > 0 ? product.gallery : [product.imageUrl];
  const [activeImage, setActiveImage] = useState(gallery[0] || '');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('specs');
  const [copiedKey, setCopiedKey] = useState('');
  const [cloudReviews, setCloudReviews] = useState<EnhancedReview[]>([]);
  const [localTick, setLocalTick] = useState(0);

  const effectivePrice =
    product.discountPrice && product.discountPrice < product.price
      ? product.discountPrice
      : product.price;
  const savings = product.price - effectivePrice;

  const related = allProducts
    .filter((p) => p.id !== product.id && (p.category === product.category || p.featured))
    .slice(0, 3);

  useEffect(() => {
    setActiveImage((product.gallery && product.gallery[0]) || product.imageUrl || '');
    setQuantity(1);
    setActiveTab('specs');
    const loadReviews = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'reviews'), where('productId', '==', product.id), limit(25)));
        const mapped: EnhancedReview[] = snap.docs.map((d) => {
          const data = d.data() as Review;
          return {
            id: data.id,
            productId: data.productId,
            productName: product.name,
            userId: data.userId,
            userName: data.userName,
            rating: data.rating,
            comment: data.comment,
            verified: true,
            helpfulCount: 0,
            dateLabel: 'Verified Cloud Review',
          };
        });
        setCloudReviews(mapped);
      } catch {
        // graceful fallback to local + seeded reviews
      }
    };
    loadReviews();
  }, [product.id, product.name, product.gallery, product.imageUrl]);

  const reviews = mergeReviews(product.id, cloudReviews);
  void localTick;

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handleDatasheetDownload = () => {
    const content = [
      `NEXORA TECH — Technical Brief`,
      `Product: ${product.name}`,
      `Model: ${product.modelNumber || product.id}`,
      `Category: ${product.category}`,
      `Operating Voltage: ${product.operatingVoltage || 'N/A'}`,
      `Current Consumption: ${product.currentConsumption || 'N/A'}`,
      `Protocols: ${product.protocols || 'N/A'}`,
      `Interface: ${product.interfaceDetails || 'N/A'}`,
      `Compatible Boards: ${(product.compatibleBoards || []).join(', ')}`,
      ``,
      `Pinout:`,
      product.pinoutSummary || 'Standard header pinout.',
      ``,
      `Description:`,
      product.description,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(product.modelNumber || product.id).toLowerCase()}-datasheet.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitReview = async (input: {
    rating: number;
    userName: string;
    title: string;
    comment: string;
  }) => {
    const id = `rev-${Date.now()}`;
    const localRecord: EnhancedReview = {
      id,
      productId: product.id,
      productName: product.name,
      userId: currentUserId || 'guest',
      userName: input.userName,
      rating: input.rating,
      title: input.title || undefined,
      comment: input.comment,
      verified: Boolean(currentUserId),
      helpfulCount: 0,
      dateLabel: 'Just now',
    };

    // Always persist locally so the review appears immediately
    saveLocalReview(localRecord);
    setLocalTick((t) => t + 1);

    // Best-effort sync to Firestore when signed in
    if (currentUserId) {
      try {
        await setDoc(doc(db, 'reviews', id), {
          id,
          productId: product.id,
          userId: currentUserId,
          userName: input.userName.slice(0, 100),
          rating: input.rating,
          comment: input.comment.slice(0, 600),
          createdAt: serverTimestamp(),
        });
        setCloudReviews((prev) => [localRecord, ...prev]);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.CREATE, 'reviews');
        } catch {
          // keep local review published smoothly
        }
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      <div>
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-medium text-[#64748B] hover:text-[#071124] mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to catalog
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#EDF2F7] border border-[#DCE4F0]">
              <ProductMedia product={{ ...product, imageUrl: activeImage }} />
            </div>
            {gallery.length > 1 && (
              <div className="flex items-center gap-3">
                {gallery.map((img, i) => (
                  <button
                    key={img || i}
                    type="button"
                    onClick={() => setActiveImage(img)}
                    className={`w-24 aspect-[4/3] rounded-lg overflow-hidden border-2 ${activeImage === img ? 'border-[#2563EB]' : 'border-transparent'}`}
                  >
                    <ProductMedia product={{ ...product, imageUrl: img }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Contiguous Purchase Module */}
          <div className="lg:col-span-6 bg-white border border-[#DCE4F0] rounded-2xl p-6 sm:p-8 lg:sticky lg:top-24">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mb-2">
              <span className="font-mono font-semibold text-[#2563EB]">{product.modelNumber || product.id}</span>
              <span aria-hidden="true">·</span>
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span className={product.stock > 0 ? 'text-[#16A34A] font-medium' : 'text-[#DC2626] font-medium'}>
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#071124] tracking-tight mb-2">
              {product.name}
            </h1>

            <div className="flex items-center gap-1.5 text-sm text-[#475569] dark:text-[#CBD5E1] mb-4 tabular-nums">
              <Star className="w-4 h-4 fill-[#F59E0B] text-[#F59E0B]" />
              <span className="font-semibold text-[#071124] dark:text-white">
                {(reviews.length > 0
                  ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
                  : product.rating ?? 4.8
                ).toFixed(1)}
              </span>
              <span className="text-[#64748B] dark:text-[#94A3B8]">
                ({Math.max(reviews.length, (product.reviewCount ?? 0) + cloudReviews.length)} ratings)
              </span>
            </div>

            <div className="flex items-baseline gap-3 pb-4 mb-4 border-b border-[#F1F5F9]">
              <span className="font-display text-3xl font-bold text-[#071124] tabular-nums">{formatINR(effectivePrice)}</span>
              {savings > 0 && (
                <>
                  <span className="text-sm text-[#94A3B8] line-through tabular-nums">{formatINR(product.price)}</span>
                  <span className="text-xs font-semibold text-[#16A34A]">Save {formatINR(savings)}</span>
                </>
              )}
              <span className="text-[11px] text-[#64748B] ml-auto">+ 18% GST invoice</span>
            </div>

            <p className="text-sm text-[#475569] leading-relaxed mb-5">{product.description}</p>

            {/* Quick Electrical Specs */}
            <dl className="grid grid-cols-2 gap-3 text-xs p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] mb-6">
              <div>
                <dt className="text-[#64748B]">Operating Voltage</dt>
                <dd className="font-semibold text-[#071124] mt-0.5">{product.operatingVoltage || '3.3V / 5V'}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Current Draw</dt>
                <dd className="font-semibold text-[#071124] mt-0.5">{product.currentConsumption || 'Standard'}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Protocols</dt>
                <dd className="font-semibold text-[#071124] mt-0.5">{product.protocols || 'Digital / I2C'}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">Interface</dt>
                <dd className="font-semibold text-[#071124] mt-0.5">{product.interfaceDetails || 'Header Pins'}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="inline-flex items-center border border-[#CBD5E1] rounded-lg">
                <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="w-10 h-11 inline-flex items-center justify-center hover:bg-[#F8FAFC]"><Minus className="w-4 h-4" /></button>
                <span className="w-9 text-center text-sm font-semibold tabular-nums">{quantity}</span>
                <button type="button" onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))} className="w-10 h-11 inline-flex items-center justify-center hover:bg-[#F8FAFC]"><Plus className="w-4 h-4" /></button>
              </div>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => onAddToCart(product, quantity)}
                className="flex-1 h-11 text-sm font-semibold text-white bg-[#071124] rounded-lg hover:bg-[#2563EB] disabled:opacity-45"
              >
                Add to Cart
              </button>
              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => onBuyNow(product, quantity)}
                className="flex-1 h-11 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] disabled:opacity-45"
              >
                Buy Now
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#F1F5F9] text-xs font-medium">
              <button type="button" onClick={() => onToggleWishlist(product.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${wishlisted ? 'border-[#FECACA] text-[#DC2626] bg-[#FEF2F2]' : 'border-[#DCE4F0] text-[#475569] hover:text-[#DC2626]'}`}>
                <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                {wishlisted ? 'Saved' : 'Wishlist'}
              </button>
              <button type="button" onClick={() => onToggleCompare(product.id)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border ${compared ? 'border-[#071124] bg-[#071124] text-[#06B6D4]' : 'border-[#DCE4F0] text-[#475569] hover:text-[#2563EB]'}`}>
                <GitCompare className="w-3.5 h-3.5" />
                {compared ? 'Comparing' : 'Compare'}
              </button>
              <button type="button" onClick={handleDatasheetDownload} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4F0] text-[#475569] hover:text-[#071124] ml-auto">
                <Download className="w-3.5 h-3.5" />
                Download Datasheet
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Technical Workbench Tabs */}
      <section className="bg-white border border-[#DCE4F0] rounded-2xl overflow-hidden">
        <div className="flex flex-wrap border-b border-[#DCE4F0] bg-[#F8FAFC] px-4 pt-3 gap-1">
          {[
            { id: 'specs', label: 'Technical Specifications' },
            { id: 'pinout', label: 'Pinout & Compatibility' },
            { id: 'arduino', label: 'Arduino IDE Code' },
            { id: 'esp32', label: 'ESP32 Code' },
            { id: 'faqs', label: 'FAQs' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as DetailTab)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
                activeTab === t.id
                  ? 'border-[#2563EB] text-[#071124] bg-white'
                  : 'border-transparent text-[#64748B] hover:text-[#071124]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'specs' && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 divide-y divide-[#F1F5F9] text-sm">
              {(product.specs || []).map((s) => (
                <div key={s.label} className="flex justify-between gap-4 py-3">
                  <dt className="text-[#64748B]">{s.label}</dt>
                  <dd className="font-medium text-[#071124] text-right">{s.value}</dd>
                </div>
              ))}
              {product.compatibleBoards && (
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-[#64748B]">Compatible Boards</dt>
                  <dd className="font-medium text-[#071124] text-right">{product.compatibleBoards.join(', ')}</dd>
                </div>
              )}
            </dl>
          )}

          {activeTab === 'pinout' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#060D1F] text-[#E2E8F0] font-mono text-xs leading-relaxed">
                {product.pinoutSummary || 'Standard header pinout: verify VCC (3.3V vs 5V) and share a common GND rail with your controller before powering up.'}
              </div>
              <p className="text-xs text-[#64748B]">
                Compatible ecosystems: {(product.compatibleBoards || ['Arduino', 'ESP32', 'ESP8266']).join(' · ')}
              </p>
            </div>
          )}

          {(activeTab === 'arduino' || activeTab === 'esp32') && (
            <div className="relative">
              <button
                type="button"
                onClick={() => handleCopy(activeTab, (activeTab === 'arduino' ? product.arduinoCode : product.esp32Code) || '// Sample available via AI Engineer assistant')}
                className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-[#E2E8F0] bg-[#1E293B] rounded-md hover:bg-[#334155]"
              >
                {copiedKey === activeTab ? <Check className="w-3 h-3 text-[#22D3EE]" /> : <Copy className="w-3 h-3" />}
                {copiedKey === activeTab ? 'Copied' : 'Copy'}
              </button>
              <pre className="bg-[#060D1F] text-[#CBD5E1] font-mono text-xs rounded-xl p-5 overflow-x-auto leading-relaxed">
                {(activeTab === 'arduino' ? product.arduinoCode : product.esp32Code) ||
                  `// Ask the NEXORA TECH AI Engineer drawer for a tailored ${activeTab.toUpperCase()} sketch for ${product.name}.`}
              </pre>
            </div>
          )}

          {activeTab === 'faqs' && (
            <div className="space-y-4">
              {(product.faqs && product.faqs.length > 0
                ? product.faqs
                : [
                    { question: 'Does this include a GST invoice?', answer: 'Yes, every order automatically generates a printable 18% GST tax invoice inside your Orders page.' },
                    { question: 'Is technical wiring help included?', answer: 'Yes, click the AI Engineer assistant at bottom right for tailored wiring diagrams, compatibility checks, and firmware.' },
                  ]
              ).map((faq, idx) => (
                <div key={idx} className="pb-3 border-b border-[#F1F5F9] last:border-0">
                  <p className="text-sm font-semibold text-[#071124] mb-1">{faq.question}</p>
                  <p className="text-xs text-[#475569] leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Related Components */}
      {related.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-bold text-[#071124] mb-5">Related components</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} onAddToCart={(prod) => onAddToCart(prod, 1)} />
            ))}
          </div>
        </section>
      )}

      {/* Customer Reviews & Ratings */}
      <div className="pt-8 border-t border-[#DCE4F0] dark:border-[#172544]">
        <CustomerReviewsSection
          heading="Customer Reviews & Ratings"
          productName={product.name}
          reviews={reviews}
          defaultUserName={currentUserName}
          onSubmitReview={handleSubmitReview}
        />
        {!currentUserId && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <span>Reviews save instantly on this device. Sign in to also sync your review across devices.</span>
            <button
              type="button"
              onClick={onRequireAuth}
              className="font-semibold text-[#2563EB] dark:text-[#06B6D4] hover:underline"
            >
              Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
