// Hospital profile: view details, verification status, and edit the profile
import { useEffect, useState } from "react";
import { Pencil, Save, X } from "lucide-react";
import api, { getErrorMessage, getFieldErrors } from "../../services/api";
import { formatDate } from "../../services/helpers";
import { validateHospitalProfileForm } from "../../services/validation";
import { useAuth } from "../../context/AuthContext";
import FormField, { inputClass } from "../../components/FormField";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import StatusBadge from "../../components/StatusBadge";
import VerificationNotice from "../../components/VerificationNotice";

// One box of the details list
function Detail({ label, value }) {
  return (
    <div className="rounded-xl bg-mist p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 break-words font-semibold text-ink">{value}</p>
    </div>
  );
}

function HospitalProfile() {
  const { refreshProfile } = useAuth();
  const [hospital, setHospital] = useState(null);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false); // false = view mode, true = edit form
  const [form, setForm] = useState({ hospitalName: "", phone: "", city: "", address: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadHospital() {
    try {
      const response = await api.get("/hospitals/me");
      setHospital(response.data.hospital);
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(function () {
    async function loadData() {
      await loadHospital();
      try {
        const cityResponse = await api.get("/cities");
        setCities(cityResponse.data.cities);
      } catch (err) {
        setServerError(getErrorMessage(err));
      }
    }
    loadData();
  }, []);

  // Open the edit form with the saved values
  function startEditing() {
    setForm({
      hospitalName: hospital.hospitalName,
      phone: hospital.phone,
      city: hospital.city ? hospital.city._id : "",
      address: hospital.address,
    });
    setErrors({});
    setMessage("");
    setServerError("");
    setEditing(true);
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSave(event) {
    event.preventDefault();
    setServerError("");

    const foundErrors = validateHospitalProfileForm(form);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    setSaving(true);
    try {
      const response = await api.put("/hospitals/" + hospital._id, form);
      setMessage(response.data.message);
      setEditing(false);
      await loadHospital();
      await refreshProfile();
    } catch (err) {
      setErrors(getFieldErrors(err));
      setServerError(getErrorMessage(err));
    }
    setSaving(false);
  }

  if (loading) return <Loader text="Loading hospital profile..." />;
  if (!hospital) return <Alert type="error" message={serverError || "Could not load the profile"} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Hospital Profile</h1>
        {!editing && (
          <button className="btn-gold" onClick={startEditing}>
            <Pencil size={16} /> Edit Profile
          </button>
        )}
      </div>

      <Alert type="success" message={message} />
      <VerificationNotice status={hospital.verificationStatus} />

      {!editing ? (
        <div className="card">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-bold">{hospital.hospitalName}</h2>
            <StatusBadge status={hospital.verificationStatus} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Email" value={hospital.user ? hospital.user.email : "-"} />
            <Detail label="Phone" value={hospital.phone} />
            <Detail label="City" value={hospital.city ? hospital.city.cityName + ", " + hospital.city.province : "-"} />
            <Detail label="Licence Number" value={hospital.licenceNumber} />
            <Detail label="Trust Score" value={hospital.trustScore + " / 100"} />
            <Detail label="Cancelled Requests" value={hospital.cancellationCount} />
            <Detail label="Registered On" value={formatDate(hospital.createdAt)} />
            <div className="sm:col-span-2">
              <Detail label="Address" value={hospital.address} />
            </div>
          </div>
          <p className="mt-4 text-xs text-muted">
            Your trust score goes down by 5 points every time you cancel a request. Licence number and verification status can only be changed by the admin.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSave} noValidate className="card space-y-5">
          <Alert type="error" message={serverError} />

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Hospital Name" required error={errors.hospitalName}>
              <input type="text" name="hospitalName" value={form.hospitalName} onChange={handleChange} className={inputClass(errors.hospitalName)} />
            </FormField>

            <FormField label="Phone Number" required error={errors.phone} hint="Format: 03XX-XXXXXXX">
              <input type="text" name="phone" value={form.phone} onChange={handleChange} className={inputClass(errors.phone)} />
            </FormField>

            <FormField label="City" required error={errors.city}>
              <select name="city" value={form.city} onChange={handleChange} className={inputClass(errors.city)}>
                <option value="">Select City</option>
                {cities.map(function (city) {
                  return (
                    <option key={city._id} value={city._id}>
                      {city.cityName}
                    </option>
                  );
                })}
              </select>
            </FormField>

            <FormField label="Licence Number" hint="Cannot be changed">
              <input type="text" value={hospital.licenceNumber} readOnly disabled className={inputClass()} />
            </FormField>
          </div>

          <FormField label="Address" required error={errors.address}>
            <textarea name="address" rows="2" value={form.address} onChange={handleChange} className={inputClass(errors.address)} />
          </FormField>

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="btn-gold">
              <Save size={18} /> {saving ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={function () {
                setEditing(false);
              }}
            >
              <X size={18} /> Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default HospitalProfile;
