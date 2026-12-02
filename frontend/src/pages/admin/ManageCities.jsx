// Cities used by donors, hospitals and blood requests. The admin can add, edit and delete them.
import { useEffect, useState } from "react";
import { Plus, Pencil, Save, X, Trash2, MapPin } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import FormField, { inputClass } from "../../components/FormField";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";

const provinces = ["Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Gilgit-Baltistan", "Azad Kashmir"];

// Checks one city form. Returns an object with an error message per field.
function validateCity(form) {
  const errors = {};
  if (form.cityName.trim().length < 2) errors.cityName = "City name must be at least 2 characters";
  if (form.province.trim().length < 2) errors.province = "Province is required";
  return errors;
}

function ManageCities() {
  const [cities, setCities] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Add form
  const [form, setForm] = useState({ cityName: "", province: "" });
  const [formErrors, setFormErrors] = useState({});
  const [adding, setAdding] = useState(false);

  // Row being edited
  const [editingId, setEditingId] = useState("");
  const [editForm, setEditForm] = useState({ cityName: "", province: "" });
  const [editErrors, setEditErrors] = useState({});

  async function loadCities() {
    try {
      const response = await api.get("/cities");
      setCities(response.data.cities);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(function () {
    loadCities();
  }, []);

  async function handleAdd(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const foundErrors = validateCity(form);
    setFormErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    setAdding(true);
    try {
      const response = await api.post("/cities", form);
      setMessage(response.data.message);
      setForm({ cityName: "", province: "" });
      await loadCities();
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setAdding(false);
  }

  function startEdit(city) {
    setEditingId(city._id);
    setEditForm({ cityName: city.cityName, province: city.province });
    setEditErrors({});
  }

  async function handleSaveEdit(city) {
    setMessage("");
    setError("");

    const foundErrors = validateCity(editForm);
    setEditErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    try {
      const response = await api.put("/cities/" + city._id, editForm);
      setMessage(response.data.message);
      setEditingId("");
      await loadCities();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function handleDelete(city) {
    const sure = window.confirm("Delete " + city.cityName + "?");
    if (!sure) return;

    setMessage("");
    setError("");
    try {
      const response = await api.delete("/cities/" + city._id);
      setMessage(response.data.message);
      await loadCities();
    } catch (err) {
      // For example: "This city is used by donors or hospitals and cannot be deleted"
      setError(getErrorMessage(err));
    }
  }

  // Search by city name or province
  const visibleCities = cities.filter(function (city) {
    const text = (city.cityName + " " + city.province).toLowerCase();
    return text.includes(searchText.trim().toLowerCase());
  });

  if (loading) return <Loader text="Loading cities..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Cities</h1>
        <p className="mt-1 text-muted">Cities are used in the registration forms and for donor matching. A city that is in use cannot be deleted.</p>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      <form onSubmit={handleAdd} noValidate className="card">
        <h2 className="mb-4 text-xl font-bold">Add City</h2>
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <FormField label="City Name" required error={formErrors.cityName}>
            <input
              type="text"
              value={form.cityName}
              onChange={function (event) { setForm({ ...form, cityName: event.target.value }); }}
              className={inputClass(formErrors.cityName)}
            />
          </FormField>
          <FormField label="Province" required error={formErrors.province}>
            <input
              type="text"
              list="province-list"
              value={form.province}
              onChange={function (event) { setForm({ ...form, province: event.target.value }); }}
              className={inputClass(formErrors.province)}
            />
          </FormField>
          <div className="sm:pt-6">
            <button type="submit" disabled={adding} className="btn-gold w-full">
              <Plus size={18} /> {adding ? "Adding..." : "Add City"}
            </button>
          </div>
        </div>
        <datalist id="province-list">
          {provinces.map(function (province) {
            return <option key={province} value={province} />;
          })}
        </datalist>
      </form>

      <input
        type="text"
        value={searchText}
        onChange={function (event) { setSearchText(event.target.value); }}
        className={inputClass() + " sm:max-w-sm"}
        placeholder="Search cities"
        aria-label="Search cities"
      />

      {visibleCities.length === 0 ? (
        <div className="card py-12 text-center text-muted">
          <MapPin className="mx-auto mb-3 text-gold" size={36} />
          <p>No cities found.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">City</th>
                <th className="px-4 py-3 font-semibold">Province</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleCities.map(function (city) {
                const isEditing = editingId === city._id;

                return (
                  <tr key={city._id} className="border-t border-gray-200 align-top">
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div>
                          <input
                            type="text"
                            value={editForm.cityName}
                            onChange={function (event) { setEditForm({ ...editForm, cityName: event.target.value }); }}
                            className={inputClass(editErrors.cityName)}
                            aria-label="City name"
                          />
                          {editErrors.cityName && <p className="mt-1 text-xs text-red-600">{editErrors.cityName}</p>}
                        </div>
                      ) : (
                        <span className="font-medium">{city.cityName}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div>
                          <input
                            type="text"
                            list="province-list"
                            value={editForm.province}
                            onChange={function (event) { setEditForm({ ...editForm, province: event.target.value }); }}
                            className={inputClass(editErrors.province)}
                            aria-label="Province"
                          />
                          {editErrors.province && <p className="mt-1 text-xs text-red-600">{editErrors.province}</p>}
                        </div>
                      ) : (
                        city.province
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {isEditing ? (
                          <>
                            <button className="btn-gold !px-3 !py-1.5 !text-xs" onClick={function () { handleSaveEdit(city); }}>
                              <Save size={14} /> Save
                            </button>
                            <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { setEditingId(""); }}>
                              <X size={14} /> Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { startEdit(city); }}>
                              <Pencil size={14} /> Edit
                            </button>
                            <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { handleDelete(city); }}>
                              <Trash2 size={14} /> Delete
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ManageCities;
