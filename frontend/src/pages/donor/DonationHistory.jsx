// All completed donations of this donor
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { History } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../services/helpers";
import { useAuth } from "../../context/AuthContext";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";

function DonationHistory() {
  const { profile } = useAuth(); // profile._id is the donor id
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(
    function () {
      async function loadHistory() {
        try {
          const response = await api.get("/donors/" + profile._id + "/history");
          setDonations(response.data.donations);
        } catch (err) {
          setError(getErrorMessage(err));
        }
        setLoading(false);
      }
      loadHistory();
    },
    [profile._id]
  );

  if (loading) return <Loader text="Loading your donations..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Donation History</h1>
          <p className="mt-1 text-muted">Every donation that a hospital marked as completed.</p>
        </div>
        <p className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          Total donations: <span className="text-gold">{donations.length}</span>
        </p>
      </div>

      <Alert type="error" message={error} />

      {donations.length === 0 && !error ? (
        <div className="card py-12 text-center text-muted">
          <History className="mx-auto mb-3 text-gold" size={36} />
          <p>You have not donated yet.</p>
          <Link to="/donor/requests" className="mt-3 inline-block font-semibold text-gold-dark hover:underline">
            Check your blood requests
          </Link>
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">#</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Hospital</th>
                <th className="px-4 py-3 font-semibold">Blood Group</th>
                <th className="px-4 py-3 font-semibold">Units</th>
              </tr>
            </thead>
            <tbody>
              {donations.map(function (donation, index) {
                return (
                  <tr key={donation._id} className="border-t border-gray-200">
                    <td className="px-4 py-3">{index + 1}</td>
                    <td className="px-4 py-3">{formatDate(donation.donatedOn)}</td>
                    <td className="px-4 py-3 font-medium">{donation.hospital ? donation.hospital.hospitalName : "-"}</td>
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
    </div>
  );
}

export default DonationHistory;
