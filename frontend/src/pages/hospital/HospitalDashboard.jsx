// Hospital dashboard: numbers, verification status, blood inventory and latest requests
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, Clock, CheckCircle2, Users, Plus } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { bloodGroups } from "../../services/constants";
import { formatDateTime } from "../../services/helpers";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import StatCard from "../../components/StatCard";
import StatusBadge from "../../components/StatusBadge";
import UrgencyBadge from "../../components/UrgencyBadge";
import VerificationNotice from "../../components/VerificationNotice";

function HospitalDashboard() {
  const [data, setData] = useState(null);
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(function () {
    async function loadDashboard() {
      try {
        const response = await api.get("/hospitals/me/dashboard");
        setData(response.data);

        // Latest 5 requests
        const requestResponse = await api.get("/requests", { params: { limit: 5 } });
        setRecentRequests(requestResponse.data.requests);
      } catch (err) {
        setError(getErrorMessage(err));
      }
      setLoading(false);
    }
    loadDashboard();
  }, []);

  if (loading) return <Loader text="Loading your dashboard..." />;
  if (!data) return <Alert type="error" message={error || "Could not load the dashboard"} />;

  const hospital = data.hospital;
  const isVerified = hospital.verificationStatus === "verified";

  // Units of one blood group (0 if the hospital has no record for it)
  function getUnits(group) {
    const row = data.inventory.find(function (item) {
      return item.bloodGroup === group;
    });
    if (row) return row.unitsAvailable;
    return 0;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{hospital.hospitalName}</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">
            {hospital.city ? hospital.city.cityName : ""} <StatusBadge status={hospital.verificationStatus} />
          </p>
        </div>
        {isVerified && (
          <Link to="/hospital/requests/new" className="btn-gold">
            <Plus size={18} /> New Blood Request
          </Link>
        )}
      </div>

      <VerificationNotice status={hospital.verificationStatus} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ClipboardList} label="Total Requests" value={data.totalRequests} />
        <StatCard icon={Clock} label="Active Requests" value={data.activeRequests} />
        <StatCard icon={CheckCircle2} label="Fulfilled Requests" value={data.fulfilledRequests} />
        <StatCard icon={Users} label="Pending Donor Responses" value={data.pendingResponses} />
      </div>

      {/* Inventory */}
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Blood Inventory</h2>
          <Link to="/hospital/inventory" className="text-sm font-semibold text-gold-dark hover:underline">
            Manage
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {bloodGroups.map(function (group) {
            const units = getUnits(group);
            return (
              <div key={group} className="rounded-xl bg-mist p-3 text-center">
                <p className="text-lg font-bold">{group}</p>
                <p className={"text-2xl font-bold " + (units === 0 ? "text-red-600" : "text-ink")}>{units}</p>
                <p className="text-xs text-muted">units</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Latest requests */}
      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">Latest Requests</h2>
          <Link to="/hospital/requests" className="text-sm font-semibold text-gold-dark hover:underline">
            View all
          </Link>
        </div>

        {recentRequests.length === 0 ? (
          <p className="text-muted">You have not created any blood request yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="py-2 font-medium">Blood Group</th>
                  <th className="py-2 font-medium">Units</th>
                  <th className="py-2 font-medium">Urgency</th>
                  <th className="py-2 font-medium">Required By</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {recentRequests.map(function (request) {
                  return (
                    <tr key={request._id} className="border-t border-gray-200">
                      <td className="py-3 font-bold">{request.bloodGroup}</td>
                      <td className="py-3">
                        {request.unitsFulfilled}/{request.unitsNeeded}
                      </td>
                      <td className="py-3">
                        <UrgencyBadge urgency={request.urgency} />
                      </td>
                      <td className="py-3">{formatDateTime(request.requiredBy)}</td>
                      <td className="py-3">
                        <StatusBadge status={request.status} />
                      </td>
                      <td className="py-3">
                        <Link to={"/hospital/requests/" + request._id + "/matches"} className="font-semibold text-gold-dark hover:underline">
                          Donors
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default HospitalDashboard;
