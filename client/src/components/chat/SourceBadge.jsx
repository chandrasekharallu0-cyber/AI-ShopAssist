import { FileText } from 'lucide-react';

export default function SourceBadge({ source }) {
  if (!source) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
      <FileText className="h-3 w-3 text-slate-400" strokeWidth={1.75} />
      {source.title || 'Store Policy'}
    </span>
  );
}
