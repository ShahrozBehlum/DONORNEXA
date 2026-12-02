// All users (donors, hospitals, admins). The admin can search, filter, block and unblock.
import { useEffect, useState } from "react";
import { Search, Ban, CheckCircle2 } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../services/helpers";
import { inputClass } from "../../components/FormField";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({ role: "", status: "", sort: "" });
  const [searchText, setSearchText] = useState(""); // what is typed in the box
  const [search, setSearch] = useState(""); // what was searched (after pressing Search)
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadUsers() {
    try {
      const params = { page: page, limit: 10 };
      if (search) params.search = search;
      if (filters.role) params.role = filters.role;
      if (filters.status) params.status = filters.status;
      if (filters.sort) params.sort = filters.sort;

      const response = await api.get("/admin/users", { params: params });
      setUsers(response.data.users);
      setTotalPages(response.data.totalPages);
      setTotal(response.data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(
    function () {
      loadUsers();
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

  // Block or unblock. "action" is the word used in the URL.
  async function changeStatus(user, action) {
    const sure = window.confirm("Do you want to " + action + " " + user.name + "?");
    if (!sure) return;

    setMessage("");
    setError("");
    try {
      const response = await api.put("/admin/users/" + user._id + "/" + action);
      setMessage(response.data.message + " (" + user.name + ")");
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadUsers();
  }

  if (loading) return <Loader text="Loading users..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Users</h1>
        <p className="mt-1 text-muted">{total} user(s) found. Blocked users cannot log in or use the system.</p>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      <div className="card grid gap-3 lg:grid-cols-5">
        <form onSubmit={handleSearch} className="flex gap-2 lg:col-span-2">
          <input
            type="text"
            value={searchText}
            onChange={function (event) { setSearchText(event.target.value); }}
            className={inputClass()}
            placeholder="Search by name or email"
            aria-label="Search users"
          />
          <button type="submit" className="btn-dark !px-4" aria-label="Search">
            <Search size={18} />
          </button>
        </form>

        <select name="role" value={filters.role} onChange={handleFilterChange} className={inputClass()} aria-label="Filter by role">
          <option value="">All Roles</option>
          <option value="donor">Donors</option>
          <option value="hospital">Hospitals</option>
          <option value="admin">Admins</option>
        </select>

        <select name="status" value={filters.status} onChange={handleFilterChange} className={inputClass()} aria-label="Filter by status">
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="blocked">Blocked</option>
        </select>

        <select name="sort" value={filters.sort} onChange={handleFilterChange} className={inputClass()} aria-label="Sort users">
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name (A to Z)</option>
        </select>
      </div>

      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-ink text-white">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 && (
              <tr>
                <td colSpan="6" className="px-4 py-10 text-center text-muted">No users found.</td>
              </tr>
            )}
            {users.map(function (user) {
              return (
                <tr key={user._id} className="border-t border-gray-200">
                  <td className="px-4 py-3 font-medium">{user.name}</td>
                  <td className="px-4 py-3 break-all">{user.email}</td>
                  <td className="px-4 py-3 capitalize">{user.role}</td>
                  <td className="px-4 py-3">
                    <span className={"rounded-full px-3 py-1 text-xs font-semibold " + (user.status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800")}>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3">
                    {user.role === "admin" && <span className="text-xs text-muted">Protected</span>}
                    {user.role !== "admin" && user.status === "active" && (
                      <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { changeStatus(user, "block"); }}>
                        <Ban size={14} /> Block
                      </button>
                    )}
                    {user.role !== "admin" && user.status === "blocked" && (
                      <button className="btn-gold !px-3 !py-1.5 !text-xs" onClick={function () { changeStatus(user, "unblock"); }}>
                        <CheckCircle2 size={14} /> Unblock
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

export default ManageUsers;
