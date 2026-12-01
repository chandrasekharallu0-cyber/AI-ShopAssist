import { create } from 'zustand';
import { chatApi } from '../api/chat';

/**
 * Zustand chat store.
 * Manages the active conversation, messages, and loading state.
 */
export const useChatStore = create((set, get) => ({
  conversationId: null,
  messages: [],
  isLoading: false,
  isEscalated: false,
  supportTicket: null,
  error: null,
  conversations: [],

  setConversationId: (id) => set({ conversationId: id }),

  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  setMessages: (messages) => set({ messages }),

  setEscalated: (ticket) =>
    set({ isEscalated: true, supportTicket: ticket }),

  clearError: () => set({ error: null }),

  sendMessage: async (content, conversationId = null) => {
    const { conversationId: stateConvId } = get();
    const activeConvId = conversationId || stateConvId;

    // Add user message immediately (optimistic UI)
    const userMessage = {
      _id: `temp-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };
    set((state) => ({
      messages: [...state.messages, userMessage],
      isLoading: true,
      error: null,
    }));

    try {
      const response = await chatApi.sendMessage({
        message: content,
        conversationId: activeConvId,
      });

      const { message: aiMessage, conversationId: newConvId, escalated, ticket } = response.data;

      set((state) => ({
        messages: [...state.messages.filter((m) => m._id !== userMessage._id), 
          { ...userMessage, _id: response.data.userMessageId || userMessage._id },
          aiMessage
        ],
        conversationId: newConvId || stateConvId,
        isLoading: false,
        isEscalated: escalated || state.isEscalated,
        supportTicket: ticket || state.supportTicket,
      }));

      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to send message. Please try again.';
      set((state) => ({
        messages: state.messages.filter((m) => m._id !== userMessage._id),
        isLoading: false,
        error: message,
      }));
      return { success: false, message };
    }
  },

  loadConversations: async () => {
    try {
      const response = await chatApi.getConversations();
      set({ conversations: response.data.conversations });
    } catch {
      // Non-fatal
    }
  },

  loadConversation: async (id) => {
    set({ isLoading: true });
    try {
      const response = await chatApi.getConversation(id);
      set({
        conversationId: id,
        messages: response.data.messages,
        isEscalated: response.data.conversation.status === 'escalated',
        supportTicket: response.data.ticket,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false, error: 'Failed to load conversation' });
    }
  },

  startNewConversation: () => {
    set({
      conversationId: null,
      messages: [],
      isEscalated: false,
      supportTicket: null,
      error: null,
    });
  },
}));
