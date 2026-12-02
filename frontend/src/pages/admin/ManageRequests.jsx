// All blood requests of all hospitals (admin view)
import { useEffect, useState } from "react";
import { Trash2, ClipboardList } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { urgencyLevels } from "../../services/constants";
import { formatDateTime } from "../../services/helpers";
import { inputClass } from "../../components/FormField";
import BloodGroupSelect from "../../components/BloodGroupSelect";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";
import StatusBadge from "../../components/StatusBadge";
import UrgencyBadge from "../../components/UrgencyBadge";

const statuses = ["Open", "Partially Fulfilled", "Fulfilled", "Cancelled", "Expired"];

function AdminManageRequests() {
  const [requests, setRequests] = useState([]);
  const [cities, setCities] = useState([]);
  const [filters, setFilters] = useState({ status: "", bloodGroup: "", urgency: "", city: "", sort: "" });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadRequests() {
    try {
      const params = { page: page, limit: 10 };
      if (filters.status) params.status = filters.status;
      if (filters.bloodGroup) params.bloodGroup = filters.bloodGroup;
      if (filters.urgency) params.urgency = filters.urgency;
      if (filters.city) params.city = filters.city;
      if (filters.sort) params.sort = filters.sort;

      const response = await api.get("/admin/requests", { params: params });
      setRequests(response.data.requests);
      setTotalPages(response.data.totalPages);
      setTotal(response.data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(
    function () {
      loadRequests();
    },
    [page, filters]
  );

  useEffect(function () {
    async function loadCities() {
      try {
        const response = await api.get("/cities");
        setCities(response.data.cities);
      } catch (err) {
        setError(getErrorMessage(err));
      }
    }
    loadCities();
  }, []);

  function handleFilterChange(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
    setPage(1);
  }

  async function handleDelete(request) {
    const sure = window.confirm("Delete this " + request.bloodGroup + " request permanently?");
    if (!sure) return;

    setMessage("");
    setError("");
    try {
      const response = await api.delete("/requests/" + request._id);
      setMessage(response.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadRequests();
  }

  if (loading) return <Loader text="Loading requests..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Blood Requests</h1>
        <p className="mt-1 text-muted">{total} request(s) found from all hospitals.</p>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <select name="status" value={filters.status} onChange={handleFilterChange} className={inputClass()} aria-label="Filter by status">
          <option value="">All Statuses</option>
          {statuses.map(function (status) {
            return (
              <option key={status} value={status}>
                {status}
              </option>
            );
          })}
        </select>

        <BloodGroupSelect name="bloodGroup" value={filters.bloodGroup} onChange={handleFilterChange} firstOption="All Blood Groups" />

        <select name="urgency" value={filters.urgency} onChange={handleFilterChange} className={inputClass()} aria-label="Filter by urgency">
          <option value="">All Urgency Levels</option>
          {urgencyLevels.map(function (level) {
            return (
              <option key={level} value={level}>
                {level}
              </option>
            );
          })}
        </select>

        <select name="city" value={filters.city} onChange={handleFilterChange} className={inputClass()} aria-label="Filter by city">
          <option value="">All Cities</option>
          {cities.map(function (city) {
            return (
              <option key={city._id} value={city._id}>
                {city.cityName}
              </option>
            );
          })}
        </select>

        <select name="sort" value={filters.sort} onChange={handleFilterChange} className={inputClass()} aria-label="Sort requests">
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="requiredBy">Required date (soonest)</option>
        </select>
      </div>

      {requests.length === 0 ? (
        <div className="card py-12 text-center text-muted">
          <ClipboardList className="mx-auto mb-3 text-gold" size={36} />
          <p>No blood requests found.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Hospital</th>
                <th className="px-4 py-3 font-semibold">Blood</th>
                <th className="px-4 py-3 font-semibold">Units (donated / needed)</th>
                <th className="px-4 py-3 font-semibold">Urgency</th>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 font-semibold">Required By</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Donors</th>
                <th className="px-4 py-3 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(function (request) {
                const canDelete = request.status === "Cancelled" || request.status === "Expired";

                return (
                  <tr key={request._id} className="border-t border-gray-200 align-top">
                    <td className="px-4 py-3 font-medium">{request.hospital ? request.hospital.hospitalName : "-"}</td>
                    <td className="px-4 py-3 text-base font-bold">{request.bloodGroup}</td>
                    <td className="px-4 py-3">
                      {request.unitsFulfilled} / {request.unitsNeeded}
                    </td>
                    <td className="px-4 py-3">
                      <UrgencyBadge urgency={request.urgency} />
                    </td>
                    <td className="px-4 py-3">{request.city ? request.city.cityName : "-"}</td>
                    <td className="px-4 py-3">{formatDateTime(request.requiredBy)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={request.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      Accepted: {request.matchCounts.accepted}
                      <br />
                      Pending: {request.matchCounts.notified}
                      <br />
                      Declined: {request.matchCounts.declined}
                    </td>
                    <td className="px-4 py-3">
                      {canDelete ? (
                        <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { handleDelete(request); }}>
                          <Trash2 size={14} /> Delete
                        </button>
                      ) : (
                        <span className="text-xs text-muted">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

export default AdminManageRequests;
