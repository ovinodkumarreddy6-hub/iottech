import { useMemo, useState } from 'react';
import { CheckCircle2, Star, ThumbsUp } from 'lucide-react';
import type { EnhancedReview } from '../data/reviews';
import { loadHelpfulIds, toggleHelpfulId } from '../data/reviews';

interface Props {
  heading?: string;
  reviews: EnhancedReview[];
  defaultUserName?: string | null;
  productName?: string;
  onSubmitReview?: (payload: { rating: number; userName: string; title: string; comment: string }) => Promise<void> | void;
  showProductBadge?: boolean;
  onSelectProductById?: (productId: string) => void;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

function StarRow({ value, size = 'sm' }: { value: number; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5';
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${cls} ${
            n <= Math.round(value)
              ? 'fill-[#F59E0B] text-[#F59E0B]'
              : 'text-[#CBD5E1] dark:text-[#334155]'
          }`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

export function CustomerReviewsSection({
  heading = 'Customer Reviews & Ratings',
  reviews,
  defaultUserName = '',
  productName,
  onSubmitReview,
  showProductBadge = false,
  onSelectProductById,
}: Props) {
  const [filterStar, setFilterStar] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'newest' | 'highest' | 'lowest'>('newest');
  const [helpfulIds, setHelpfulIds] = useState<string[]>(() => loadHelpfulIds());

  // Form state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [userName, setUserName] = useState(defaultUserName || '');
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    return reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  }, [reviews]);

  const breakdown = useMemo(() => {
    return [5, 4, 3, 2, 1].map((star) => {
      const count = reviews.filter((r) => Math.round(r.rating) === star).length;
      const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
      return { star, count, pct };
    });
  }, [reviews]);

  const visibleReviews = useMemo(() => {
    const filtered = filterStar ? reviews.filter((r) => Math.round(r.rating) === filterStar) : reviews;
    const copy = [...filtered];
    if (sortBy === 'highest') copy.sort((a, b) => b.rating - a.rating);
    else if (sortBy === 'lowest') copy.sort((a, b) => a.rating - b.rating);
    return copy;
  }, [reviews, filterStar, sortBy]);

  const handleToggleHelpful = (id: string) => {
    setHelpfulIds(toggleHelpfulId(id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitReview) return;
    setError('');
    setSuccess('');

    if (!comment.trim()) {
      setError('Please write a short comment about your experience.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitReview({
        rating,
        userName: userName.trim() || defaultUserName || 'Engineering Student',
        title: title.trim(),
        comment: comment.trim().slice(0, 600),
      });
      setTitle('');
      setComment('');
      setRating(5);
      setSuccess('Thank you! Your review has been published.');
      window.setTimeout(() => setSuccess(''), 3500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit review right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeStar = hoverRating ?? rating;

  return (
    <section className="space-y-8" aria-label={heading}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#071124] dark:text-white tracking-tight">
            {heading}
          </h2>
          {productName && (
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
              Verified feedback from students and makers using {productName}
            </p>
          )}
        </div>
        {reviews.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="review-sort" className="text-[#64748B] dark:text-[#94A3B8]">
              Sort:
            </label>
            <select
              id="review-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'highest' | 'lowest')}
              className="px-2.5 py-1.5 rounded-lg border border-[#DCE4F0] dark:border-[#1E3A5F] bg-white dark:bg-[#0B152B] text-[#071124] dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="newest">Most Recent</option>
              <option value="highest">Highest Rated</option>
              <option value="lowest">Lowest Rated</option>
            </select>
          </div>
        )}
      </div>

      {/* Overview & Breakdown + Write a Review */}
      <div className={`grid grid-cols-1 ${onSubmitReview ? 'lg:grid-cols-12' : ''} gap-6 items-start`}>
        {/* Rating Summary Card */}
        <div
          className={`${onSubmitReview ? 'lg:col-span-5' : ''} bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-5`}
        >
          <div className="flex items-center gap-5">
            <div className="text-center shrink-0">
              <p className="font-display text-4xl font-extrabold text-[#071124] dark:text-white tabular-nums leading-none">
                {reviews.length > 0 ? avgRating.toFixed(1) : '—'}
              </p>
              <div className="mt-2">
                <StarRow value={avgRating} />
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1 tabular-nums">
                {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
              </p>
            </div>

            <div className="flex-1 space-y-2">
              {breakdown.map((row) => {
                const selected = filterStar === row.star;
                return (
                  <button
                    key={row.star}
                    type="button"
                    onClick={() => setFilterStar(selected ? null : row.star)}
                    className={`w-full flex items-center gap-2 text-xs rounded px-1 py-0.5 transition-colors ${
                      selected
                        ? 'bg-[#EFF6FF] dark:bg-[#0F2540]'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#0D1A33]'
                    }`}
                  >
                    <span className="w-7 text-left font-medium text-[#334155] dark:text-[#CBD5E1] tabular-nums">
                      {row.star}★
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E293B] overflow-hidden">
                      <div
                        className="h-full bg-[#F59E0B] rounded-full transition-all"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {row.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {filterStar !== null && (
            <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] dark:border-[#172544] text-xs">
              <span className="text-[#475569] dark:text-[#CBD5E1]">
                Showing {filterStar}-star reviews only
              </span>
              <button
                type="button"
                onClick={() => setFilterStar(null)}
                className="font-semibold text-[#2563EB] dark:text-[#06B6D4] hover:underline"
              >
                Clear filter
              </button>
            </div>
          )}
        </div>

        {/* Write a Review Form */}
        {onSubmitReview && (
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#071124] dark:text-white">
              Rate &amp; Write a Review
            </h3>

            {/* Interactive Star Picker */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1" role="radiogroup" aria-label="Select star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} star${star > 1 ? 's' : ''}`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    onClick={() => setRating(star)}
                    className="p-0.5 focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        star <= activeStar
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'text-[#CBD5E1] dark:text-[#334155]'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-xs font-semibold text-[#D97706] dark:text-[#FBBF24]">
                {activeStar}/5 · {RATING_LABELS[activeStar]}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Your name (e.g. Aarav)"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Short headline (optional)"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <textarea
              rows={3}
              required
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share build quality, accuracy, wiring notes, or delivery speed..."
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#CBD5E1] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />

            {error && (
              <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#2B161B] border border-[#FECACA] dark:border-[#7F1D1D] rounded-lg px-3 py-2">
                {error}
              </p>
            )}
            {success && (
              <p className="text-xs text-[#166534] dark:text-[#86EFAC] bg-[#F0FDF4] dark:bg-[#052E16] border border-[#BBF7D0] dark:border-[#166534] rounded-lg px-3 py-2">
                {success}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit Review'}
            </button>
          </form>
        )}
      </div>

      {/* Review List */}
      {visibleReviews.length === 0 ? (
        <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-xl p-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
          {filterStar
            ? `No ${filterStar}-star reviews yet. Clear the filter to see all feedback.`
            : 'No customer reviews yet. Be the first to rate this component!'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleReviews.map((review) => {
            const markedHelpful = helpfulIds.includes(review.id);
            const helpfulDisplay = (review.helpfulCount ?? 0) + (markedHelpful ? 1 : 0);
            const initials = review.userName
              .split(/\s+/)
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <article
                key={review.id}
                className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-xl p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#071124] dark:bg-[#13213F] text-[#06B6D4] flex items-center justify-center text-xs font-bold shrink-0">
                      {initials || 'NX'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-[#071124] dark:text-white truncate">
                          {review.userName}
                        </span>
                        {review.verified && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            Verified
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">{review.dateLabel}</p>
                    </div>
                  </div>
                  <StarRow value={review.rating} />
                </div>

                {showProductBadge && review.productName && (
                  <button
                    type="button"
                    onClick={() => onSelectProductById?.(review.productId)}
                    className="self-start text-left text-[11px] font-mono text-[#2563EB] dark:text-[#06B6D4] hover:underline truncate max-w-full"
                  >
                    {review.productName}
                  </button>
                )}

                {review.title && (
                  <h4 className="text-sm font-semibold text-[#071124] dark:text-white leading-snug">
                    {review.title}
                  </h4>
                )}

                <p className="text-sm text-[#475569] dark:text-[#CBD5E1] leading-relaxed flex-1">
                  {review.comment}
                </p>

                <div className="pt-2 border-t border-[#F1F5F9] dark:border-[#172544] flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => handleToggleHelpful(review.id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-colors ${
                      markedHelpful
                        ? 'bg-[#EFF6FF] dark:bg-[#0F2540] text-[#2563EB] dark:text-[#06B6D4] font-semibold'
                        : 'text-[#64748B] dark:text-[#94A3B8] hover:text-[#071124] dark:hover:text-white'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" aria-hidden="true" />
                    Helpful ({helpfulDisplay})
                  </button>
                  <span className="font-mono text-[11px] text-[#94A3B8] tabular-nums">
                    {review.rating.toFixed(1)} / 5.0
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
