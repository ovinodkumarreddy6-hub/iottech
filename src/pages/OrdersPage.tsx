import { useState } from 'react';
import { FileText, PackageCheck, Printer, Truck, X } from 'lucide-react';
import type { Order } from '../types';
import { GST_RATE, formatINR } from '../data/catalog';

interface Props {
  orders: Order[];
  isAuthenticated: boolean;
  onRequireAuth: () => void;
  onTrackOrder: (orderId: string) => void;
  onCancelOrder: (orderId: string) => Promise<void>;
  onShopNow: () => void;
}

const STATUS_LABELS: Record<Order['orderStatus'], { label: string; color: string }> = {
  order_placed: { label: 'Order Placed', color: 'text-[#2563EB]' },
  payment_confirmed: { label: 'Payment Confirmed', color: 'text-[#2563EB]' },
  confirmed: { label: 'Confirmed', color: 'text-[#2563EB]' },
  processing: { label: 'Processing', color: 'text-[#D97706]' },
  packed: { label: 'Packed', color: 'text-[#D97706]' },
  shipped: { label: 'Shipped', color: 'text-[#2563EB]' },
  out_for_delivery: { label: 'Out for Delivery', color: 'text-[#0891B2]' },
  delivered: { label: 'Delivered', color: 'text-[#16A34A]' },
  cancelled: { label: 'Cancelled', color: 'text-[#DC2626]' },
};

const CANCELLABLE_STATUSES: Order['orderStatus'][] = [
  'order_placed',
  'payment_confirmed',
  'confirmed',
  'processing',
];

export function OrdersPage({
  orders,
  isAuthenticated,
  onRequireAuth,
  onTrackOrder,
  onCancelOrder,
  onShopNow,
}: Props) {
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center">
        <PackageCheck className="w-10 h-10 text-[#64748B] mx-auto mb-4" aria-hidden="true" />
        <h1 className="font-display text-2xl font-bold text-[#071124] mb-2">
          Sign in to view your orders
        </h1>
        <p className="text-sm text-[#64748B] mb-6">
          Access your order history, downloadable GST tax invoices, cancellations, and 7-stage delivery updates synced with Firebase.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 no-print">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#071124] tracking-tight mb-1">
            Your orders &amp; GST invoices
          </h1>
          <p className="text-sm text-[#64748B]">
            Review past purchases, print 18% GST tax invoices, or cancel orders before packing completes.
          </p>
        </div>
        <button
          type="button"
          onClick={onShopNow}
          className="px-4 py-2 text-xs font-semibold text-[#071124] border border-[#CBD5E1] bg-white rounded-lg hover:bg-[#F8FAFC] whitespace-nowrap self-start"
        >
          Continue Shopping
        </button>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white border border-[#DCE4F0] rounded-xl p-12 text-center">
          <p className="text-base font-semibold text-[#071124] mb-1">No orders placed yet</p>
          <p className="text-sm text-[#64748B] mb-5">
            Once you place an order, you can track all 7 fulfillment stages and print GST invoices here.
          </p>
          <button
            type="button"
            onClick={onShopNow}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8]"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="space-y-5 no-print">
          {orders.map((order) => {
            const st = STATUS_LABELS[order.orderStatus] || STATUS_LABELS.order_placed;
            const canCancel = CANCELLABLE_STATUSES.includes(order.orderStatus);
            const isRefunded = order.orderStatus === 'cancelled' && order.paymentStatus === 'paid';
            return (
              <div key={order.orderId} className="bg-white border border-[#DCE4F0] rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#F1F5F9]">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-mono font-semibold text-[#071124]">{order.orderId}</span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span className={`font-semibold ${st.color}`}>{st.label}</span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    <span className="text-xs text-[#64748B]">
                      {order.paymentMethod.toUpperCase()} ({isRefunded ? 'refund initiated' : order.paymentStatus})
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#071124] tabular-nums">
                    {formatINR(order.total)}
                  </div>
                </div>

                <div className="py-4 space-y-2">
                  {order.items.map((item) => (
                    <div key={item.productId} className="flex justify-between text-sm text-[#334155]">
                      <span>
                        {item.name} <span className="text-[#64748B]">× {item.quantity}</span>
                      </span>
                      <span className="tabular-nums">{formatINR(item.unitPrice * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B] tabular-nums">
                    {order.invoiceNumber && (
                      <span>Invoice: <strong className="font-mono text-[#071124]">{order.invoiceNumber}</strong></span>
                    )}
                    {order.couponCode && (order.couponDiscount ?? 0) > 0 && (
                      <span className="text-[#16A34A]">
                        Coupon {order.couponCode}: −{formatINR(order.couponDiscount || 0)}
                      </span>
                    )}
                    <span>GST (18%): {formatINR(order.gstAmount ?? Math.round((order.total - order.deliveryCharge) * GST_RATE / (1 + GST_RATE)))}</span>
                    <span>Shipping: {order.deliveryCharge === 0 ? 'Free' : formatINR(order.deliveryCharge)}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#F1F5F9] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-[#64748B]">
                    Deliver to {order.shippingAddress.line1}, {order.shippingAddress.city} · Est. {order.estimatedDelivery}
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order.orderId)}
                        className="px-3.5 py-2 text-xs font-medium text-[#DC2626] border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] transition-colors whitespace-nowrap"
                      >
                        Cancel Order
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#071124] border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      GST Invoice
                    </button>
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.orderId)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#071124] rounded-lg hover:bg-[#2563EB] transition-colors whitespace-nowrap"
                    >
                      <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                      Track Delivery
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Printable GST Tax Invoice Modal */}
      {invoiceOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060D1F]/70 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Printable GST Tax Invoice"
        >
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-[#DCE4F0] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#060D1F] text-white no-print">
              <span className="text-sm font-semibold">GST Tax Invoice</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#060D1F] bg-[#06B6D4] rounded-lg hover:bg-[#22D3EE]"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(null)}
                  aria-label="Close invoice preview"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-white hover:bg-[#13213F]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-8 space-y-6 text-[#071124]">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#DCE4F0]">
                <div>
                  <h2 className="font-display text-2xl font-extrabold tracking-tight">
                    NEXORA <span className="text-[#0891B2]">TECH</span>
                  </h2>
                  <p className="text-xs text-[#64748B] mt-1">
                    AI &amp; IoT Electronics Components Marketplace
                  </p>
                  <p className="text-xs text-[#64748B]">
                    Bengaluru Fulfillment Hub, Karnataka 560102
                  </p>
                  <p className="font-mono text-xs text-[#334155] mt-1">
                    GSTIN: 29AABCN4821M1Z5 · HSN: 8542 / 8517
                  </p>
                </div>
                <div className="sm:text-right text-xs space-y-1">
                  <p className="font-bold uppercase tracking-wider text-[#2563EB]">Tax Invoice</p>
                  <p className="font-mono">
                    No: <strong>{invoiceOrder.invoiceNumber || `INV-${invoiceOrder.orderId}`}</strong>
                  </p>
                  <p className="font-mono">Order: {invoiceOrder.orderId}</p>
                  <p className="text-[#64748B]">Payment: {invoiceOrder.paymentMethod.toUpperCase()} ({invoiceOrder.paymentStatus})</p>
                  {invoiceOrder.transactionRef && (
                    <p className="font-mono text-[#64748B]">Ref: {invoiceOrder.transactionRef}</p>
                  )}
                </div>
              </div>

              <div className="text-xs">
                <p className="font-semibold text-[#64748B] uppercase mb-1">Bill To &amp; Ship To</p>
                <p className="font-semibold text-[#071124]">{invoiceOrder.customerName}</p>
                <p className="text-[#334155]">
                  {invoiceOrder.shippingAddress.line1}, {invoiceOrder.shippingAddress.city},{' '}
                  {invoiceOrder.shippingAddress.state} — {invoiceOrder.shippingAddress.postalCode}
                </p>
                {invoiceOrder.customerPhone && (
                  <p className="font-mono text-[#64748B] mt-0.5">{invoiceOrder.customerPhone}</p>
                )}
              </div>

              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-y border-[#DCE4F0] bg-[#F8FAFC] text-[#64748B]">
                    <th className="py-2.5 px-3 text-left font-medium">Component</th>
                    <th className="py-2.5 px-3 text-right font-medium">Qty</th>
                    <th className="py-2.5 px-3 text-right font-medium">Unit Price</th>
                    <th className="py-2.5 px-3 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {invoiceOrder.items.map((item) => (
                    <tr key={item.productId}>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[#071124]">{item.name}</div>
                        {item.modelNumber && (
                          <div className="font-mono text-[11px] text-[#64748B]">{item.modelNumber}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{item.quantity}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums">{formatINR(item.unitPrice)}</td>
                      <td className="py-2.5 px-3 text-right font-semibold tabular-nums">
                        {formatINR(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {(() => {
                const discounted = invoiceOrder.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
                const couponDisc = invoiceOrder.couponDiscount || 0;
                const taxable = Math.max(0, discounted - couponDisc);
                const gst = invoiceOrder.gstAmount ?? Math.round(taxable * GST_RATE);
                const halfGst = Math.round(gst / 2);
                return (
                  <div className="sm:ml-auto sm:w-72 space-y-1.5 text-xs pt-2 border-t border-[#DCE4F0]">
                    <div className="flex justify-between text-[#64748B]">
                      <span>Subtotal (MRP)</span>
                      <span className="tabular-nums">{formatINR(invoiceOrder.subtotal)}</span>
                    </div>
                    {invoiceOrder.discount > 0 && (
                      <div className="flex justify-between text-[#16A34A]">
                        <span>Marketplace Discount</span>
                        <span className="tabular-nums">−{formatINR(invoiceOrder.discount)}</span>
                      </div>
                    )}
                    {couponDisc > 0 && (
                      <div className="flex justify-between text-[#16A34A]">
                        <span>Coupon ({invoiceOrder.couponCode})</span>
                        <span className="tabular-nums">−{formatINR(couponDisc)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#334155] pt-1">
                      <span>Taxable Value</span>
                      <span className="tabular-nums">{formatINR(taxable)}</span>
                    </div>
                    <div className="flex justify-between text-[#64748B]">
                      <span>CGST (9%)</span>
                      <span className="tabular-nums">{formatINR(halfGst)}</span>
                    </div>
                    <div className="flex justify-between text-[#64748B]">
                      <span>SGST (9%)</span>
                      <span className="tabular-nums">{formatINR(gst - halfGst)}</span>
                    </div>
                    <div className="flex justify-between text-[#64748B]">
                      <span>Shipping</span>
                      <span className="tabular-nums">
                        {invoiceOrder.deliveryCharge === 0 ? 'Free' : formatINR(invoiceOrder.deliveryCharge)}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm font-bold text-[#071124] pt-2 border-t border-[#DCE4F0]">
                      <span>Grand Total</span>
                      <span className="tabular-nums">{formatINR(invoiceOrder.total)}</span>
                    </div>
                  </div>
                );
              })()}

              <p className="text-[11px] text-[#64748B] pt-4 border-t border-[#F1F5F9]">
                This is a computer-generated GST tax invoice for electronics hardware supplied by NEXORA TECH.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
