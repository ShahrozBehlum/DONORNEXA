// Shows the donor badges. "badges" comes from the backend: [{ name, earned }]
import { Award } from "lucide-react";

function BadgeList({ badges }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {badges.map(function (badge) {
        const boxClass = badge.earned ? "border-gold bg-gold/10" : "border-gray-200 bg-white";
        const iconClass = badge.earned ? "bg-gold text-ink" : "bg-gray-200 text-gray-600";

        return (
          <div key={badge.name} className={"flex items-center gap-3 rounded-xl border p-3 " + boxClass}>
            <span className={"flex h-10 w-10 items-center justify-center rounded-full " + iconClass}>
              <Award size={20} />
            </span>
            <div>
              <p className="text-sm font-semibold">{badge.name}</p>
              <p className="text-xs text-muted">{badge.earned ? "Earned" : "Locked"}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default BadgeList;
