import { useEffect, useState } from 'react';
import { Ticket } from 'lucide-react';
import { ticketApi } from '../api/tickets';
import { formatDate } from '../utils/formatters';
import AppShell from '../components/layout/AppShell';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ErrorBanner from '../components/common/ErrorBanner';

function statusVariant(status) {
  if (status === 'resolved') return 'emerald';
  if (status === 'in_progress') return 'blue';
  if (status === 'waiting_customer') return 'amber';
  if (status === 'closed') return 'slate';
  return 'blue';
}

function priorityVariant(priority) {
  if (priority === 'urgent') return 'rose';
  if (priority === 'high') return 'amber';
  return 'slate';
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTickets = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await ticketApi.getMyTickets();
      const list = res.data.tickets || [];
      setTickets(list);
      if (list.length > 0) setSelected(list[0]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your support tickets.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">My Support Tickets</h1>
          <p className="text-[13px] text-slate-500">
            Escalated requests and resolution status for your account
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <ErrorBanner message={error} onRetry={loadTickets} />
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : tickets.length === 0 ? (
          <EmptyState
            icon={Ticket}
            title="No support tickets"
            description="When a chat issue is escalated to human support, your ticket will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div className="lg:col-span-2 panel overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-2.5">Ticket</th>
                      <th className="px-4 py-2.5">Priority</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[13px]">
                    {tickets.map((t) => (
                      <tr
                        key={t._id}
                        onClick={() => setSelected(t)}
                        className={`cursor-pointer transition-colors ${
                          selected?._id === t._id ? 'bg-brand-50/60' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <p className="font-mono text-xs font-semibold text-slate-900">{t.ticketId}</p>
                          <p className="text-[11px] text-slate-500 truncate max-w-[260px]">
                            {t.escalationReason}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={priorityVariant(t.priority)}>{t.priority}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={statusVariant(t.status)}>
                            {t.status.replace(/_/g, ' ')}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDate(new Date(t.createdAt))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {selected && (
              <div className="panel p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="font-mono text-xs font-semibold text-slate-900">
                    {selected.ticketId}
                  </span>
                  <Badge variant={statusVariant(selected.status)}>
                    {selected.status.replace(/_/g, ' ')}
                  </Badge>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Category
                  </p>
                  <p className="text-xs text-slate-800 capitalize mt-0.5">
                    {selected.escalationCategory?.replace(/_/g, ' ')}
                  </p>
                </div>

                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Reason
                  </p>
                  <p className="text-xs text-slate-700 mt-0.5">{selected.escalationReason}</p>
                </div>

                {selected.resolution && (
                  <div className="rounded-md border border-emerald-200 bg-emerald-50 p-2.5">
                    <p className="text-[11px] font-semibold text-emerald-800">Resolution</p>
                    <p className="text-xs text-emerald-700 mt-0.5">{selected.resolution}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
