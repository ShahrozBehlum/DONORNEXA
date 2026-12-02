// Donor registration form (sends the data as FormData because of the photo)
import { useState } from "react";
import { UserPlus } from "lucide-react";
import api, { getErrorMessage, getFieldErrors } from "../services/api";
import { genders } from "../services/constants";
import { calculateAge } from "../services/helpers";
import { validateDonorForm, checkPhotoFile } from "../services/validation";
import FormField, { inputClass } from "./FormField";
import BloodGroupSelect from "./BloodGroupSelect";
import Alert from "./Alert";

// onSuccess is a function given by the Register page
function DonorRegisterForm({ cities, onSuccess }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    cnic: "",
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    weight: "",
    city: "",
    address: "",
    lastDonationDate: "",
    isAvailable: true,
  });
  const [photo, setPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverMessage, setServerMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Runs every time the user types in any field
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

    // 1. Check the form in the browser first
    const foundErrors = validateDonorForm(form);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) {
      return;
    }

    // 2. Build the data to send (FormData can carry files)
    const data = new FormData();
    data.append("role", "donor");
    Object.keys(form).forEach(function (key) {
      data.append(key, form[key]);
    });
    if (photo) {
      data.append("photo", photo);
    }

    // 3. Send it to the backend
    setSubmitting(true);
    try {
      const response = await api.post("/auth/register", data);
      onSuccess(response.data.message);
    } catch (error) {
      setErrors(getFieldErrors(error));
      setServerMessage(getErrorMessage(error));
    }
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <Alert type="error" message={serverMessage} />

      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Full Name" required error={errors.name}>
          <input type="text" name="name" value={form.name} onChange={handleChange} className={inputClass(errors.name)} placeholder="Ahmed Raza" />
        </FormField>

        <FormField label="Email" required error={errors.email}>
          <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass(errors.email)} placeholder="ahmed@example.com" />
        </FormField>

        <FormField label="Password" required error={errors.password} hint="At least 6 characters">
          <input type="password" name="password" value={form.password} onChange={handleChange} className={inputClass(errors.password)} />
        </FormField>

        <FormField label="Confirm Password" required error={errors.confirmPassword}>
          <input type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} className={inputClass(errors.confirmPassword)} />
        </FormField>

        <FormField label="Phone Number" required error={errors.phone} hint="Format: 03XX-XXXXXXX">
          <input type="text" name="phone" value={form.phone} onChange={handleChange} className={inputClass(errors.phone)} placeholder="0300-1234567" />
        </FormField>

        <FormField label="CNIC" required error={errors.cnic} hint="Format: XXXXX-XXXXXXX-X">
          <input type="text" name="cnic" value={form.cnic} onChange={handleChange} className={inputClass(errors.cnic)} placeholder="41000-1234567-1" />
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
              return <option key={gender} value={gender}>{gender}</option>;
            })}
          </select>
        </FormField>

        <FormField label="Blood Group" required error={errors.bloodGroup}>
          <BloodGroupSelect name="bloodGroup" value={form.bloodGroup} onChange={handleChange} error={errors.bloodGroup} />
        </FormField>

        <FormField label="Weight (kg)" required error={errors.weight} hint="You must weigh at least 50 kg to donate">
          <input type="number" name="weight" value={form.weight} onChange={handleChange} className={inputClass(errors.weight)} placeholder="65" />
        </FormField>

        <FormField label="City" required error={errors.city}>
          <select name="city" value={form.city} onChange={handleChange} className={inputClass(errors.city)}>
            <option value="">Select City</option>
            {cities.map(function (city) {
              return <option key={city._id} value={city._id}>{city.cityName}</option>;
            })}
          </select>
        </FormField>

        <FormField label="Last Donation Date" error={errors.lastDonationDate} hint="Leave empty if you have never donated">
          <input type="date" name="lastDonationDate" value={form.lastDonationDate} onChange={handleChange} className={inputClass(errors.lastDonationDate)} />
        </FormField>

        <FormField label="Profile Photo (optional)" error={errors.photo} hint="JPG or PNG, maximum 2 MB">
          <input type="file" accept="image/png, image/jpeg" onChange={handlePhotoChange} className={inputClass(errors.photo)} />
        </FormField>
      </div>

      <FormField label="Address" required error={errors.address}>
        <textarea name="address" rows="2" value={form.address} onChange={handleChange} className={inputClass(errors.address)} placeholder="House no, street, area" />
      </FormField>

      <label className="flex items-center gap-2">
        <input type="checkbox" name="isAvailable" checked={form.isAvailable} onChange={handleChange} className="h-4 w-4 accent-gold" />
        <span className="text-sm">I am available to donate blood</span>
      </label>

      <button type="submit" disabled={submitting} className="btn-gold w-full">
        <UserPlus size={18} /> {submitting ? "Creating account..." : "Register as Donor"}
      </button>
    </form>
  );
}

export default DonorRegisterForm;
