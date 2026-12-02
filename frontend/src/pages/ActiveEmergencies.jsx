import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { getErrorMessage } from "../services/api";
import { urgencyLevels } from "../services/constants";
import BloodGroupSelect from "../components/BloodGroupSelect";
import EmergencyCard from "../components/EmergencyCard";
import FormField, { inputClass } from "../components/FormField";
import Loader from "../components/Loader";
import Alert from "../components/Alert";

function ActiveEmergencies() {
  // The home page can send us here with ?bloodGroup=A%2B
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    bloodGroup: searchParams.get("bloodGroup") || "",
    city: "",
    urgency: "",
  });
  const [cities, setCities] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Load the city list once (for the City filter)
  useEffect(function () {
    async function loadCities() {
      try {
        const response = await api.get("/cities");
        setCities(response.data.cities);
      } catch (error) {
        console.log("Could not load cities");
      }
    }
    loadCities();
  }, []);

  // Load requests again every time a filter changes
  useEffect(
    function () {
      async function loadRequests() {
        setLoading(true);
        setErrorMessage("");
        try {
          const response = await api.get("/requests/public", { params: filters });
          setRequests(response.data.requests);
        } catch (error) {
          setErrorMessage(getErrorMessage(error));
        }
        setLoading(false);
      }
      loadRequests();
    },
    [filters]
  );

  function handleFilterChange(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  function clearFilters() {
    setFilters({ bloodGroup: "", city: "", urgency: "" });
  }

  return (
    <div>
      <section className="bg-mist py-14">
        <div className="page-container">
          <h1 className="text-4xl font-bold">Active Emergencies</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            These patients need blood now. To protect privacy, we show only the blood group, city, urgency, units, and time left.
          </p>
        </div>
      </section>

      <section className="page-container py-10">
        {/* Filters */}
        <div className="card grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-end">
          <FormField label="Blood Group">
            <BloodGroupSelect name="bloodGroup" value={filters.bloodGroup} onChange={handleFilterChange} firstOption="All Blood Groups" />
          </FormField>

          <FormField label="City">
            <select name="city" value={filters.city} onChange={handleFilterChange} className={inputClass()}>
              <option value="">All Cities</option>
              {cities.map(function (city) {
                return <option key={city._id} value={city._id}>{city.cityName}</option>;
              })}
            </select>
          </FormField>

          <FormField label="Urgency">
            <select name="urgency" value={filters.urgency} onChange={handleFilterChange} className={inputClass()}>
              <option value="">All Levels</option>
              {urgencyLevels.map(function (level) {
                return <option key={level} value={level}>{level}</option>;
              })}
            </select>
          </FormField>

          <button onClick={clearFilters} className="btn-outline">Clear filters</button>
        </div>

        <div className="mt-6">
          <Alert type="error" message={errorMessage} />
        </div>

        {loading ? (
          <Loader text="Loading emergency requests..." />
        ) : requests.length === 0 ? (
          <p className="mt-8 rounded-2xl bg-mist p-10 text-center text-muted">
            No active requests match your filters. Try clearing them.
          </p>
        ) : (
          <>
            <p className="mt-6 text-sm text-muted">{requests.length} active request(s)</p>
            <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {requests.map(function (request) {
                return <EmergencyCard key={request._id} request={request} />;
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default ActiveEmergencies;
