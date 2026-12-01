import { UserCheck } from 'lucide-react';
import Badge from '../common/Badge';

export default function EscalationBanner({ ticket }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 my-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <UserCheck className="h-4 w-4 flex-shrink-0 text-amber-700" strokeWidth={1.75} />
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-amber-900">
            Transferred to human support
          </p>
          <p className="text-xs text-amber-700 truncate">
            {ticket?.ticketId ? (
              <>
                Ticket <span className="font-mono font-semibold">{ticket.ticketId}</span> created. A specialist will reply here or via your ticket queue.
              </>
            ) : (
              'A support specialist will review this conversation shortly.'
            )}
          </p>
        </div>
      </div>
      {ticket?.priority && (
        <Badge variant={ticket.priority === 'urgent' ? 'rose' : 'amber'} className="flex-shrink-0">
          {ticket.priority}
        </Badge>
      )}
    </div>
  );
}
