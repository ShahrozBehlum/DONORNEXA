// Edit the donor profile (details + profile photo)
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Save, ArrowLeft } from "lucide-react";
import api, { getErrorMessage, getFieldErrors } from "../../services/api";
import { genders } from "../../services/constants";
import { calculateAge } from "../../services/helpers";
import { validateDonorProfileForm, checkPhotoFile } from "../../services/validation";
import { useAuth } from "../../context/AuthContext";
import FormField, { inputClass } from "../../components/FormField";
import BloodGroupSelect from "../../components/BloodGroupSelect";
import Avatar from "../../components/Avatar";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";

// Date from the server looks like 2000-05-20T00:00:00.000Z. The date input needs 2000-05-20
function toInputDate(date) {
  if (!date) return "";
  return String(date).slice(0, 10);
}

function EditDonorProfile() {
  const { refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [donor, setDonor] = useState(null); // current saved data (cnic, photo...)
  const [email, setEmail] = useState(""); // login email (cannot be changed)
  const [form, setForm] = useState(null); // values inside the form fields
  const [cities, setCities] = useState([]);
  const [photo, setPhoto] = useState(null); // new photo chosen by the user
  const [errors, setErrors] = useState({});
  const [serverMessage, setServerMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Load the current profile and the city list
  useEffect(function () {
    async function loadData() {
      try {
        const profileResponse = await api.get("/donors/me/dashboard");
        const cityResponse = await api.get("/cities");

        const savedDonor = profileResponse.data.donor;
        setDonor(savedDonor);
        setEmail(profileResponse.data.email);
        setCities(cityResponse.data.cities);
        setForm({
          name: profileResponse.data.name,
          phone: savedDonor.phone,
          dateOfBirth: toInputDate(savedDonor.dateOfBirth),
          gender: savedDonor.gender,
          bloodGroup: savedDonor.bloodGroup,
          weight: savedDonor.weight,
          city: savedDonor.city ? savedDonor.city._id : "",
          address: savedDonor.address,
          lastDonationDate: toInputDate(savedDonor.lastDonationDate),
          isAvailable: savedDonor.isAvailable,
        });
      } catch (error) {
        setServerMessage(getErrorMessage(error));
      }
      setLoading(false);
    }
    loadData();
  }, []);

  function handleChange(event) {
    const name = event.target.name;
    let value = event.target.value;
    if (event.target.type === "checkbox") {
      value = event.target.checked;
    }
    setForm({ ...form, [name]: value });
  }

  function handlePhotoChange(event) {
    const file = event.target.files[0];
    const photoError = checkPhotoFile(file);
    if (photoError) {
      setErrors({ ...errors, photo: photoError });
      setPhoto(null);
      event.target.value = "";
    } else {
      setErrors({ ...errors, photo: "" });
      setPhoto(file || null);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerMessage("");

    // 1. Check in the browser first
    const foundErrors = validateDonorProfileForm(form);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) {
      return;
    }

    // 2. Build the data (FormData can carry the photo file)
    const data = new FormData();
    Object.keys(form).forEach(function (key) {
      data.append(key, form[key]);
    });
    if (photo) {
      data.append("photo", photo);
    }

    // 3. Send to the backend
    setSubmitting(true);
    try {
      const response = await api.put("/donors/" + donor._id, data);
      await refreshProfile(); // so the new name shows everywhere
      navigate("/donor/profile", { state: { message: response.data.message } });
      return;
    } catch (error) {
      setErrors(getFieldErrors(error));
      setServerMessage(getErrorMessage(error));
    }
    setSubmitting(false);
  }

  if (loading) return <Loader text="Loading your profile..." />;
  if (!form) return <Alert type="error" message={serverMessage || "Could not load the profile"} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Edit Profile</h1>
        <Link to="/donor/profile" className="btn-outline !py-2">
          <ArrowLeft size={16} /> Back to Profile
        </Link>
      </div>

      <form onSubmit={handleSubmit} noValidate className="card space-y-5">
        <Alert type="error" message={serverMessage} />

        {/* Photo */}
        <div className="flex flex-wrap items-center gap-5">
          <Avatar photo={donor.photo} name={form.name} size="h-20 w-20" />
          <div className="min-w-0 flex-1">
            <FormField label="Profile Photo" error={errors.photo} hint="JPG or PNG, maximum 2 MB. Leave empty to keep your current photo.">
              <input type="file" accept="image/png, image/jpeg" onChange={handlePhotoChange} className={inputClass(errors.photo)} />
            </FormField>
            {photo && <p className="mt-1 text-sm text-green-700">New photo selected: {photo.name}</p>}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <FormField label="Full Name" required error={errors.name}>
            <input type="text" name="name" value={form.name} onChange={handleChange} className={inputClass(errors.name)} />
          </FormField>

          <FormField label="Email" hint="Email cannot be changed">
            <input type="text" value={email} readOnly disabled className={inputClass()} />
          </FormField>

          <FormField label="Phone Number" required error={errors.phone} hint="Format: 03XX-XXXXXXX">
            <input type="text" name="phone" value={form.phone} onChange={handleChange} className={inputClass(errors.phone)} />
          </FormField>

          <FormField label="CNIC" hint="CNIC cannot be changed">
            <input type="text" value={donor.cnic} readOnly disabled className={inputClass()} />
          </FormField>

          <FormField label="Date of Birth" required error={errors.dateOfBirth}>
            <input type="date" name="dateOfBirth" value={form.dateOfBirth} onChange={handleChange} className={inputClass(errors.dateOfBirth)} />
          </FormField>

          <FormField label="Age" hint="Calculated from your date of birth">
            <input type="text" value={calculateAge(form.dateOfBirth)} readOnly disabled className={inputClass()} />
          </FormField>

          <FormField label="Gender" required error={errors.gender}>
            <select name="gender" value={form.gender} onChange={handleChange} className={inputClass(errors.gender)}>
              <option value="">Select Gender</option>
              {genders.map(function (gender) {
                return (
                  <option key={gender} value={gender}>
                    {gender}
                  </option>
                );
              })}
            </select>
          </FormField>

          <FormField label="Blood Group" required error={errors.bloodGroup}>
            <BloodGroupSelect name="bloodGroup" value={form.bloodGroup} onChange={handleChange} error={errors.bloodGroup} />
          </FormField>

          <FormField label="Weight (kg)" required error={errors.weight} hint="You must weigh at least 50 kg to donate">
            <input type="number" name="weight" value={form.weight} onChange={handleChange} className={inputClass(errors.weight)} />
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

          <FormField label="Last Donation Date" error={errors.lastDonationDate} hint="Leave empty if you have never donated">
            <input type="date" name="lastDonationDate" value={form.lastDonationDate} onChange={handleChange} className={inputClass(errors.lastDonationDate)} />
          </FormField>
        </div>

        <FormField label="Address" required error={errors.address}>
          <textarea name="address" rows="2" value={form.address} onChange={handleChange} className={inputClass(errors.address)} />
        </FormField>

        <label className="flex items-center gap-2">
          <input type="checkbox" name="isAvailable" checked={form.isAvailable} onChange={handleChange} className="h-4 w-4 accent-gold" />
          <span className="text-sm">I am available to donate blood</span>
        </label>

        <button type="submit" disabled={submitting} className="btn-gold">
          <Save size={18} /> {submitting ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}

export default EditDonorProfile;
