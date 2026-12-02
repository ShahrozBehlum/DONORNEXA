// One page for two jobs:
//   /hospital/requests/new          -> create a new blood request
//   /hospital/requests/:id/edit     -> edit an existing request
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Send, Save, ArrowLeft } from "lucide-react";
import api, { getErrorMessage, getFieldErrors } from "../../services/api";
import { urgencyLevels } from "../../services/constants";
import { toDateTimeLocal } from "../../services/helpers";
import { validateRequestForm } from "../../services/validation";
import FormField, { inputClass } from "../../components/FormField";
import BloodGroupSelect from "../../components/BloodGroupSelect";
import VerificationNotice from "../../components/VerificationNotice";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";

function CreateBloodRequest() {
  const { id } = useParams(); // has a value only on the edit page
  const isNew = !id;
  const navigate = useNavigate();

  const [form, setForm] = useState({
    bloodGroup: "",
    unitsNeeded: "",
    urgency: "",
    requiredBy: "",
    city: "",
    ward: "",
    notes: "",
  });
  const [cities, setCities] = useState([]);
  const [verificationStatus, setVerificationStatus] = useState("verified");
  const [savedRequest, setSavedRequest] = useState(null); // request being edited
  const [errors, setErrors] = useState({});
  const [serverMessage, setServerMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(
    function () {
      async function loadData() {
        try {
          const cityResponse = await api.get("/cities");
          setCities(cityResponse.data.cities);

          // Fresh verification status (the admin may have verified the hospital just now)
          const hospitalResponse = await api.get("/hospitals/me");
          setVerificationStatus(hospitalResponse.data.hospital.verificationStatus);

          if (isNew) {
            // New request: the hospital's own city is the default
            const hospitalCity = hospitalResponse.data.hospital.city;
            setForm(function (oldForm) {
              return { ...oldForm, city: hospitalCity ? hospitalCity._id : "" };
            });
          } else {
            // Edit: fill the form with the saved request
            const requestResponse = await api.get("/requests/" + id);
            const request = requestResponse.data.request;
            setSavedRequest(request);
            setForm({
              bloodGroup: request.bloodGroup,
              unitsNeeded: request.unitsNeeded,
              urgency: request.urgency,
              requiredBy: toDateTimeLocal(request.requiredBy),
              city: request.city ? request.city._id : "",
              ward: request.ward || "",
              notes: request.notes || "",
            });
          }
        } catch (error) {
          setServerMessage(getErrorMessage(error));
        }
        setLoading(false);
      }
      loadData();
    },
    [id, isNew]
  );

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerMessage("");

    const foundErrors = validateRequestForm(form, isNew);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    // The date input gives local time. Send it to the server as a standard date.
    const data = { ...form, requiredBy: new Date(form.requiredBy).toISOString() };

    setSubmitting(true);
    try {
      let response;
      if (isNew) {
        response = await api.post("/requests", data);
      } else {
        response = await api.put("/requests/" + id, data);
      }
      navigate("/hospital/requests", { state: { message: response.data.message } });
      return;
    } catch (error) {
      setErrors(getFieldErrors(error));
      setServerMessage(getErrorMessage(error));
    }
    setSubmitting(false);
  }

  if (loading) return <Loader text="Loading..." />;

  const canSubmit = verificationStatus === "verified";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{isNew ? "Create Blood Request" : "Edit Blood Request"}</h1>
        <Link to="/hospital/requests" className="btn-outline !py-2">
          <ArrowLeft size={16} /> My Requests
        </Link>
      </div>

      <VerificationNotice status={verificationStatus} />

      {canSubmit && (
        <form onSubmit={handleSubmit} noValidate className="card space-y-5">
          <Alert type="error" message={serverMessage} />

          {!isNew && (
            <p className="rounded-lg bg-mist p-3 text-sm text-muted">
              Blood group and city cannot be changed. If they are wrong, cancel this request and create a new one.
              {savedRequest && savedRequest.unitsAllocated > 0 && " " + savedRequest.unitsAllocated + " donor(s) already accepted, so units cannot be lower than that."}
            </p>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Blood Group" required error={errors.bloodGroup}>
              <BloodGroupSelect name="bloodGroup" value={form.bloodGroup} onChange={handleChange} error={errors.bloodGroup} disabled={!isNew} />
            </FormField>

            <FormField label="Units Needed" required error={errors.unitsNeeded} hint="From 1 to 20 units">
              <input type="number" name="unitsNeeded" value={form.unitsNeeded} onChange={handleChange} className={inputClass(errors.unitsNeeded)} />
            </FormField>

            <FormField label="Urgency" required error={errors.urgency} hint="You can have at most 3 open Critical requests">
              <select name="urgency" value={form.urgency} onChange={handleChange} className={inputClass(errors.urgency)}>
                <option value="">Select Urgency</option>
                {urgencyLevels.map(function (level) {
                  return (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  );
                })}
              </select>
            </FormField>

            <FormField label="Required By (date and time)" required error={errors.requiredBy}>
              <input
                type="datetime-local"
                name="requiredBy"
                value={form.requiredBy}
                min={toDateTimeLocal(new Date())}
                onChange={handleChange}
                className={inputClass(errors.requiredBy)}
              />
            </FormField>

            <FormField label="City" required error={errors.city}>
              <select name="city" value={form.city} onChange={handleChange} disabled={!isNew} className={inputClass(errors.city)}>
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

            <FormField label="Ward" error={errors.ward} hint="For example: Emergency Ward, ICU">
              <input type="text" name="ward" value={form.ward} onChange={handleChange} className={inputClass(errors.ward)} />
            </FormField>
          </div>

          <FormField label="Additional Notes" error={errors.notes} hint="Do not write the patient's name. Maximum 300 characters.">
            <textarea name="notes" rows="3" value={form.notes} onChange={handleChange} className={inputClass(errors.notes)} />
          </FormField>

          <button type="submit" disabled={submitting} className="btn-gold">
            {isNew ? <Send size={18} /> : <Save size={18} />}
            {submitting ? "Saving..." : isNew ? "Create Request" : "Save Changes"}
          </button>
        </form>
      )}
    </div>
  );
}

export default CreateBloodRequest;
