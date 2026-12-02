// Small colored label: Critical / Urgent / Normal
function UrgencyBadge({ urgency }) {
  let colors = "bg-gray-200 text-gray-800"; // Normal
  if (urgency === "Critical") colors = "bg-red-600 text-white";
  if (urgency === "Urgent") colors = "bg-gold text-ink";

  return <span className={"rounded-full px-3 py-1 text-xs font-semibold " + colors}>{urgency}</span>;
}

export default UrgencyBadge;
