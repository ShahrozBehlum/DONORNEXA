import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";
import DonorRegisterForm from "../components/DonorRegisterForm";
import HospitalRegisterForm from "../components/HospitalRegisterForm";
import Alert from "../components/Alert";

function Register() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // /register?role=hospital opens the hospital tab
  const [role, setRole] = useState(searchParams.get("role") === "hospital" ? "hospital" : "donor");
  const [cities, setCities] = useState([]);
  const [cityError, setCityError] = useState("");

  // Both forms need the city list
  useEffect(function () {
    async function loadCities() {
      try {
        const response = await api.get("/cities");
        setCities(response.data.cities);
      } catch (error) {
        setCityError("Could not load the city list. Please refresh the page.");
      }
    }
    loadCities();
  }, []);

  // Called by the forms when registration works
  function handleSuccess(message) {
    navigate("/login", { state: { message: message } });
  }

  function tabClass(tabRole) {
    if (role === tabRole) return "flex-1 rounded-full bg-gold py-2.5 font-semibold text-ink";
    return "flex-1 rounded-full py-2.5 font-semibold text-muted hover:text-ink";
  }

  return (
    <section className="bg-mist py-12">
      <div className="mx-auto w-full max-w-3xl px-4">
        <div className="card">
          <h1 className="text-3xl font-bold">Create your account</h1>
          <p className="mt-1 text-sm text-muted">
            Already registered?{" "}
            <Link to="/login" className="font-semibold text-ink underline hover:text-gold-dark">
              Login
            </Link>
          </p>

          {/* Role tabs */}
          <div className="mt-6 flex gap-2 rounded-full bg-mist p-1" role="tablist">
            <button type="button" role="tab" aria-selected={role === "donor"} className={tabClass("donor")} onClick={function () { setRole("donor"); }}>
              I am a Donor
            </button>
            <button type="button" role="tab" aria-selected={role === "hospital"} className={tabClass("hospital")} onClick={function () { setRole("hospital"); }}>
              I am a Hospital
            </button>
          </div>

          <div className="mt-6">
            <Alert type="error" message={cityError} />
          </div>

          <div className="mt-4">
            {role === "donor" ? (
              <DonorRegisterForm cities={cities} onSuccess={handleSuccess} />
            ) : (
              <HospitalRegisterForm cities={cities} onSuccess={handleSuccess} />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Register;
