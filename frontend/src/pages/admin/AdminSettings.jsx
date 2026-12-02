// System settings. Right now only one: the donation cool-down (days between two donations).
import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import FormField, { inputClass } from "../../components/FormField";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";

function AdminSettings() {
  const [cooldownDays, setCooldownDays] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(function () {
    async function loadSettings() {
      try {
        const response = await api.get("/admin/settings");
        setCooldownDays(response.data.cooldownDays);
      } catch (err) {
        setError(getErrorMessage(err));
      }
      setLoading(false);
    }
    loadSettings();
  }, []);

  async function handleSave(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const days = Number(cooldownDays);
    if (!Number.isInteger(days) || days < 1 || days > 365) {
      setFieldError("Enter a whole number from 1 to 365");
      return;
    }
    setFieldError("");

    setSaving(true);
    try {
      const response = await api.put("/admin/settings", { cooldownDays: days });
      setMessage(response.data.message);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setSaving(false);
  }

  if (loading) return <Loader text="Loading settings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-muted">Rules that apply to the whole system.</p>
      </div>

      <form onSubmit={handleSave} noValidate className="card max-w-xl space-y-5">
        <Alert type="success" message={message} />
        <Alert type="error" message={error} />

        <FormField label="Donation cool-down (days)" required error={fieldError} hint="A donor must wait this many days after a donation. The default is 90.">
          <input
            type="number"
            value={cooldownDays}
            onChange={function (event) { setCooldownDays(event.target.value); }}
            className={inputClass(fieldError)}
          />
        </FormField>

        <button type="submit" disabled={saving} className="btn-gold">
          <Save size={18} /> {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}

export default AdminSettings;
