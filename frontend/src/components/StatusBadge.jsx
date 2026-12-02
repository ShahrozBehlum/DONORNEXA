// Colored label for a donor response (notified, accepted...), a request status (Open, Expired...)
// or a hospital verification status (pending, verified, rejected)
const colors = {
  // donor response
  notified: "bg-yellow-100 text-yellow-800",
  accepted: "bg-green-100 text-green-800",
  declined: "bg-gray-200 text-gray-800",
  no_response: "bg-gray-200 text-gray-800",
  donated: "bg-ink text-gold",
  // request status
  Open: "bg-blue-100 text-blue-800",
  "Partially Fulfilled": "bg-yellow-100 text-yellow-800",
  Fulfilled: "bg-green-100 text-green-800",
  Cancelled: "bg-red-100 text-red-800",
  Expired: "bg-gray-200 text-gray-800",
  // hospital verification
  pending: "bg-yellow-100 text-yellow-800",
  verified: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

// Nicer words for the donor response values stored in the database
const labels = {
  notified: "Pending",
  accepted: "Accepted",
  declined: "Declined",
  no_response: "No Response",
  donated: "Donated",
  pending: "Pending Verification",
  verified: "Verified",
  rejected: "Rejected",
};

function StatusBadge({ status }) {
  const colorClass = colors[status] || "bg-gray-200 text-gray-800";
  const text = labels[status] || status;

  return <span className={"inline-block rounded-full px-3 py-1 text-xs font-semibold " + colorClass}>{text}</span>;
}

export default StatusBadge;
