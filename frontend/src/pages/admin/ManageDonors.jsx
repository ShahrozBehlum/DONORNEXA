// All donors. The admin can search, filter by blood group and city, block, unblock and delete.
import { useEffect, useState } from "react";
import { Search, Ban, CheckCircle2, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../services/helpers";
import { inputClass } from "../../components/FormField";
import BloodGroupSelect from "../../components/BloodGroupSelect";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";

function ManageDonors() {
  const [donors, setDonors] = useState([]);
  const [cities, setCities] = useState([]);
  const [filters, setFilters] = useState({ bloodGroup: "", city: "", sort: "" });
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadDonors() {
    try {
      const params = { page: page, limit: 10 };
      if (search) params.search = search;
      if (filters.bloodGroup) params.bloodGroup = filters.bloodGroup;
      if (filters.city) params.city = filters.city;
      if (filters.sort) params.sort = filters.sort;

      const response = await api.get("/admin/donors", { params: params });
      setDonors(response.data.donors);
      setTotalPages(response.data.totalPages);
      setTotal(response.data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(
    function () {
      loadDonors();
    },
    [page, filters, search]
  );

  // The city list is needed once, for the city filter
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

  function handleSearch(event) {
    event.preventDefault();
    setSearch(searchText.trim());
    setPage(1);
  }

  function handleFilterChange(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
    setPage(1);
  }

  // Block / unblock works on the USER account of the donor
  async function changeStatus(donor, action) {
    const sure = window.confirm("Do you want to " + action + " " + donor.user.name + "?");
    if (!sure) return;

    setMessage("");
    setError("");
    try {
      const response = await api.put("/admin/users/" + donor.user._id + "/" + action);
      setMessage(response.data.message + " (" + donor.user.name + ")");
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadDonors();
  }

  async function handleDelete(donor) {
    const sure = window.confirm("Delete " + donor.user.name + " permanently? This also removes their account and notifications.");
    if (!sure) return;

    setMessage("");
    setError("");
    try {
      const response = await api.delete("/donors/" + donor._id);
      setMessage(response.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    await loadDonors();
  }

  if (loading) return <Loader text="Loading donors..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Donors</h1>
        <p className="mt-1 text-muted">{total} donor(s) found.</p>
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
            aria-label="Search donors"
          />
          <button type="submit" className="btn-dark !px-4" aria-label="Search">
            <Search size={18} />
          </button>
        </form>

        <BloodGroupSelect name="bloodGroup" value={filters.bloodGroup} onChange={handleFilterChange} firstOption="All Blood Groups" />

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

        <select name="sort" value={filters.sort} onChange={handleFilterChange} className={inputClass()} aria-label="Sort donors">
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="donations">Most donations</option>
        </select>
      </div>

      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-ink text-white">
            <tr>
              <th className="px-4 py-3 font-semibold">Donor</th>
              <th className="px-4 py-3 font-semibold">Blood</th>
              <th className="px-4 py-3 font-semibold">City</th>
              <th className="px-4 py-3 font-semibold">Phone</th>
              <th className="px-4 py-3 font-semibold">Donations</th>
              <th className="px-4 py-3 font-semibold">Last Donation</th>
              <th className="px-4 py-3 font-semibold">Available</th>
              <th className="px-4 py-3 font-semibold">Account</th>
              <th className="px-4 py-3 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {donors.length === 0 && (
              <tr>
                <td colSpan="9" className="px-4 py-10 text-center text-muted">No donors found.</td>
              </tr>
            )}
            {donors.map(function (donor) {
              const isActive = donor.user.status === "active";

              return (
                <tr key={donor._id} className="border-t border-gray-200 align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium">{donor.user.name}</p>
                    <p className="break-all text-xs text-muted">{donor.user.email}</p>
                  </td>
                  <td className="px-4 py-3 font-bold">{donor.bloodGroup}</td>
                  <td className="px-4 py-3">{donor.city ? donor.city.cityName : "-"}</td>
                  <td className="px-4 py-3">{donor.phone}</td>
                  <td className="px-4 py-3">{donor.totalDonations}</td>
                  <td className="px-4 py-3">{formatDate(donor.lastDonationDate)}</td>
                  <td className="px-4 py-3">{donor.isAvailable ? "Yes" : "No"}</td>
                  <td className="px-4 py-3">
                    <span className={"rounded-full px-3 py-1 text-xs font-semibold " + (isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800")}>
                      {donor.user.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      {isActive ? (
                        <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { changeStatus(donor, "block"); }}>
                          <Ban size={14} /> Block
                        </button>
                      ) : (
                        <button className="btn-gold !px-3 !py-1.5 !text-xs" onClick={function () { changeStatus(donor, "unblock"); }}>
                          <CheckCircle2 size={14} /> Unblock
                        </button>
                      )}
                      <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { handleDelete(donor); }}>
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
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

export default ManageDonors;
