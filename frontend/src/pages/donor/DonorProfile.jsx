// Shows the donor's full profile. The "Edit Profile" button opens the edit page.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Pencil } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import { formatDate } from "../../services/helpers";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import Avatar from "../../components/Avatar";
import BadgeList from "../../components/BadgeList";

// One row of the details list
function Detail({ label, value }) {
  return (
    <div className="rounded-xl bg-mist p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 break-words font-semibold text-ink">{value}</p>
    </div>
  );
}

function DonorProfile() {
  const location = useLocation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Message sent by the Edit page ("Profile updated successfully")
  const successMessage = location.state ? location.state.message : "";

  useEffect(function () {
    async function loadProfile() {
      try {
        const response = await api.get("/donors/me/dashboard");
        setData(response.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
      setLoading(false);
    }
    loadProfile();
  }, []);

  if (loading) return <Loader text="Loading your profile..." />;
  if (!data) return <Alert type="error" message={error || "Could not load the profile"} />;

  const donor = data.donor;
  let eligibleAgain = "Eligible now";
  if (data.eligibleAgainOn && new Date(data.eligibleAgainOn) > new Date()) {
    eligibleAgain = formatDate(data.eligibleAgainOn);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">My Profile</h1>
        <Link to="/donor/profile/edit" className="btn-gold">
          <Pencil size={16} /> Edit Profile
        </Link>
      </div>

      <Alert type="success" message={successMessage} />

      <div className="card">
        <div className="flex flex-wrap items-center gap-5">
          <Avatar photo={donor.photo} name={data.name} size="h-24 w-24" />
          <div>
            <h2 className="text-2xl font-bold">{data.name}</h2>
            <p className="text-muted">{data.email}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-gold px-3 py-1 text-sm font-semibold text-ink">{donor.bloodGroup}</span>
              <span
                className={
                  "rounded-full px-3 py-1 text-sm font-semibold " + (donor.isAvailable ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-800")
                }
              >
                {donor.isAvailable ? "Available" : "Not available"}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="Phone" value={donor.phone} />
          <Detail label="CNIC" value={donor.cnic} />
          <Detail label="Date of Birth" value={formatDate(donor.dateOfBirth)} />
          <Detail label="Age" value={data.age + " years"} />
          <Detail label="Gender" value={donor.gender} />
          <Detail label="Weight" value={donor.weight + " kg"} />
          <Detail label="City" value={donor.city ? donor.city.cityName + ", " + donor.city.province : "-"} />
          <Detail label="Last Donation" value={formatDate(donor.lastDonationDate)} />
          <Detail label="Eligible Again" value={eligibleAgain} />
          <Detail label="Total Donations" value={data.totalDonations} />
          <div className="sm:col-span-2">
            <Detail label="Address" value={donor.address} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="mb-4 text-xl font-bold">Earned Badges</h2>
        <BadgeList badges={data.badges} />
      </div>
    </div>
  );
}

export default DonorProfile;
