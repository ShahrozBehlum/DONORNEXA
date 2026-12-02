// All blood requests of this hospital, with filters and actions
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Users, Pencil, Ban, CheckCheck, Trash2, Plus, ClipboardList } from "lucide-react";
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
const activeStatuses = ["Open", "Partially Fulfilled"];

function ManageRequests() {
  const location = useLocation();
  const [requests, setRequests] = useState([]);
  const [filters, setFilters] = useState({ status: "", bloodGroup: "", urgency: "", sort: "" });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Message from the create/edit page, for example "Blood request created..."
  const [message, setMessage] = useState(location.state ? location.state.message : "");

  async function loadRequests() {
    try {
      const params = { page: page, limit: 10 };
      if (filters.status) params.status = filters.status;
      if (filters.bloodGroup) params.bloodGroup = filters.bloodGroup;
      if (filters.urgency) params.urgency = filters.urgency;
      if (filters.sort) params.sort = filters.sort;

      const response = await api.get("/requests", { params: params });
      setRequests(response.data.requests);
      setTotalPages(response.data.totalPages);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  // Load again when the page or a filter changes
  useEffect(
    function () {
      loadRequests();
    },
    [page, filters]
  );

  function handleFilterChange(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
    setPage(1);
  }

  // Runs one action (cancel, close, delete), shows the result, then reloads the list
  async function runAction(action) {
    setMessage("");
    setError("");
    try {
      const response = await action();
      setMessage(response.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadRequests();
  }

  function handleCancel(request) {
    const sure = window.confirm("Cancel this request? Donors will be told and your trust score will go down by 5 points.");
    if (sure) runAction(function () { return api.put("/requests/" + request._id + "/cancel"); });
  }

  function handleClose(request) {
    const sure = window.confirm("Close this request? You will not receive more donors for it. Donors who have not donated yet will be released.");
    if (sure) runAction(function () { return api.put("/requests/" + request._id + "/close"); });
  }

  function handleDelete(request) {
    const sure = window.confirm("Delete this request permanently?");
    if (sure) runAction(function () { return api.delete("/requests/" + request._id); });
  }

  if (loading) return <Loader text="Loading requests..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">My Blood Requests</h1>
        <Link to="/hospital/requests/new" className="btn-gold">
          <Plus size={18} /> New Request
        </Link>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      {/* Filters */}
      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Blood</th>
                <th className="px-4 py-3 font-semibold">Units (donated / needed)</th>
                <th className="px-4 py-3 font-semibold">Urgency</th>
                <th className="px-4 py-3 font-semibold">Required By</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Donors</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map(function (request) {
                const isActive = activeStatuses.includes(request.status);
                const canDelete = request.status === "Cancelled" || request.status === "Expired";

                return (
                  <tr key={request._id} className="border-t border-gray-200 align-top">
                    <td className="px-4 py-3 text-base font-bold">{request.bloodGroup}</td>
                    <td className="px-4 py-3">
                      {request.unitsFulfilled} / {request.unitsNeeded}
                      <p className="text-xs text-muted">{request.unitsAllocated} accepted</p>
                    </td>
                    <td className="px-4 py-3">
                      <UrgencyBadge urgency={request.urgency} />
                    </td>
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
                      <div className="flex flex-wrap gap-2">
                        <Link to={"/hospital/requests/" + request._id + "/matches"} className="btn-dark !px-3 !py-1.5 !text-xs">
                          <Users size={14} /> Donors
                        </Link>
                        {isActive && (
                          <Link to={"/hospital/requests/" + request._id + "/edit"} className="btn-outline !px-3 !py-1.5 !text-xs">
                            <Pencil size={14} /> Edit
                          </Link>
                        )}
                        {isActive && request.unitsFulfilled > 0 && (
                          <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { handleClose(request); }}>
                            <CheckCheck size={14} /> Close
                          </button>
                        )}
                        {isActive && (
                          <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { handleCancel(request); }}>
                            <Ban size={14} /> Cancel
                          </button>
                        )}
                        {canDelete && (
                          <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { handleDelete(request); }}>
                            <Trash2 size={14} /> Delete
                          </button>
                        )}
                      </div>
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

export default ManageRequests;
