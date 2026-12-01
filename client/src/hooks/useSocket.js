import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

/**
 * Socket.IO hook for real-time conversation updates (human-agent messages,
 * agent_joined notices, and ticket status changes).
 */
export function useSocket({ conversationId, onMessage, onAgentJoined, onTicketUpdated }) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  const callbacksRef = useRef({ onMessage, onAgentJoined, onTicketUpdated });
  callbacksRef.current = { onMessage, onAgentJoined, onTicketUpdated };

  useEffect(() => {
    if (!conversationId) return undefined;

    const socketUrl = import.meta.env.VITE_API_URL || '/';
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join_conversation', { conversationId });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('message', (msg) => {
      callbacksRef.current.onMessage?.(msg);
    });

    socket.on('agent_joined', (info) => {
      callbacksRef.current.onAgentJoined?.(info);
    });

    socket.on('ticket_updated', (data) => {
      callbacksRef.current.onTicketUpdated?.(data);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [conversationId]);

  const sendHumanMessage = (content) => {
    if (!socketRef.current || !conversationId || !content?.trim()) return false;
    socketRef.current.emit('human_message', {
      conversationId,
      content: content.trim(),
    });
    return true;
  };

  return { connected, sendHumanMessage };
}
