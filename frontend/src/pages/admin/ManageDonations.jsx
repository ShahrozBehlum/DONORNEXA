// All completed donations in the system (admin view)
import { useEffect, useState } from "react";
import { Droplet } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../services/helpers";
import BloodGroupSelect from "../../components/BloodGroupSelect";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Pagination from "../../components/Pagination";

function ManageDonations() {
  const [donations, setDonations] = useState([]);
  const [bloodGroup, setBloodGroup] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(
    function () {
      async function loadDonations() {
        try {
          const params = { page: page, limit: 10 };
          if (bloodGroup) params.bloodGroup = bloodGroup;

          const response = await api.get("/donations", { params: params });
          setDonations(response.data.donations);
          setTotalPages(response.data.totalPages);
          setTotal(response.data.total);
        } catch (err) {
          setError(getErrorMessage(err));
        }
        setLoading(false);
      }
      loadDonations();
    },
    [page, bloodGroup]
  );

  if (loading) return <Loader text="Loading donations..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Donations</h1>
        <p className="mt-1 text-muted">{total} completed donation(s). A donation is created when a hospital marks it as completed.</p>
      </div>

      <Alert type="error" message={error} />

      <div className="w-full sm:w-64">
        <BloodGroupSelect
          name="bloodGroup"
          value={bloodGroup}
          onChange={function (event) {
            setBloodGroup(event.target.value);
            setPage(1);
          }}
          firstOption="All Blood Groups"
        />
      </div>

      {donations.length === 0 ? (
        <div className="card py-12 text-center text-muted">
          <Droplet className="mx-auto mb-3 text-gold" size={36} />
          <p>No donations found.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Donor</th>
                <th className="px-4 py-3 font-semibold">Hospital</th>
                <th className="px-4 py-3 font-semibold">Blood Group</th>
                <th className="px-4 py-3 font-semibold">Units</th>
              </tr>
            </thead>
            <tbody>
              {donations.map(function (donation) {
                const donorName = donation.donor && donation.donor.user ? donation.donor.user.name : "Deleted donor";
                const hospitalName = donation.hospital ? donation.hospital.hospitalName : "Deleted hospital";

                return (
                  <tr key={donation._id} className="border-t border-gray-200">
                    <td className="px-4 py-3">{formatDate(donation.donatedOn)}</td>
                    <td className="px-4 py-3 font-medium">{donorName}</td>
                    <td className="px-4 py-3">{hospitalName}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink">{donation.bloodGroup}</span>
                    </td>
                    <td className="px-4 py-3">{donation.units}</td>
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

export default ManageDonations;
