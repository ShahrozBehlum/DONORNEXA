// One public emergency request.
// IMPORTANT: it shows only blood group, city, urgency, units, date and countdown.
// No patient name, no hospital contact, no donor phone number.
import { MapPin, Droplet, CalendarClock, Timer } from "lucide-react";
import UrgencyBadge from "./UrgencyBadge";
import Countdown from "./Countdown";
import { formatDateTime } from "../services/helpers";

function EmergencyCard({ request }) {
  const unitsStillNeeded = request.unitsNeeded - request.unitsFulfilled;

  return (
    <article className="card flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ink font-heading text-2xl font-bold text-gold">
          {request.bloodGroup}
        </div>
        <UrgencyBadge urgency={request.urgency} />
      </div>

      <ul className="space-y-2 text-sm">
        <li className="flex items-center gap-2">
          <MapPin size={16} className="text-gold" />
          <span className="text-muted">City:</span> {request.city ? request.city.cityName : "-"}
        </li>
        <li className="flex items-center gap-2">
          <Droplet size={16} className="text-gold" />
          <span className="text-muted">Units needed:</span> {unitsStillNeeded}
        </li>
        <li className="flex items-center gap-2">
          <CalendarClock size={16} className="text-gold" />
          <span className="text-muted">Required by:</span> {formatDateTime(request.requiredBy)}
        </li>
      </ul>

      <div className="mt-auto flex items-center gap-2 rounded-lg bg-mist px-3 py-2 text-sm">
        <Timer size={16} className="text-gold" />
        <Countdown targetDate={request.requiredBy} />
      </div>
    </article>
  );
}

export default EmergencyCard;
