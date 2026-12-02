// Donors matched to one blood request.
// Phone numbers stay masked until the donor accepts. The hospital marks the donation as completed here.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Lock, Phone, CheckCircle2, Users } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../services/helpers";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Countdown from "../../components/Countdown";
import StatusBadge from "../../components/StatusBadge";
import UrgencyBadge from "../../components/UrgencyBadge";

const filters = [
  { label: "All", value: "all" },
  { label: "Accepted", value: "accepted" },
  { label: "Pending", value: "notified" },
  { label: "Donated", value: "donated" },
  { label: "Declined", value: "declined" },
  { label: "No Response", value: "no_response" },
];

function MatchedDonors() {
  const { id } = useParams(); // request id from the URL
  const [request, setRequest] = useState(null);
  const [matches, setMatches] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState(""); // match whose donation is being saved

  async function loadMatches() {
    try {
      const response = await api.get("/requests/" + id + "/matches");
      setRequest(response.data.request);
      setMatches(response.data.matches);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(
    function () {
      loadMatches();
    },
    [id]
  );

  // Hospital confirms that the donor really donated blood
  async function handleComplete(match) {
    const sure = window.confirm("Mark the donation of " + match.donorName + " as completed? This adds 1 unit to your inventory.");
    if (!sure) return;

    setBusyId(match.matchId);
    setMessage("");
    setError("");
    try {
      const response = await api.post("/donations", { matchId: match.matchId });
      setMessage(response.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadMatches();
    setBusyId("");
  }

  function countFor(value) {
    if (value === "all") return matches.length;
    return matches.filter(function (match) {
      return match.status === value;
    }).length;
  }

  const visibleMatches = matches.filter(function (match) {
    return filter === "all" || match.status === filter;
  });

  function filterClass(active) {
    if (active) return "rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink";
    return "rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-muted shadow-sm hover:text-ink";
  }

  if (loading) return <Loader text="Loading matched donors..." />;
  if (!request) return <Alert type="error" message={error || "Could not load this request"} />;

  const isActive = request.status === "Open" || request.status === "Partially Fulfilled";
  const progress = Math.min(100, Math.round((request.unitsFulfilled / request.unitsNeeded) * 100));

  return (
    <div className="space-y-6">
      <Link to="/hospital/requests" className="inline-flex items-center gap-1 text-sm font-semibold text-gold-dark hover:underline">
        <ArrowLeft size={16} /> Back to My Requests
      </Link>

      {/* Request summary */}
      <div className="card">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-ink text-2xl font-bold text-gold">{request.bloodGroup}</span>
          <div>
            <h1 className="text-2xl font-bold">Matched Donors</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <UrgencyBadge urgency={request.urgency} />
              <StatusBadge status={request.status} />
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-mist p-3">
            <p className="text-xs text-muted">Units needed</p>
            <p className="text-xl font-bold">{request.unitsNeeded}</p>
          </div>
          <div className="rounded-xl bg-mist p-3">
            <p className="text-xs text-muted">Accepted by donors</p>
            <p className="text-xl font-bold">{request.unitsAllocated}</p>
          </div>
          <div className="rounded-xl bg-mist p-3">
            <p className="text-xs text-muted">Donated</p>
            <p className="text-xl font-bold">{request.unitsFulfilled}</p>
          </div>
          <div className="rounded-xl bg-mist p-3">
            <p className="text-xs text-muted">{isActive ? "Time left" : "Required by"}</p>
            <p className="text-sm font-bold">{isActive ? <Countdown targetDate={request.requiredBy} /> : formatDateTime(request.requiredBy)}</p>
          </div>
        </div>

        <div className="mt-4 h-3 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
          <div className="h-full bg-gold" style={{ width: progress + "%" }} />
        </div>
        <p className="mt-1 text-xs text-muted">{progress}% of the required units donated</p>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      <div className="flex flex-wrap gap-2">
        {filters.map(function (item) {
          return (
            <button
              key={item.value}
              className={filterClass(filter === item.value)}
              onClick={function () {
                setFilter(item.value);
              }}
            >
              {item.label} ({countFor(item.value)})
            </button>
          );
        })}
      </div>

      {visibleMatches.length === 0 ? (
        <div className="card py-12 text-center text-muted">
          <Users className="mx-auto mb-3 text-gold" size={36} />
          <p>No donors in this list.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Donor</th>
                <th className="px-4 py-3 font-semibold">Blood</th>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 font-semibold">Compatibility</th>
                <th className="px-4 py-3 font-semibold">Score</th>
                <th className="px-4 py-3 font-semibold">Response</th>
                <th className="px-4 py-3 font-semibold">Phone</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {visibleMatches.map(function (match) {
                return (
                  <tr key={match.matchId} className="border-t border-gray-200 align-top">
                    <td className="px-4 py-3 font-medium">{match.donorName}</td>
                    <td className="px-4 py-3 font-bold">{match.bloodGroup}</td>
                    <td className="px-4 py-3">{match.city}</td>
                    <td className="px-4 py-3">{match.compatibility}</td>
                    <td className="px-4 py-3">{match.score}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={match.status} />
                      {match.status === "declined" && match.declineReason && <p className="mt-1 max-w-[160px] text-xs text-muted">{match.declineReason}</p>}
                    </td>
                    <td className="px-4 py-3">
                      {match.phoneRevealed ? (
                        <span className="flex items-center gap-1 font-semibold text-green-700">
                          <Phone size={14} /> {match.phone}
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-muted" title="Shown after the donor accepts">
                          <Lock size={14} /> {match.phone}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {match.status === "accepted" && isActive && (
                        <button className="btn-gold !px-3 !py-1.5 !text-xs" disabled={busyId === match.matchId} onClick={function () { handleComplete(match); }}>
                          <CheckCircle2 size={14} /> {busyId === match.matchId ? "Saving..." : "Mark Donated"}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default MatchedDonors;
