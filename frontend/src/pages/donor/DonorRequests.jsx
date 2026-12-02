// Blood requests matched to this donor. The donor can accept or decline each one.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Building2, MapPin, Droplet, Clock, Check, X, ClipboardList } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../services/helpers";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Countdown from "../../components/Countdown";
import UrgencyBadge from "../../components/UrgencyBadge";
import StatusBadge from "../../components/StatusBadge";

// Filter buttons. "value" is the match status saved in the database.
const filters = [
  { label: "All", value: "all" },
  { label: "Pending", value: "notified" },
  { label: "Accepted", value: "accepted" },
  { label: "Declined", value: "declined" },
  { label: "Donated", value: "donated" },
  { label: "No Response", value: "no_response" },
];

function DonorRequests() {
  const [matches, setMatches] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [busyId, setBusyId] = useState(""); // request being accepted/declined right now
  const [decliningId, setDecliningId] = useState(""); // request whose decline form is open
  const [declineReason, setDeclineReason] = useState("");

  async function loadMatches() {
    try {
      const response = await api.get("/requests/my-matches");
      setMatches(response.data.matches);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(function () {
    loadMatches();
  }, []);

  // Accept a request
  async function handleAccept(match) {
    const sure = window.confirm("Accept this request? Your phone number will be shown to the hospital so they can contact you.");
    if (!sure) return;

    setBusyId(match.requestId);
    setMessage("");
    setError("");
    try {
      const response = await api.put("/requests/" + match.requestId + "/accept");
      setMessage(response.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadMatches(); // show the newest status
    setBusyId("");
  }

  // Decline a request (the reason is optional)
  async function handleDecline(match) {
    setBusyId(match.requestId);
    setMessage("");
    setError("");
    try {
      const response = await api.put("/requests/" + match.requestId + "/decline", { reason: declineReason });
      setMessage(response.data.message);
      setDecliningId("");
      setDeclineReason("");
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadMatches();
    setBusyId("");
  }

  function openDeclineForm(requestId) {
    setDecliningId(requestId);
    setDeclineReason("");
  }

  // Count of requests for the number on each filter button
  function countFor(value) {
    if (value === "all") return matches.length;
    return matches.filter(function (match) {
      return match.status === value;
    }).length;
  }

  // Only the requests of the selected filter
  const visibleMatches = matches.filter(function (match) {
    return filter === "all" || match.status === filter;
  });

  function filterClass(active) {
    if (active) return "rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink";
    return "rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-muted shadow-sm hover:text-ink";
  }

  if (loading) return <Loader text="Loading your requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Blood Requests</h1>
        <p className="mt-1 text-muted">Requests from hospitals that match your blood group and city.</p>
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
          <ClipboardList className="mx-auto mb-3 text-gold" size={36} />
          <p>No requests here yet. You will be notified when a hospital needs your blood group.</p>
          <Link to="/emergencies" className="mt-3 inline-block font-semibold text-gold-dark hover:underline">
            See public emergencies
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {visibleMatches.map(function (match) {
            const request = match.request;
            const isBusy = busyId === match.requestId;

            return (
              <div key={match.matchId} className="card flex flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-ink text-xl font-bold text-gold">{request.bloodGroup}</span>
                    <div>
                      <p className="font-semibold">{request.unitsNeeded} unit(s) needed</p>
                      <UrgencyBadge urgency={request.urgency} />
                    </div>
                  </div>
                  <StatusBadge status={match.status} />
                </div>

                <ul className="mt-4 space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <Building2 size={16} className="text-gold-dark" /> {request.hospitalName}
                  </li>
                  <li className="flex items-center gap-2">
                    <MapPin size={16} className="text-gold-dark" /> {request.city}
                    {request.ward ? ", " + request.ward : ""}
                  </li>
                  <li className="flex items-center gap-2">
                    <Clock size={16} className="text-gold-dark" /> Needed by {formatDateTime(request.requiredBy)}
                  </li>
                  {match.canRespond && (
                    <li className="flex items-center gap-2">
                      <Droplet size={16} className="text-gold-dark" /> Time left: <Countdown targetDate={request.requiredBy} />
                    </li>
                  )}
                </ul>

                {request.notes && <p className="mt-3 rounded-lg bg-mist p-3 text-sm text-muted">{request.notes}</p>}

                {/* Messages for requests that are already answered or closed */}
                {match.status === "accepted" && (
                  <p className="mt-3 text-sm text-green-700">You accepted this request. The hospital can contact you on your phone number.</p>
                )}
                {match.status === "declined" && match.declineReason && (
                  <p className="mt-3 text-sm text-muted">Your reason: {match.declineReason}</p>
                )}
                {match.status === "notified" && !match.canRespond && (
                  <p className="mt-3 text-sm text-muted">This request is {request.status.toLowerCase()}, so you can no longer answer it.</p>
                )}

                {/* Accept / Decline buttons */}
                {match.canRespond && decliningId !== match.requestId && (
                  <div className="mt-4 flex gap-3">
                    <button className="btn-gold flex-1" disabled={isBusy} onClick={function () { handleAccept(match); }}>
                      <Check size={18} /> Accept
                    </button>
                    <button
                      className="btn-outline flex-1"
                      disabled={isBusy}
                      onClick={function () {
                        openDeclineForm(match.requestId);
                      }}
                    >
                      <X size={18} /> Decline
                    </button>
                  </div>
                )}

                {/* Decline form with the optional reason */}
                {match.canRespond && decliningId === match.requestId && (
                  <div className="mt-4 space-y-3">
                    <label className="block">
                      <span className="mb-1 block text-sm font-medium">Reason (optional)</span>
                      <textarea
                        rows="2"
                        maxLength="200"
                        value={declineReason}
                        onChange={function (event) {
                          setDeclineReason(event.target.value);
                        }}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/40"
                        placeholder="For example: I am travelling this week"
                      />
                    </label>
                    <div className="flex gap-3">
                      <button className="btn-dark flex-1" disabled={isBusy} onClick={function () { handleDecline(match); }}>
                        {isBusy ? "Sending..." : "Confirm Decline"}
                      </button>
                      <button
                        className="btn-outline flex-1"
                        disabled={isBusy}
                        onClick={function () {
                          setDecliningId("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default DonorRequests;
