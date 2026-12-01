import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

export default function ChatWindow({ messages, isLoading }) {
  return (
    <div className="space-y-4">
      {messages.map((msg, index) => (
        <MessageBubble key={msg._id || index} message={msg} />
      ))}
      {isLoading && (
        <div className="flex items-start">
          <TypingIndicator />
        </div>
      )}
    </div>
  );
}
