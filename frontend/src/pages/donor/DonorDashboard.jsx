// Donor dashboard: profile summary, eligibility, requests waiting, badges, recent donations
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Droplet, Heart, ClipboardList, Calendar, MapPin, Phone, Mail, ShieldCheck, ShieldAlert } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../services/helpers";
import { useAuth } from "../../context/AuthContext";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Avatar from "../../components/Avatar";
import StatCard from "../../components/StatCard";
import BadgeList from "../../components/BadgeList";

// "Now" when the donor can donate already, otherwise the date
function getEligibleAgainText(date) {
  if (!date || new Date(date) <= new Date()) return "Now";
  return formatDate(date);
}

function DonorDashboard() {
  const { refreshProfile } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [toggling, setToggling] = useState(false);

  async function loadDashboard() {
    try {
      const response = await api.get("/donors/me/dashboard");
      setData(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(function () {
    loadDashboard();
  }, []);

  // Switch availability ON / OFF
  async function handleToggleAvailability() {
    setToggling(true);
    setMessage("");
    setError("");
    try {
      const response = await api.put("/donors/" + data.donor._id + "/availability", {
        isAvailable: !data.donor.isAvailable,
      });
      setMessage(response.data.message);
      await loadDashboard();
      await refreshProfile();
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setToggling(false);
  }

  if (loading) return <Loader text="Loading your dashboard..." />;
  if (!data) return <Alert type="error" message={error || "Could not load the dashboard"} />;

  const donor = data.donor;
  const eligibility = data.eligibility;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome, {data.name}</h1>
        <p className="mt-1 text-muted">Thank you for being a blood donor. Here is your summary.</p>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      {/* Requests waiting for an answer */}
      {data.pendingRequests > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink p-5 text-white">
          <p>
            <span className="font-bold text-gold">{data.pendingRequests}</span> blood request(s) are waiting for your answer.
          </p>
          <Link to="/donor/requests" className="btn-gold !py-2">
            View Requests
          </Link>
        </div>
      )}

      {/* Eligibility */}
      {eligibility.eligible ? (
        <div className="flex items-center gap-3 rounded-2xl border border-green-300 bg-green-50 p-4 text-green-800">
          <ShieldCheck size={24} className="shrink-0" />
          <p className="font-medium">You are eligible to donate blood.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-yellow-300 bg-yellow-50 p-4 text-yellow-900">
          <div className="flex items-center gap-3">
            <ShieldAlert size={24} className="shrink-0" />
            <p className="font-medium">You are not eligible to donate right now:</p>
          </div>
          <ul className="ml-9 mt-2 list-disc text-sm">
            {eligibility.reasons.map(function (reason) {
              return <li key={reason}>{reason}</li>;
            })}
          </ul>
        </div>
      )}

      {/* Numbers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Droplet} label="Blood Group" value={donor.bloodGroup} />
        <StatCard icon={Heart} label="Total Donations" value={data.totalDonations} />
        <StatCard icon={ClipboardList} label="Pending Requests" value={data.pendingRequests} />
        <StatCard icon={Calendar} label="Eligible Again" value={getEligibleAgainText(data.eligibleAgainOn)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Profile summary */}
        <div className="card lg:col-span-1">
          <div className="flex items-center gap-4">
            <Avatar photo={donor.photo} name={data.name} />
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold">{data.name}</h2>
              <p className="text-sm text-muted">Donor, {data.age} years old</p>
            </div>
          </div>

          <ul className="mt-5 space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <Mail size={16} className="text-gold-dark" /> <span className="break-all">{data.email}</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone size={16} className="text-gold-dark" /> {donor.phone}
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={16} className="text-gold-dark" /> {donor.city ? donor.city.cityName : "-"}
            </li>
            <li className="flex items-center gap-2">
              <Calendar size={16} className="text-gold-dark" /> Last donation: {formatDate(donor.lastDonationDate)}
            </li>
          </ul>

          {/* Availability switch */}
          <div className="mt-5 flex items-center justify-between rounded-xl bg-mist p-3">
            <div>
              <p className="text-sm font-semibold">Availability</p>
              <p className="text-xs text-muted">{donor.isAvailable ? "Available to donate" : "Not available"}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={donor.isAvailable}
              aria-label="Availability"
              onClick={handleToggleAvailability}
              disabled={toggling}
              className={"relative h-7 w-12 rounded-full transition-colors disabled:opacity-60 " + (donor.isAvailable ? "bg-gold" : "bg-gray-300")}
            >
              <span className={"absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all " + (donor.isAvailable ? "left-6" : "left-1")} />
            </button>
          </div>

          <Link to="/donor/profile" className="btn-outline mt-5 w-full">
            View Full Profile
          </Link>
        </div>

        <div className="space-y-6 lg:col-span-2">
          {/* Badges */}
          <div className="card">
            <h2 className="mb-4 text-xl font-bold">My Badges</h2>
            <BadgeList badges={data.badges} />
          </div>

          {/* Recent donations */}
          <div className="card">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-bold">Recent Donations</h2>
              <Link to="/donor/history" className="text-sm font-semibold text-gold-dark hover:underline">
                View all
              </Link>
            </div>

            {data.recentDonations.length === 0 ? (
              <p className="text-muted">You have not completed a donation yet. Accept a blood request to get started.</p>
            ) : (
              <ul className="divide-y divide-gray-200">
                {data.recentDonations.map(function (donation) {
                  return (
                    <li key={donation._id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-semibold">{donation.hospital ? donation.hospital.hospitalName : "Hospital"}</p>
                        <p className="text-sm text-muted">{formatDate(donation.donatedOn)}</p>
                      </div>
                      <span className="rounded-full bg-gold px-3 py-1 text-sm font-semibold text-ink">{donation.bloodGroup}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default DonorDashboard;
