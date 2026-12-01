import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { adminApi } from '../api/admin';
import { formatDate } from '../utils/formatters';
import AppShell from '../components/layout/AppShell';
import StatsPanel from '../components/dashboard/StatsPanel';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorBanner from '../components/common/ErrorBanner';

export default function AdminPage() {
  const [stats, setStats] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [catalogMeta, setCatalogMeta] = useState({ products: 0, knowledge: 0 });
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = async () => {
    setIsLoading(true);
    setError('');
    try {
      const [statsRes, convRes, prodRes, knowRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getConversations(statusFilter ? { status: statusFilter } : undefined),
        adminApi.getProducts({ limit: 1 }),
        adminApi.getKnowledge(),
      ]);
      setStats(statsRes.data.stats || null);
      setConversations(convRes.data.conversations || []);
      setCatalogMeta({
        products: prodRes.data.total ?? 0,
        knowledge: knowRes.data.count ?? 0,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin overview.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">Admin Overview</h1>
            <p className="text-[13px] text-slate-500">
              Store-wide ticket metrics, conversation audit log, and knowledge base inventory
            </p>
          </div>
          <button type="button" onClick={loadAdminData} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadAdminData} />}

        {isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : (
          <>
            <StatsPanel stats={stats} />

            {/* Real Catalog & Knowledge Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="panel px-4 py-3">
                <p className="text-xs font-medium text-slate-500">Total tickets</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">{stats?.totalTickets ?? 0}</p>
              </div>
              <div className="panel px-4 py-3">
                <p className="text-xs font-medium text-slate-500">Catalog products</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">{catalogMeta.products}</p>
              </div>
              <div className="panel px-4 py-3">
                <p className="text-xs font-medium text-slate-500">Knowledge documents</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">{catalogMeta.knowledge}</p>
              </div>
            </div>

            {/* Conversation Audit Table */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900">Conversation Audit</h2>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="input-field py-1.5 text-xs w-40"
                  aria-label="Filter conversations"
                >
                  <option value="">All statuses</option>
                  <option value="active">Active</option>
                  <option value="escalated">Escalated</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <div className="panel overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-2.5">Session</th>
                        <th className="px-4 py-2.5">Customer</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Messages</th>
                        <th className="px-4 py-2.5">Ticket</th>
                        <th className="px-4 py-2.5">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[13px]">
                      {conversations.map((c) => (
                        <tr key={c._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono text-xs text-slate-800">
                            {c._id.slice(-8).toUpperCase()}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-medium text-slate-800">{c.userId?.name || 'User'}</p>
                            <p className="text-slate-400">{c.userId?.email || ''}</p>
                          </td>
                          <td className="px-4 py-3">
                            <Badge
                              variant={
                                c.status === 'escalated'
                                  ? 'amber'
                                  : c.status === 'resolved'
                                  ? 'emerald'
                                  : 'slate'
                              }
                            >
                              {c.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-600">
                            {c.metadata?.totalMessages ?? 0}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-slate-700">
                            {c.supportTicketId?.ticketId || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {c.updatedAt ? formatDate(new Date(c.updatedAt)) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
}
