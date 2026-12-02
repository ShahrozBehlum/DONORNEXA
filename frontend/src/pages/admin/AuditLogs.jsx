// Audit log: a history of the important actions done in the system
import { useEffect, useState } from "react";
import { Search, ScrollText } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDateTime } from "../../services/helpers";
import { inputClass } from "../../components/FormField";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ from: "", to: "", sort: "" });
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(
    function () {
      async function loadLogs() {
        try {
          const params = { page: page, limit: 15 };
          if (search) params.search = search;
          if (filters.from) params.from = filters.from;
          if (filters.to) params.to = filters.to;
          if (filters.sort) params.sort = filters.sort;

          const response = await api.get("/admin/audit-logs", { params: params });
          setLogs(response.data.logs);
          setTotalPages(response.data.totalPages);
          setTotal(response.data.total);
          setError("");
        } catch (err) {
          setError(getErrorMessage(err));
        }
        setLoading(false);
      }
      loadLogs();
    },
    [page, filters, search]
  );

  function handleSearch(event) {
    event.preventDefault();
    setSearch(searchText.trim());
    setPage(1);
  }

  function handleFilterChange(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
    setPage(1);
  }

  if (loading) return <Loader text="Loading audit logs..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Audit Logs</h1>
        <p className="mt-1 text-muted">{total} record(s). Logins, verifications, requests, blocking and other important actions.</p>
      </div>

      <Alert type="error" message={error} />

      <div className="card grid gap-3 lg:grid-cols-5">
        <form onSubmit={handleSearch} className="flex gap-2 lg:col-span-2">
          <input
            type="text"
            value={searchText}
            onChange={function (event) { setSearchText(event.target.value); }}
            className={inputClass()}
            placeholder="Search action or entity"
            aria-label="Search audit logs"
          />
          <button type="submit" className="btn-dark !px-4" aria-label="Search">
            <Search size={18} />
          </button>
        </form>

        <label className="block">
          <span className="sr-only">From date</span>
          <input type="date" name="from" value={filters.from} onChange={handleFilterChange} className={inputClass()} title="From date" />
        </label>
        <label className="block">
          <span className="sr-only">To date</span>
          <input type="date" name="to" value={filters.to} onChange={handleFilterChange} className={inputClass()} title="To date" />
        </label>

        <select name="sort" value={filters.sort} onChange={handleFilterChange} className={inputClass()} aria-label="Sort logs">
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      {logs.length === 0 ? (
        <div className="card py-12 text-center text-muted">
          <ScrollText className="mx-auto mb-3 text-gold" size={36} />
          <p>No audit records found.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Action</th>
                <th className="px-4 py-3 font-semibold">Entity</th>
                <th className="px-4 py-3 font-semibold">Old Value</th>
                <th className="px-4 py-3 font-semibold">New Value</th>
                <th className="px-4 py-3 font-semibold">IP Address</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(function (log) {
                return (
                  <tr key={log._id} className="border-t border-gray-200 align-top">
                    <td className="whitespace-nowrap px-4 py-3">{formatDateTime(log.createdAt)}</td>
                    <td className="px-4 py-3">
                      {log.user ? (
                        <div>
                          <p className="font-medium">{log.user.name}</p>
                          <p className="text-xs capitalize text-muted">{log.user.role}</p>
                        </div>
                      ) : (
                        <span className="text-muted">System</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-medium">{log.action}</td>
                    <td className="px-4 py-3">{log.entity || "-"}</td>
                    <td className="max-w-[160px] break-words px-4 py-3 text-muted">{log.oldValue || "-"}</td>
                    <td className="max-w-[160px] break-words px-4 py-3">{log.newValue || "-"}</td>
                    <td className="px-4 py-3 text-muted">{log.ipAddress || "-"}</td>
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

export default AuditLogs;
