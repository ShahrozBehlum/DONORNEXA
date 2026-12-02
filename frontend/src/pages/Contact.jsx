import { useState } from "react";
import { Mail, Phone, MapPin, Send } from "lucide-react";
import api, { getErrorMessage, getFieldErrors } from "../services/api";
import { validateContactForm } from "../services/validation";
import FormField, { inputClass } from "../components/FormField";
import Alert from "../components/Alert";

function Contact() {
  const emptyForm = { name: "", email: "", subject: "", message: "" };
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");

    const foundErrors = validateContactForm(form);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/public/contact", form);
      setSuccessMessage(response.data.message);
      setForm(emptyForm); // clear the form
    } catch (error) {
      setErrors(getFieldErrors(error));
      setErrorMessage(getErrorMessage(error));
    }
    setSubmitting(false);
  }

  return (
    <div>
      <section className="bg-mist py-14">
        <div className="page-container">
          <h1 className="text-4xl font-bold">Contact Us</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">Have a question or a suggestion? Send us a message and we will reply by email.</p>
        </div>
      </section>

      <section className="page-container grid gap-10 py-14 lg:grid-cols-3">
        <div className="space-y-6">
          <div className="flex gap-3">
            <MapPin className="shrink-0 text-gold" />
            <div>
              <h2 className="text-base font-semibold">Address</h2>
              <p className="text-sm text-muted">Hyderabad, Sindh, Pakistan</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Phone className="shrink-0 text-gold" />
            <div>
              <h2 className="text-base font-semibold">Phone</h2>
              <p className="text-sm text-muted">0300-0000000</p>
            </div>
          </div>
          <div className="flex gap-3">
            <Mail className="shrink-0 text-gold" />
            <div>
              <h2 className="text-base font-semibold">Email</h2>
              <p className="text-sm text-muted">support@donornexa.pk</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="card space-y-4 lg:col-span-2">
          <Alert type="success" message={successMessage} />
          <Alert type="error" message={errorMessage} />

          <div className="grid gap-4 md:grid-cols-2">
            <FormField label="Name" required error={errors.name}>
              <input type="text" name="name" value={form.name} onChange={handleChange} className={inputClass(errors.name)} />
            </FormField>
            <FormField label="Email" required error={errors.email}>
              <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass(errors.email)} />
            </FormField>
          </div>

          <FormField label="Subject" required error={errors.subject}>
            <input type="text" name="subject" value={form.subject} onChange={handleChange} className={inputClass(errors.subject)} />
          </FormField>

          <FormField label="Message" required error={errors.message}>
            <textarea name="message" rows="5" value={form.message} onChange={handleChange} className={inputClass(errors.message)} />
          </FormField>

          <button type="submit" disabled={submitting} className="btn-gold">
            <Send size={18} /> {submitting ? "Sending..." : "Send message"}
          </button>
        </form>
      </section>
    </div>
  );
}

export default Contact;
