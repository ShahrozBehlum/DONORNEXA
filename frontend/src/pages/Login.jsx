import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import api, { getErrorMessage } from "../services/api";
import { dashboardPaths } from "../services/constants";
import { validateLoginForm } from "../services/validation";
import { useAuth } from "../context/AuthContext";
import FormField, { inputClass } from "../components/FormField";
import Alert from "../components/Alert";

function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Message sent by the Register page ("Registration successful...")
  const successMessage = location.state ? location.state.message : "";

  // Already logged in? Go straight to the dashboard
  if (user) {
    return <Navigate to={dashboardPaths[user.role]} replace />;
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    const foundErrors = validateLoginForm(form);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/auth/login", form);
      const data = response.data;

      login(data.token, data.user, data.profile); // save the user
      navigate(dashboardPaths[data.user.role]); // open the right dashboard
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
    setSubmitting(false);
  }

  return (
    <section className="bg-mist py-14">
      <div className="mx-auto w-full max-w-md px-4">
        <div className="card">
          <h1 className="text-3xl font-bold">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Login to your DonorNexa account.</p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <Alert type="success" message={successMessage} />
            <Alert type="error" message={errorMessage} />

            <FormField label="Email" error={errors.email}>
              <input type="email" name="email" value={form.email} onChange={handleChange} className={inputClass(errors.email)} autoComplete="email" />
            </FormField>

            <FormField label="Password" error={errors.password}>
              <input type="password" name="password" value={form.password} onChange={handleChange} className={inputClass(errors.password)} autoComplete="current-password" />
            </FormField>

            <button type="submit" disabled={submitting} className="btn-gold w-full">
              <LogIn size={18} /> {submitting ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            New to DonorNexa?{" "}
            <Link to="/register" className="font-semibold text-ink underline hover:text-gold-dark">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export default Login;
