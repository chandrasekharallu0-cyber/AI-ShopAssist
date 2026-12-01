import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import Badge from '../common/Badge';
import EmptyState from '../common/EmptyState';
import { formatDate } from '../../utils/formatters';

function priorityVariant(priority) {
  return { urgent: 'rose', high: 'amber', medium: 'slate', low: 'slate' }[priority] || 'slate';
}

function statusVariant(status) {
  return (
    {
      open: 'blue',
      in_progress: 'blue',
      waiting_customer: 'amber',
      resolved: 'emerald',
      closed: 'slate',
    }[status] || 'slate'
  );
}

export default function TicketList({ tickets }) {
  if (!tickets || tickets.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title="No tickets in this view"
        description="Adjust your search or status filters to see other support tickets."
      />
    );
  }

  return (
    <div className="panel overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">Ticket</th>
              <th className="px-4 py-2.5">Customer</th>
              <th className="px-4 py-2.5">Category</th>
              <th className="px-4 py-2.5">Priority</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Created</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-[13px]">
            {tickets.map((ticket) => (
              <tr key={ticket._id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3">
                  <p className="font-mono text-xs font-semibold text-slate-900">
                    {ticket.ticketId}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[220px]">
                    {ticket.escalationReason}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <p className="text-xs font-medium text-slate-800">
                    {ticket.userId?.name || 'Customer'}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {ticket.userId?.email || ''}
                  </p>
                </td>
                <td className="px-4 py-3 text-xs text-slate-600 capitalize">
                  {ticket.escalationCategory?.replace(/_/g, ' ')}
                </td>
                <td className="px-4 py-3">
                  <Badge variant={priorityVariant(ticket.priority)}>{ticket.priority}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={statusVariant(ticket.status)}>
                    {ticket.status?.replace(/_/g, ' ')}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">
                  {ticket.createdAt ? formatDate(new Date(ticket.createdAt)) : '—'}
                </td>
                <td className="px-4 py-3 text-right">
                  <Link
                    to={`/tickets/${ticket.ticketId}`}
                    className="text-xs font-medium text-brand-700 hover:underline"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
