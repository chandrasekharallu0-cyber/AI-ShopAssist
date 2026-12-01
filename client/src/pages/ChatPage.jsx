import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, UserCheck, MessageSquare, History, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useSocket } from '../hooks/useSocket';
import { formatDistanceToNow } from '../utils/formatters';
import AppShell from '../components/layout/AppShell';
import ChatWindow from '../components/chat/ChatWindow';
import MessageInput from '../components/chat/MessageInput';
import SuggestedQuestions from '../components/chat/SuggestedQuestions';
import EscalationBanner from '../components/chat/EscalationBanner';
import Badge from '../components/common/Badge';
import ErrorBanner from '../components/common/ErrorBanner';

export default function ChatPage() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    conversationId,
    conversations,
    messages,
    isLoading,
    isEscalated,
    supportTicket,
    error,
    clearError,
    sendMessage,
    addMessage,
    loadConversations,
    loadConversation,
    startNewConversation,
  } = useChatStore();

  const [inputValue, setInputValue] = useState('');
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Pre-fill prompt if navigated from OrdersPage ("Ask about this order")
  useEffect(() => {
    const prompt = searchParams.get('prompt');
    if (prompt) {
      setInputValue(prompt);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Real-time Socket.IO listener for human agent replies
  useSocket({
    conversationId,
    onMessage: (msg) => {
      addMessage(msg);
    },
    onAgentJoined: (info) => {
      addMessage({
        _id: `sys-${Date.now()}`,
        role: 'system',
        content: info.message || 'A support agent has joined the conversation.',
        timestamp: info.timestamp || new Date().toISOString(),
      });
    },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSend = async (text) => {
    const content = text || inputValue;
    if (!content.trim() || isLoading || isEscalated) return;
    setInputValue('');
    const result = await sendMessage(content.trim());
    if (result.success) {
      loadConversations();
    }
  };

  const handleRequestHuman = () => {
    if (isLoading || isEscalated) return;
    handleSend('I would like to speak with a human support agent.');
  };

  const statusBadgeVariant = (status) => {
    if (status === 'escalated') return 'amber';
    if (status === 'resolved') return 'emerald';
    if (status === 'closed') return 'slate';
    return 'blue';
  };

  const ConversationList = () => (
    <div className="flex h-full flex-col bg-white border-r border-slate-200 w-64">
      <div className="flex items-center justify-between border-b border-slate-200 px-3.5 py-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Conversations
        </span>
        <button
          type="button"
          onClick={() => {
            startNewConversation();
            setShowHistoryDrawer(false);
          }}
          className="btn-secondary px-2 py-1 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          New
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {conversations.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-slate-400">
            No previous conversations
          </p>
        ) : (
          conversations.map((conv) => {
            const active = conv._id === conversationId;
            return (
              <button
                key={conv._id}
                type="button"
                onClick={() => {
                  loadConversation(conv._id);
                  setShowHistoryDrawer(false);
                }}
                className={`w-full text-left rounded-md px-2.5 py-2 transition-colors border ${
                  active
                    ? 'border-brand-200 bg-brand-50'
                    : 'border-transparent hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12.5px] font-medium text-slate-800">
                    Session {conv._id.slice(-6).toUpperCase()}
                  </span>
                  <Badge variant={statusBadgeVariant(conv.status)}>{conv.status}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">
                  {conv.metadata?.totalMessages || 0} messages ·{' '}
                  {conv.updatedAt ? formatDistanceToNow(new Date(conv.updatedAt)) : ''}
                </p>
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  return (
    <AppShell>
      <div className="flex h-full overflow-hidden">
        {/* Desktop Conversation Rail */}
        <div className="hidden lg:flex flex-shrink-0">
          <ConversationList />
        </div>

        {/* Mobile History Drawer */}
        {showHistoryDrawer && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/30"
              onClick={() => setShowHistoryDrawer(false)}
            />
            <div className="relative z-10 flex h-full">
              <ConversationList />
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(false)}
                className="ml-2 mt-3 flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600"
                aria-label="Close history"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Main Chat Workspace */}
        <div className="flex flex-1 flex-col min-w-0 bg-slate-50">
          {/* Workspace Header */}
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setShowHistoryDrawer(true)}
                className="btn-secondary px-2 py-1 lg:hidden"
                aria-label="Conversation history"
              >
                <History className="h-3.5 w-3.5" />
              </button>
              <div>
                <h1 className="text-sm font-semibold text-slate-900">Support Chat</h1>
                <p className="text-[11px] text-slate-500">
                  Verified store catalog, policies, and order tracking
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isEscalated && (
                <button
                  type="button"
                  onClick={handleRequestHuman}
                  disabled={isLoading}
                  className="btn-secondary text-xs"
                >
                  <UserCheck className="h-3.5 w-3.5 text-slate-500" />
                  <span className="hidden sm:inline">Talk to a human</span>
                </button>
              )}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={startNewConversation}
                  className="btn-secondary text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New chat</span>
                </button>
              )}
            </div>
          </div>

          {/* Message Stream */}
          <div className="flex-1 overflow-y-auto px-4 py-5">
            <div className="mx-auto max-w-2xl h-full flex flex-col">
              {isEscalated && <EscalationBanner ticket={supportTicket} />}

              {messages.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center text-center py-8">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-white text-brand-700">
                    <MessageSquare className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <h2 className="text-base font-semibold text-slate-900">
                    How can we help, {user?.name?.split(' ')[0] || 'there'}?
                  </h2>
                  <p className="mt-1 text-[13px] text-slate-500 max-w-md mb-6">
                    Ask about product availability, shipping or return policies, or check your order status. Complex issues are handed off to our support team.
                  </p>
                  <SuggestedQuestions onSelect={handleSend} />
                </div>
              ) : (
                <ChatWindow messages={messages} isLoading={isLoading} />
              )}
              <div ref={bottomRef} />
            </div>
          </div>

          {/* Error + Composer */}
          <div className="border-t border-slate-200 bg-white px-4 py-3 flex-shrink-0">
            <div className="mx-auto max-w-2xl space-y-2">
              {error && <ErrorBanner message={error} onRetry={clearError} />}
              <MessageInput
                value={inputValue}
                onChange={setInputValue}
                onSend={handleSend}
                isLoading={isLoading}
                isDisabled={isEscalated}
                disabledMessage={
                  supportTicket?.ticketId
                    ? `Escalated under ticket ${supportTicket.ticketId}. A human agent can reply directly in this thread.`
                    : 'This conversation has been escalated to human support.'
                }
              />
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
