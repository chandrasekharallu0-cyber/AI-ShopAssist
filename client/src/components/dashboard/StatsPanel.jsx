export default function StatsPanel({ stats }) {
  if (!stats) return null;

  const items = [
    { label: 'Open tickets', value: stats.openTickets ?? 0 },
    { label: 'In progress', value: stats.inProgressTickets ?? 0 },
    { label: 'Urgent queue', value: stats.urgentTickets ?? 0, accent: stats.urgentTickets > 0 ? 'text-rose-700' : 'text-slate-900' },
    { label: 'Resolved today', value: stats.resolvedToday ?? 0, accent: 'text-emerald-700' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {items.map((item) => (
        <div key={item.label} className="panel px-4 py-3">
          <p className="text-xs font-medium text-slate-500">{item.label}</p>
          <p className={`mt-1 text-xl font-semibold tracking-tight ${item.accent || 'text-slate-900'}`}>
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}
