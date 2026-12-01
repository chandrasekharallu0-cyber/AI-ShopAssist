import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Send, CheckCircle2 } from 'lucide-react';
import { ticketApi } from '../api/tickets';
import { useSocket } from '../hooks/useSocket';
import { formatDate } from '../utils/formatters';
import AppShell from '../components/layout/AppShell';
import MessageBubble from '../components/chat/MessageBubble';
import Badge from '../components/common/Badge';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorBanner from '../components/common/ErrorBanner';

const VALID_TRANSITIONS = {
  open: ['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'],
  in_progress: ['in_progress', 'open', 'waiting_customer', 'resolved', 'closed'],
  waiting_customer: ['waiting_customer', 'in_progress', 'resolved', 'closed'],
  resolved: ['resolved', 'closed', 'in_progress'],
  closed: ['closed', 'open'],
};

export default function TicketDetailPage() {
  const { id } = useParams();
  const [ticket, setTicket] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [saveMessage, setSaveMessage] = useState('');

  const [status, setStatus] = useState('open');
  const [priority, setPriority] = useState('medium');
  const [resolution, setResolution] = useState('');
  const [replyText, setReplyText] = useState('');

  const loadTicket = async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await ticketApi.getTicketConversation(id);
      const t = res.data.ticket;
      setTicket(t);
      setConversation(res.data.conversation);
      setMessages(res.data.messages || []);
      setStatus(t.status);
      setPriority(t.priority);
      setResolution(t.resolution || '');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load ticket details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const { connected, sendHumanMessage } = useSocket({
    conversationId: conversation?._id,
    onMessage: (msg) => {
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
    },
  });

  const handleSaveTicket = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    setError('');
    setSaveMessage('');
    try {
      const res = await ticketApi.updateTicket(ticket.ticketId, {
        status,
        priority,
        resolution,
      });
      setTicket(res.data.ticket);
      setSaveMessage('Ticket updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ticket.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSendReply = (e) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    const sent = sendHumanMessage(replyText);
    if (sent) {
      setReplyText('');
    }
  };

  const allowedStatuses = VALID_TRANSITIONS[ticket?.status] || ['open', 'in_progress', 'resolved'];

  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="btn-secondary px-2.5 py-1.5 text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              Queue
            </Link>
            <div>
              <h1 className="font-mono text-base font-semibold text-slate-900">
                {ticket?.ticketId || id}
              </h1>
              {ticket && (
                <p className="text-xs text-slate-500">
                  Created {formatDate(new Date(ticket.createdAt))} ·{' '}
                  {connected ? 'Live channel connected' : 'Connecting live channel...'}
                </p>
              )}
            </div>
          </div>

          {ticket && (
            <Badge variant={ticket.status === 'resolved' ? 'emerald' : 'amber'}>
              {ticket.status.replace(/_/g, ' ')}
            </Badge>
          )}
        </div>

        {error && <ErrorBanner message={error} onRetry={loadTicket} />}

        {isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : ticket ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            {/* Left: Conversation Transcript + Live Reply */}
            <div className="lg:col-span-2 panel flex flex-col h-[640px] overflow-hidden">
              <div className="border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Conversation History</span>
                <span className="text-[11px] text-slate-400">{messages.length} messages</span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                {messages.map((msg, i) => (
                  <MessageBubble key={msg._id || i} message={msg} />
                ))}
              </div>

              <form
                onSubmit={handleSendReply}
                className="border-t border-slate-200 bg-white p-3 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Reply to customer as human support..."
                  className="input-field flex-1"
                  disabled={!connected}
                />
                <button
                  type="submit"
                  disabled={!connected || !replyText.trim()}
                  className="btn-primary"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </div>

            {/* Right: Context & Ticket Controls */}
            <div className="space-y-4">
              <div className="panel p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Customer & Escalation Context
                </h2>
                <div className="text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer</span>
                    <span className="font-medium text-slate-900">
                      {conversation?.userId?.name || 'Customer'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Email</span>
                    <span className="text-slate-700">{conversation?.userId?.email || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Category</span>
                    <span className="capitalize text-slate-800">
                      {ticket.escalationCategory?.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-2.5">
                  <p className="text-[11px] font-semibold text-slate-500 mb-1">Escalation Reason</p>
                  <p className="text-xs text-slate-700">{ticket.escalationReason}</p>
                </div>

                {ticket.conversationSummary && (
                  <div className="border-t border-slate-100 pt-2.5">
                    <p className="text-[11px] font-semibold text-slate-500 mb-1">Summary</p>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {ticket.conversationSummary}
                    </p>
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveTicket} className="panel p-4 space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Ticket Management
                </h2>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="input-field"
                  >
                    {allowedStatuses.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="input-field"
                  >
                    {['low', 'medium', 'high', 'urgent'].map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Resolution Note
                  </label>
                  <textarea
                    rows={3}
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    placeholder="Document actions taken or resolution details..."
                    className="input-field resize-none"
                  />
                </div>

                {saveMessage && (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{saveMessage}</span>
                  </div>
                )}

                <button type="submit" disabled={isSaving} className="btn-primary w-full">
                  {isSaving ? 'Saving...' : 'Update ticket'}
                </button>
              </form>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
