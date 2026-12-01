import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Truck, MessageSquare } from 'lucide-react';
import { ordersApi } from '../api/orders';
import { formatCurrency, formatDate } from '../utils/formatters';
import AppShell from '../components/layout/AppShell';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorBanner from '../components/common/ErrorBanner';

const STATUS_FILTERS = [
  { key: '', label: 'All' },
  { key: 'processing', label: 'Processing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

function orderStatusVariant(status) {
  if (status === 'delivered') return 'emerald';
  if (status === 'shipped' || status === 'out_for_delivery') return 'blue';
  if (status === 'cancelled' || status === 'returned') return 'slate';
  return 'amber';
}

export default function OrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await ordersApi.getOrders(statusFilter ? { status: statusFilter } : undefined);
      const list = res.data.orders || [];
      setOrders(list);
      if (list.length > 0 && (!selectedOrder || !list.some((o) => o.orderId === selectedOrder.orderId))) {
        setSelectedOrder(list[0]);
      } else if (list.length === 0) {
        setSelectedOrder(null);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your orders.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">My Orders</h1>
            <p className="text-[13px] text-slate-500">
              Track shipments, courier details, and payment status for your account
            </p>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key || 'all'}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors border ${
                statusFilter === f.key
                  ? 'border-brand-700 bg-brand-700 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4">
            <ErrorBanner message={error} onRetry={loadOrders} />
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No orders found"
            description="No orders match the selected filter on your account."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {/* Orders Table */}
            <div className="lg:col-span-2 panel overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5">Order ID</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Payment</th>
                      <th className="px-4 py-2.5 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13px]">
                    {orders.map((order) => {
                      const active = selectedOrder?.orderId === order.orderId;
                      return (
                        <tr
                          key={order.orderId}
                          onClick={() => setSelectedOrder(order)}
                          className={`cursor-pointer transition-colors ${
                            active ? 'bg-brand-50/60' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="px-4 py-3">
                            <p className="font-mono text-xs font-semibold text-slate-900">
                              {order.orderId}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                              {order.items?.[0]?.name || 'Order items'}
                              {order.items?.length > 1 ? ` +${order.items.length - 1} more` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={orderStatusVariant(order.status)}>
                              {order.status.replace(/_/g, ' ')}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600 capitalize">
                            {order.paymentStatus}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-slate-900">
                            {formatCurrency(order.total)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Selected Order Details */}
            {selectedOrder && (
              <div className="panel p-4 space-y-4">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="font-mono text-xs font-semibold text-slate-900">
                      {selectedOrder.orderId}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Placed {formatDate(new Date(selectedOrder.createdAt))}
                    </p>
                  </div>
                  <Badge variant={orderStatusVariant(selectedOrder.status)}>
                    {selectedOrder.status.replace(/_/g, ' ')}
                  </Badge>
                </div>

                {/* Tracking */}
                <div className="space-y-1.5 text-[12.5px]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Truck className="h-3.5 w-3.5 text-slate-400" />
                    <span>Shipment details</span>
                  </div>
                  <div className="rounded-md bg-slate-50 border border-slate-200 p-2.5 space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Courier</span>
                      <span className="font-medium text-slate-800">{selectedOrder.courier || 'Pending dispatch'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Tracking #</span>
                      <span className="font-mono text-slate-800">{selectedOrder.trackingNumber || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Est. delivery</span>
                      <span className="text-slate-800">
                        {selectedOrder.deliveredAt
                          ? `Delivered ${formatDate(new Date(selectedOrder.deliveredAt))}`
                          : selectedOrder.estimatedDelivery
                          ? formatDate(new Date(selectedOrder.estimatedDelivery))
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700">Items</p>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                    {(selectedOrder.items || []).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-800">{item.name}</p>
                          <p className="text-[11px] text-slate-400">Qty: {item.quantity}</p>
                        </div>
                        <span className="font-medium text-slate-800 flex-shrink-0">
                          {formatCurrency(item.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    navigate(`/chat?prompt=${encodeURIComponent(`Where is my order ${selectedOrder.orderId}?`)}`)
                  }
                  className="btn-secondary w-full"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Ask support about this order
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
