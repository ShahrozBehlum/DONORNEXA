// A small card with an icon, a number and a label (used on every dashboard)
function StatCard({ icon, label, value, note }) {
  const Icon = icon;

  return (
    <div className="card flex items-center gap-4">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold-dark">
        <Icon size={24} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted">{label}</p>
        <p className="truncate text-2xl font-bold text-ink">{value}</p>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
    </div>
  );
}

export default StatCard;
