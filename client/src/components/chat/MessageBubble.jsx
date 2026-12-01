import { UserCheck, Sparkles } from 'lucide-react';
import { formatDistanceToNow } from '../../utils/formatters';
import SourceBadge from './SourceBadge';

export default function MessageBubble({ message }) {
  const { role, content, timestamp, sources, escalationTriggered, agentName } = message;

  if (role === 'system') {
    return (
      <div className="flex justify-center py-1">
        <span className="rounded border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
          {content}
        </span>
      </div>
    );
  }

  const isUser = role === 'user';
  const isHumanAgent = role === 'human_agent';

  return (
    <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
      <div
        className={`max-w-[85%] sm:max-w-[75%] rounded-lg px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
          isUser
            ? 'bg-brand-700 text-white'
            : isHumanAgent
            ? 'border border-emerald-200 bg-emerald-50/70 text-slate-900'
            : 'border border-slate-200 bg-white text-slate-800'
        }`}
      >
        {!isUser && (
          <div className="flex items-center gap-1.5 mb-1 text-[11px] font-medium">
            {isHumanAgent ? (
              <>
                <UserCheck className="h-3.5 w-3.5 text-emerald-700" strokeWidth={1.75} />
                <span className="text-emerald-800">{agentName || 'Support Agent'}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3 w-3 text-slate-400" strokeWidth={1.75} />
                <span className="text-slate-500">ShopAssist</span>
              </>
            )}
          </div>
        )}

        <p className="whitespace-pre-wrap break-words">{content}</p>
      </div>

      {sources && sources.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {sources.map((s, i) => (
            <SourceBadge key={i} source={s} />
          ))}
        </div>
      )}

      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
        {escalationTriggered && (
          <span className="text-amber-700 font-medium">Escalated</span>
        )}
        {timestamp && <span>{formatDistanceToNow(new Date(timestamp))}</span>}
      </div>
    </div>
  );
}
