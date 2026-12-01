import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { ticketApi } from '../api/tickets';
import { adminApi } from '../api/admin';
import AppShell from '../components/layout/AppShell';
import TicketList from '../components/dashboard/TicketList';
import StatsPanel from '../components/dashboard/StatsPanel';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorBanner from '../components/common/ErrorBanner';

const STATUS_TABS = [
  { key: '', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'waiting_customer', label: 'Waiting' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'closed', label: 'Closed' },
];

export default function DashboardPage() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const loadDashboard = async () => {
    setIsLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;

      const [ticketRes, statsRes] = await Promise.all([
        ticketApi.getAllTickets(params),
        adminApi.getStats(),
      ]);
      setTickets(ticketRes.data.tickets || []);
      setStats(statsRes.data.stats || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load support queue.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, priorityFilter]);

  const filteredTickets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return tickets;
    return tickets.filter(
      (t) =>
        t.ticketId?.toLowerCase().includes(q) ||
        t.escalationReason?.toLowerCase().includes(q) ||
        t.userId?.email?.toLowerCase().includes(q) ||
        t.userId?.name?.toLowerCase().includes(q)
    );
  }, [tickets, searchTerm]);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">Ticket Queue</h1>
            <p className="text-[13px] text-slate-500">
              Escalated customer conversations awaiting or receiving human support
            </p>
          </div>
          <button type="button" onClick={loadDashboard} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {stats && <StatsPanel stats={stats} />}

        {/* Filter & Search Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((s) => (
              <button
                key={s.key || 'all'}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors border ${
                  statusFilter === s.key
                    ? 'border-brand-700 bg-brand-700 text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search ticket or customer..."
                className="input-field pl-8 py-1.5 text-xs w-52"
              />
            </div>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="input-field py-1.5 text-xs w-32"
              aria-label="Filter by priority"
            >
              <option value="">All priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadDashboard} />}

        {isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : (
          <TicketList tickets={filteredTickets} />
        )}
      </div>
    </AppShell>
  );
}
