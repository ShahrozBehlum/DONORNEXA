// All hospitals. The admin checks the licence document and approves or rejects each hospital.
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, Eye, FileText, CheckCircle2, XCircle } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../services/helpers";
import { inputClass } from "../../components/FormField";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Modal from "../../components/Modal";
import Pagination from "../../components/Pagination";
import StatusBadge from "../../components/StatusBadge";

const statusTabs = [
  { label: "All", value: "" },
  { label: "Pending", value: "pending" },
  { label: "Verified", value: "verified" },
  { label: "Rejected", value: "rejected" },
];

// One box inside the details popup
function Detail({ label, value }) {
  return (
    <div className="rounded-xl bg-mist p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 break-words font-semibold text-ink">{value}</p>
    </div>
  );
}

function ManageHospitals() {
  // The dashboard link opens this page with ?status=pending
  const [searchParams] = useSearchParams();

  const [hospitals, setHospitals] = useState([]);
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [sort, setSort] = useState("");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Details popup
  const [selected, setSelected] = useState(null); // the hospital shown in the popup
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [popupError, setPopupError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadHospitals() {
    try {
      const params = { page: page, limit: 10 };
      if (search) params.search = search;
      if (status) params.status = status;
      if (sort) params.sort = sort;

      const response = await api.get("/admin/hospitals", { params: params });
      setHospitals(response.data.hospitals);
      setTotalPages(response.data.totalPages);
      setTotal(response.data.total);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(
    function () {
      loadHospitals();
    },
    [page, status, sort, search]
  );

  function handleSearch(event) {
    event.preventDefault();
    setSearch(searchText.trim());
    setPage(1);
  }

  function changeStatusTab(value) {
    setStatus(value);
    setPage(1);
  }

  function openDetails(hospital) {
    setSelected(hospital);
    setShowRejectBox(false);
    setRejectReason("");
    setPopupError("");
  }

  function closeDetails() {
    setSelected(null);
  }

  // Opens the licence PDF. The file is protected, so it is downloaded with the login token
  // and then shown from the browser memory.
  async function handleViewLicence() {
    setPopupError("");
    // Open the new tab first (browsers block pop-ups that open after a delay)
    const newTab = window.open("", "_blank");
    if (!newTab) {
      setPopupError("Your browser blocked the new tab. Please allow pop-ups for this site and try again.");
      return;
    }

    try {
      const response = await api.get("/hospitals/" + selected._id + "/licence", { responseType: "blob" });
      const pdfFile = new Blob([response.data], { type: "application/pdf" });
      newTab.location.href = URL.createObjectURL(pdfFile);
    } catch (err) {
      newTab.close();
      setPopupError("Could not open the licence document. The file may be missing.");
    }
  }

  async function handleApprove() {
    setBusy(true);
    setPopupError("");
    try {
      const response = await api.put("/hospitals/" + selected._id + "/verify");
      setMessage(response.data.message + " (" + selected.hospitalName + ")");
      closeDetails();
      await loadHospitals();
    } catch (err) {
      setPopupError(getErrorMessage(err));
    }
    setBusy(false);
  }

  async function handleReject() {
    setBusy(true);
    setPopupError("");
    try {
      const response = await api.put("/hospitals/" + selected._id + "/reject", { reason: rejectReason.trim() });
      setMessage(response.data.message + " (" + selected.hospitalName + ")");
      closeDetails();
      await loadHospitals();
    } catch (err) {
      setPopupError(getErrorMessage(err));
    }
    setBusy(false);
  }

  function tabClass(active) {
    if (active) return "rounded-full bg-gold px-4 py-1.5 text-sm font-semibold text-ink";
    return "rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-muted shadow-sm hover:text-ink";
  }

  if (loading) return <Loader text="Loading hospitals..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Hospitals</h1>
        <p className="mt-1 text-muted">{total} hospital(s) found. Hospitals cannot create blood requests until you verify them.</p>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      <div className="flex flex-wrap gap-2">
        {statusTabs.map(function (tab) {
          return (
            <button key={tab.label} className={tabClass(status === tab.value)} onClick={function () { changeStatusTab(tab.value); }}>
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="card grid gap-3 sm:grid-cols-3">
        <form onSubmit={handleSearch} className="flex gap-2 sm:col-span-2">
          <input
            type="text"
            value={searchText}
            onChange={function (event) { setSearchText(event.target.value); }}
            className={inputClass()}
            placeholder="Search by hospital name or licence number"
            aria-label="Search hospitals"
          />
          <button type="submit" className="btn-dark !px-4" aria-label="Search">
            <Search size={18} />
          </button>
        </form>

        <select value={sort} onChange={function (event) { setSort(event.target.value); setPage(1); }} className={inputClass()} aria-label="Sort hospitals">
          <option value="">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name (A to Z)</option>
        </select>
      </div>

      <div className="card overflow-x-auto !p-0">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-ink text-white">
            <tr>
              <th className="px-4 py-3 font-semibold">Hospital</th>
              <th className="px-4 py-3 font-semibold">Licence No.</th>
              <th className="px-4 py-3 font-semibold">City</th>
              <th className="px-4 py-3 font-semibold">Registered</th>
              <th className="px-4 py-3 font-semibold">Verification</th>
              <th className="px-4 py-3 font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {hospitals.length === 0 && (
              <tr>
                <td colSpan="6" className="px-4 py-10 text-center text-muted">No hospitals found.</td>
              </tr>
            )}
            {hospitals.map(function (hospital) {
              return (
                <tr key={hospital._id} className="border-t border-gray-200 align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium">{hospital.hospitalName}</p>
                    <p className="break-all text-xs text-muted">{hospital.user ? hospital.user.email : ""}</p>
                  </td>
                  <td className="px-4 py-3">{hospital.licenceNumber}</td>
                  <td className="px-4 py-3">{hospital.city ? hospital.city.cityName : "-"}</td>
                  <td className="px-4 py-3">{formatDate(hospital.createdAt)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={hospital.verificationStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <button className="btn-dark !px-3 !py-1.5 !text-xs" onClick={function () { openDetails(hospital); }}>
                      <Eye size={14} /> Details
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      {/* Details popup */}
      {selected && (
        <Modal title={selected.hospitalName} onClose={closeDetails}>
          <div className="space-y-4">
            <Alert type="error" message={popupError} />

            <div className="flex items-center gap-2">
              <StatusBadge status={selected.verificationStatus} />
              <span className="text-sm text-muted">Account: {selected.user ? selected.user.status : "-"}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Detail label="Email" value={selected.user ? selected.user.email : "-"} />
              <Detail label="Phone" value={selected.phone} />
              <Detail label="City" value={selected.city ? selected.city.cityName : "-"} />
              <Detail label="Licence Number" value={selected.licenceNumber} />
              <Detail label="Trust Score" value={selected.trustScore + " / 100"} />
              <Detail label="Cancelled Requests" value={selected.cancellationCount} />
              <div className="sm:col-span-2">
                <Detail label="Address" value={selected.address} />
              </div>
            </div>

            <button className="btn-outline" onClick={handleViewLicence}>
              <FileText size={18} /> View Licence Document (PDF)
            </button>

            {/* Approve / Reject */}
            {!showRejectBox ? (
              <div className="flex flex-wrap gap-3 border-t border-gray-200 pt-4">
                {selected.verificationStatus !== "verified" && (
                  <button className="btn-gold" disabled={busy} onClick={handleApprove}>
                    <CheckCircle2 size={18} /> {busy ? "Please wait..." : "Approve Hospital"}
                  </button>
                )}
                {selected.verificationStatus !== "rejected" && (
                  <button className="btn-dark" disabled={busy} onClick={function () { setShowRejectBox(true); }}>
                    <XCircle size={18} /> Reject Hospital
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3 border-t border-gray-200 pt-4">
                <label className="block">
                  <span className="mb-1 block text-sm font-medium">Reason for rejection (optional, the hospital will see it)</span>
                  <textarea
                    rows="2"
                    maxLength="200"
                    value={rejectReason}
                    onChange={function (event) { setRejectReason(event.target.value); }}
                    className={inputClass()}
                  />
                </label>
                <div className="flex gap-3">
                  <button className="btn-dark" disabled={busy} onClick={handleReject}>
                    {busy ? "Please wait..." : "Confirm Rejection"}
                  </button>
                  <button className="btn-outline" disabled={busy} onClick={function () { setShowRejectBox(false); }}>
                    Back
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export default ManageHospitals;
