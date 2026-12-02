// Hospital registration form (licence PDF is uploaded)
import { useState } from "react";
import { Building2 } from "lucide-react";
import api, { getErrorMessage, getFieldErrors } from "../services/api";
import { validateHospitalForm, checkLicenceFile } from "../services/validation";
import FormField, { inputClass } from "./FormField";
import Alert from "./Alert";

function HospitalRegisterForm({ cities, onSuccess }) {
  const [form, setForm] = useState({
    name: "", // hospital name
    email: "",
    password: "",
    confirmPassword: "",
    licenceNumber: "",
    phone: "",
    city: "",
    address: "",
  });
  const [licenceFile, setLicenceFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverMessage, setServerMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  function handleFileChange(event) {
    const file = event.target.files[0] || null;
    setLicenceFile(file);
    setErrors({ ...errors, licenceFile: file ? checkLicenceFile(file) : "" });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerMessage("");

    const foundErrors = validateHospitalForm(form);
    const fileError = checkLicenceFile(licenceFile);
    if (fileError) {
      foundErrors.licenceFile = fileError;
    }
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) {
      return;
    }

    const data = new FormData();
    data.append("role", "hospital");
    Object.keys(form).forEach(function (key) {
      data.append(key, form[key]);
    });
    data.append("licenceFile", licenceFile);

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
      <Alert type="success" message="After registration your account stays Pending until the admin verifies your licence." />

      <div className="grid gap-4 md:grid-cols-2">
        <FormField label="Hospital Name" required error={errors.name}>
          <input type="text" name="name" value={form.name} onChange={handleChange} className={inputClass(errors.name)} placeholder="City General Hospital" />
        </FormField>

        <FormField label="Email" required error={errors.email}>
          <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass(errors.email)} placeholder="info@hospital.com" />
        </FormField>

        <FormField label="Password" required error={errors.password} hint="At least 6 characters">
          <input type="password" name="password" value={form.password} onChange={handleChange} className={inputClass(errors.password)} />
        </FormField>

        <FormField label="Confirm Password" required error={errors.confirmPassword}>
          <input type="password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} className={inputClass(errors.confirmPassword)} />
        </FormField>

        <FormField label="Licence Number" required error={errors.licenceNumber}>
          <input type="text" name="licenceNumber" value={form.licenceNumber} onChange={handleChange} className={inputClass(errors.licenceNumber)} placeholder="HCC-2024-001" />
        </FormField>

        <FormField label="Licence Document (PDF)" required error={errors.licenceFile} hint="PDF only, maximum 5 MB">
          <input type="file" accept="application/pdf" onChange={handleFileChange} className={inputClass(errors.licenceFile)} />
        </FormField>

        <FormField label="Phone Number" required error={errors.phone} hint="Format: 03XX-XXXXXXX">
          <input type="text" name="phone" value={form.phone} onChange={handleChange} className={inputClass(errors.phone)} placeholder="0300-1234567" />
        </FormField>

        <FormField label="City" required error={errors.city}>
          <select name="city" value={form.city} onChange={handleChange} className={inputClass(errors.city)}>
            <option value="">Select City</option>
            {cities.map(function (city) {
              return <option key={city._id} value={city._id}>{city.cityName}</option>;
            })}
          </select>
        </FormField>
      </div>

      <FormField label="Address" required error={errors.address}>
        <textarea name="address" rows="2" value={form.address} onChange={handleChange} className={inputClass(errors.address)} placeholder="Hospital address" />
      </FormField>

      <button type="submit" disabled={submitting} className="btn-gold w-full">
        <Building2 size={18} /> {submitting ? "Creating account..." : "Register Hospital"}
      </button>
    </form>
  );
}

export default HospitalRegisterForm;
