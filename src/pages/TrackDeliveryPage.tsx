import { useEffect, useState } from 'react';
import { Check, MapPin, Package, Search, Truck } from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import type { Delivery, LocalOrderSnapshot, Order } from '../types';
import { ORDER_STEPS, formatINR } from '../data/catalog';
import { OperationType, db, handleFirestoreError } from '../firebase';

interface Props {
  initialOrderId?: string;
  orders: Order[];
  localOrder?: LocalOrderSnapshot | null;
  onAdvanceLocalOrder?: () => void;
  isAuthenticated: boolean;
  onRequireAuth: () => void;
}

const FOUR_STEPS = [
  { key: 'confirmed', label: 'Order Confirmed', note: 'Payment / COD verified & order queued' },
  { key: 'packed', label: 'Packed', note: 'ESD-safe anti-static packaging completed' },
  { key: 'out_for_delivery', label: 'Out for Delivery', note: 'Courier en route to your pinned coordinates' },
  { key: 'delivered', label: 'Delivered', note: 'Handed over at drop-off destination' },
];

export function TrackDeliveryPage({
  initialOrderId = '',
  orders,
  localOrder = null,
  onAdvanceLocalOrder,
  isAuthenticated,
  onRequireAuth,
}: Props) {
  const [searchId, setSearchId] = useState(initialOrderId || orders[0]?.orderId || '');
  const [activeOrderId, setActiveOrderId] = useState(initialOrderId || orders[0]?.orderId || '');
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialOrderId) {
      setSearchId(initialOrderId);
      setActiveOrderId(initialOrderId);
    }
  }, [initialOrderId]);

  useEffect(() => {
    if (!isAuthenticated || !activeOrderId) {
      setDelivery(null);
      return;
    }

    setLoading(true);
    setError('');
    const cleanId = activeOrderId.trim();
    if (!/^[a-zA-Z0-9_-]{2,64}$/.test(cleanId)) {
      setLoading(false);
      setError('Enter a valid Order ID (letters, numbers, and hyphens only).');
      return;
    }

    const ref = doc(db, 'deliveries', cleanId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        setLoading(false);
        if (snap.exists()) {
          setDelivery(snap.data() as Delivery);
          setError('');
        } else {
          setDelivery(null);
          setError(`No cloud delivery record found for order ${cleanId}.`);
        }
      },
      (err) => {
        setLoading(false);
        setDelivery(null);
        setError('Unable to access this tracking record. Sign in with the account that placed the order.');
        try {
          handleFirestoreError(err, OperationType.GET, `deliveries/${cleanId}`);
        } catch {
          // logged
        }
      }
    );

    return unsub;
  }, [activeOrderId, isAuthenticated]);

  const normalizedStatus =
    delivery?.currentStatus === 'confirmed' ? 'payment_confirmed' : delivery?.currentStatus;

  const currentIdx = delivery
    ? delivery.currentStatus === 'cancelled'
      ? -1
      : ORDER_STEPS.findIndex((s) => s.key === normalizedStatus)
    : -1;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#071124] dark:text-white tracking-tight mb-2">
          Delivery &amp; Order Tracking
        </h1>
        <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
          Track your active campus/home delivery pin and live dispatch checkpoints.
        </p>
      </div>

      {/* Latest Placed Order — 4-Step Progress Tracker */}
      {localOrder && (
        <section className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F1F5F9] dark:border-[#172544]">
            <div>
              <p className="text-xs font-mono text-[#2563EB] dark:text-[#06B6D4] mb-1">
                ACTIVE ORDER · {localOrder.paymentMethod.toUpperCase()}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#071124] dark:text-white tabular-nums">
                {localOrder.orderId}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                Placed by <span className="font-semibold text-[#071124] dark:text-white">{localOrder.customerName}</span> · {localOrder.phone}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">Estimated Delivery</p>
              <p className="text-sm font-bold text-[#071124] dark:text-white">{localOrder.estimatedDelivery}</p>
              <p className="text-xs font-semibold text-[#2563EB] dark:text-[#06B6D4] tabular-nums mt-0.5">
                Total: {formatINR(localOrder.total)}
              </p>
            </div>
          </div>

          {/* 4-Step Horizontal Progress Tracker */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            {FOUR_STEPS.map((step, idx) => {
              const done = idx <= localOrder.currentStepIndex;
              const current = idx === localOrder.currentStepIndex;
              return (
                <div key={step.key} className="flex sm:flex-col items-start gap-3">
                  <div className="flex items-center w-full gap-2">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center border-2 shrink-0 ${
                        done
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-white dark:bg-[#0D1A33] border-[#CBD5E1] dark:border-[#1E3A5F] text-[#94A3B8]'
                      }`}
                    >
                      {done ? <Check className="w-4 h-4" /> : <span className="text-xs tabular-nums">{idx + 1}</span>}
                    </div>
                    {idx < FOUR_STEPS.length - 1 && (
                      <div
                        className={`hidden sm:block h-0.5 flex-1 ${
                          idx < localOrder.currentStepIndex ? 'bg-[#2563EB]' : 'bg-[#DCE4F0] dark:bg-[#1E3A5F]'
                        }`}
                      />
                    )}
                  </div>
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        current
                          ? 'text-[#2563EB] dark:text-[#06B6D4]'
                          : done
                          ? 'text-[#071124] dark:text-white'
                          : 'text-[#64748B] dark:text-[#94A3B8]'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5 leading-snug">{step.note}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#F1F5F9] dark:border-[#172544] text-xs">
            <div className="flex gap-2.5">
              <MapPin className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#071124] dark:text-white">Pinned Delivery Destination</p>
                <p className="text-[#475569] dark:text-[#CBD5E1] mt-0.5">{localOrder.addressText}</p>
                {localOrder.coordinates && (
                  <p className="font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums mt-1">
                    {localOrder.coordinates.lat.toFixed(6)}, {localOrder.coordinates.lng.toFixed(6)}
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-2.5">
              <Package className="w-4 h-4 text-[#06B6D4] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#071124] dark:text-white">
                  {localOrder.items.reduce((s, i) => s + i.quantity, 0)} Item(s) ·{' '}
                  {localOrder.deliverySpeed === 'express'
                    ? 'Express Campus (1–2 days)'
                    : localOrder.deliverySpeed === 'pickup'
                    ? 'Self-Pickup'
                    : 'Standard (3–5 days)'}
                </p>
                <p className="text-[#475569] dark:text-[#CBD5E1] mt-0.5 line-clamp-2">
                  {localOrder.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>
              </div>
            </div>
          </div>

          {onAdvanceLocalOrder && localOrder.currentStepIndex < 3 && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onAdvanceLocalOrder}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#DCE4F0] dark:border-[#1E3A5F] text-[#071124] dark:text-white hover:border-[#2563EB] transition-colors"
              >
                <Truck className="w-3.5 h-3.5 text-[#06B6D4]" />
                Simulate Next Checkpoint
              </button>
            </div>
          )}
        </section>
      )}

      {/* Cloud Order Lookup */}
      <section className="space-y-5">
        <h2 className="font-display text-lg font-bold text-[#071124] dark:text-white">
          Lookup Cloud Order ID
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!isAuthenticated) {
              onRequireAuth();
              return;
            }
            setActiveOrderId(searchId.trim());
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Enter Order ID (e.g. NEX-123456)"
              className="w-full pl-10 pr-4 py-2.5 text-sm font-mono border border-[#CBD5E1] dark:border-[#1E3A5F] rounded-lg bg-white dark:bg-[#0D1A33] text-[#071124] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            Track Order
          </button>
        </form>

        {isAuthenticated && orders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">Recent:</span>
            {orders.slice(0, 4).map((o) => (
              <button
                key={o.orderId}
                type="button"
                onClick={() => {
                  setSearchId(o.orderId);
                  setActiveOrderId(o.orderId);
                }}
                className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors ${
                  activeOrderId === o.orderId
                    ? 'bg-[#071124] text-white border-[#071124]'
                    : 'bg-white dark:bg-[#0B152B] text-[#334155] dark:text-[#CBD5E1] border-[#DCE4F0] dark:border-[#1E3A5F] hover:border-[#2563EB]'
                }`}
              >
                {o.orderId}
              </button>
            ))}
          </div>
        )}

        {!isAuthenticated ? (
          !localOrder && (
            <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-xl p-10 text-center">
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] mb-4">
                Sign in to retrieve synced cloud delivery timelines or place an order from the Delivery page.
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-5 py-2.5 text-xs font-semibold text-white bg-[#071124] dark:bg-[#06B6D4] dark:text-[#060D1F] rounded-lg hover:bg-[#2563EB]"
              >
                Sign In
              </button>
            </div>
          )
        ) : loading ? (
          <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-xl p-8 text-sm text-[#64748B]">
            Loading live tracking status...
          </div>
        ) : error ? (
          <div className="bg-[#FEF2F2] dark:bg-[#2B161B] border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl p-5 text-sm text-[#991B1B] dark:text-[#FCA5A5]">
            {error}
          </div>
        ) : delivery ? (
          <div className="bg-white dark:bg-[#0B152B] border border-[#DCE4F0] dark:border-[#172544] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-5 pb-6 border-b border-[#F1F5F9] dark:border-[#172544]">
              <div>
                <p className="text-xs text-[#64748B] mb-1">Order ID</p>
                <p className="font-mono text-sm font-semibold text-[#071124] dark:text-white">{delivery.orderId}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B] mb-1">Carrier</p>
                <p className="text-sm font-semibold text-[#071124] dark:text-white">{delivery.carrier}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B] mb-1">Current Location</p>
                <p className="text-sm font-semibold text-[#071124] dark:text-white">{delivery.currentLocation}</p>
              </div>
              <div>
                <p className="text-xs text-[#64748B] mb-1">Estimated Delivery</p>
                <p className="text-sm font-semibold text-[#071124] dark:text-white">{delivery.estimatedDelivery}</p>
              </div>
            </div>
            <ol className="relative space-y-5">
              {ORDER_STEPS.map((step, idx) => {
                const completed = idx <= currentIdx;
                const event = delivery.events.find(
                  (e) =>
                    e.status === step.key ||
                    (step.key === 'payment_confirmed' && e.status === 'confirmed')
                );
                return (
                  <li key={step.key} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center border-2 shrink-0 ${
                          completed
                            ? 'bg-[#2563EB] border-[#2563EB] text-white'
                            : 'bg-white dark:bg-[#0D1A33] border-[#CBD5E1] dark:border-[#1E3A5F] text-[#94A3B8]'
                        }`}
                      >
                        {completed ? <Check className="w-3.5 h-3.5" /> : <span className="text-[11px] tabular-nums">{idx + 1}</span>}
                      </div>
                      {idx < ORDER_STEPS.length - 1 && (
                        <div className={`w-0.5 flex-1 min-h-[24px] mt-1 ${idx < currentIdx ? 'bg-[#2563EB]' : 'bg-[#DCE4F0] dark:bg-[#1E3A5F]'}`} />
                      )}
                    </div>
                    <div className="pb-1">
                      <p className={`text-sm font-semibold ${completed ? 'text-[#071124] dark:text-white' : 'text-[#64748B]'}`}>
                        {step.label}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                        {event ? `${event.note} · ${event.location}` : step.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : null}
      </section>
    </div>
  );
}
