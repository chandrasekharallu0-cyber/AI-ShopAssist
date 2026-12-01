import { useRef } from 'react';
import { Send } from 'lucide-react';
import LoadingSpinner from '../common/LoadingSpinner';

export default function MessageInput({
  value,
  onChange,
  onSend,
  isLoading,
  isDisabled,
  disabledMessage,
}) {
  const textareaRef = useRef(null);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && !isDisabled && value.trim()) {
        onSend();
      }
    }
  };

  const handleInput = (e) => {
    onChange(e.target.value);
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
    }
  };

  if (isDisabled) {
    return (
      <div className="rounded-md border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-center text-xs text-amber-800">
        {disabledMessage || 'This conversation is closed to automated replies.'}
      </div>
    );
  }

  return (
    <div className="flex items-end gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 focus-within:border-brand-700 focus-within:ring-1 focus-within:ring-brand-700">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        disabled={isLoading}
        placeholder="Ask about products, store policies, or an order ID..."
        rows={1}
        className="flex-1 resize-none bg-transparent py-1 text-[13.5px] text-slate-900 placeholder-slate-400 outline-none disabled:opacity-50 max-h-[120px] overflow-y-auto"
      />
      <button
        type="button"
        onClick={() => onSend()}
        disabled={isLoading || !value.trim()}
        className="btn-primary h-8 px-3 flex-shrink-0"
        aria-label="Send message"
      >
        {isLoading ? (
          <LoadingSpinner size="sm" className="text-white" />
        ) : (
          <Send className="h-3.5 w-3.5" strokeWidth={2} />
        )}
      </button>
    </div>
  );
}
