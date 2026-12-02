// Blood inventory of the hospital: view, search by blood group, add, update units, delete
import { useEffect, useState } from "react";
import { Plus, Pencil, Save, X, Trash2, Package } from "lucide-react";
import api, { getErrorMessage, getFieldErrors } from "../../services/api";
import { formatDateTime } from "../../services/helpers";
import { validateUnits } from "../../services/validation";
import FormField, { inputClass } from "../../components/FormField";
import BloodGroupSelect from "../../components/BloodGroupSelect";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";

function BloodInventory() {
  const [inventory, setInventory] = useState([]);
  const [searchGroup, setSearchGroup] = useState(""); // search by blood group
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // "Add inventory" form
  const [form, setForm] = useState({ bloodGroup: "", unitsAvailable: "" });
  const [formErrors, setFormErrors] = useState({});
  const [adding, setAdding] = useState(false);

  // Row that is being edited
  const [editingId, setEditingId] = useState("");
  const [editUnits, setEditUnits] = useState("");
  const [editError, setEditError] = useState("");

  async function loadInventory() {
    try {
      const response = await api.get("/inventory");
      setInventory(response.data.inventory);
    } catch (err) {
      setError(getErrorMessage(err));
    }
    setLoading(false);
  }

  useEffect(function () {
    loadInventory();
  }, []);

  function handleFormChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  // Add a new blood group to the inventory
  async function handleAdd(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const foundErrors = {};
    if (!form.bloodGroup) foundErrors.bloodGroup = "Please select a blood group";
    const unitsError = validateUnits(form.unitsAvailable);
    if (unitsError) foundErrors.unitsAvailable = unitsError;
    setFormErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    setAdding(true);
    try {
      const response = await api.post("/inventory", form);
      setMessage(response.data.message);
      setForm({ bloodGroup: "", unitsAvailable: "" });
      await loadInventory();
    } catch (err) {
      setFormErrors(getFieldErrors(err));
      setError(getErrorMessage(err));
    }
    setAdding(false);
  }

  function startEdit(row) {
    setEditingId(row._id);
    setEditUnits(row.unitsAvailable);
    setEditError("");
  }

  // Save the new number of units
  async function handleSaveEdit(row) {
    const unitsError = validateUnits(editUnits);
    setEditError(unitsError);
    if (unitsError) return;

    setMessage("");
    setError("");
    try {
      const response = await api.put("/inventory/" + row._id, { unitsAvailable: editUnits });
      setMessage(response.data.message);
      setEditingId("");
      await loadInventory();
    } catch (err) {
      setEditError(getErrorMessage(err));
    }
  }

  async function handleDelete(row) {
    const sure = window.confirm("Delete the " + row.bloodGroup + " inventory record?");
    if (!sure) return;

    setMessage("");
    setError("");
    try {
      const response = await api.delete("/inventory/" + row._id);
      setMessage(response.data.message);
      await loadInventory();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  // Search by blood group
  const visibleRows = inventory.filter(function (row) {
    return !searchGroup || row.bloodGroup === searchGroup;
  });

  // Total of all units in the list
  let totalUnits = 0;
  visibleRows.forEach(function (row) {
    totalUnits = totalUnits + row.unitsAvailable;
  });

  if (loading) return <Loader text="Loading inventory..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Blood Inventory</h1>
        <p className="mt-1 text-muted">Units of blood your hospital has in stock. Completed donations add 1 unit automatically.</p>
      </div>

      <Alert type="success" message={message} />
      <Alert type="error" message={error} />

      {/* Add form */}
      <form onSubmit={handleAdd} noValidate className="card">
        <h2 className="mb-4 text-xl font-bold">Add Blood Group</h2>
        <div className="grid items-start gap-4 sm:grid-cols-3">
          <FormField label="Blood Group" required error={formErrors.bloodGroup}>
            <BloodGroupSelect name="bloodGroup" value={form.bloodGroup} onChange={handleFormChange} error={formErrors.bloodGroup} />
          </FormField>
          <FormField label="Available Units" required error={formErrors.unitsAvailable}>
            <input type="number" name="unitsAvailable" value={form.unitsAvailable} onChange={handleFormChange} className={inputClass(formErrors.unitsAvailable)} />
          </FormField>
          <div className="sm:pt-6">
            <button type="submit" disabled={adding} className="btn-gold w-full">
              <Plus size={18} /> {adding ? "Adding..." : "Add"}
            </button>
          </div>
        </div>
      </form>

      {/* Search + total */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-full sm:w-64">
          <BloodGroupSelect name="searchGroup" value={searchGroup} onChange={function (event) { setSearchGroup(event.target.value); }} firstOption="All Blood Groups" />
        </div>
        <p className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          Total units: <span className="text-gold">{totalUnits}</span>
        </p>
      </div>

      {visibleRows.length === 0 ? (
        <div className="card py-12 text-center text-muted">
          <Package className="mx-auto mb-3 text-gold" size={36} />
          <p>No inventory records found.</p>
        </div>
      ) : (
        <div className="card overflow-x-auto !p-0">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="bg-ink text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Blood Group</th>
                <th className="px-4 py-3 font-semibold">Available Units</th>
                <th className="px-4 py-3 font-semibold">Last Updated</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(function (row) {
                const isEditing = editingId === row._id;

                return (
                  <tr key={row._id} className="border-t border-gray-200 align-top">
                    <td className="px-4 py-3 text-base font-bold">{row.bloodGroup}</td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <div>
                          <input
                            type="number"
                            value={editUnits}
                            onChange={function (event) { setEditUnits(event.target.value); }}
                            className={inputClass(editError) + " !w-28"}
                            aria-label={"Units of " + row.bloodGroup}
                          />
                          {editError && <p className="mt-1 text-xs text-red-600">{editError}</p>}
                        </div>
                      ) : (
                        <span className={"text-lg font-bold " + (row.unitsAvailable === 0 ? "text-red-600" : "")}>{row.unitsAvailable}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-muted">{formatDateTime(row.updatedAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {isEditing ? (
                          <>
                            <button className="btn-gold !px-3 !py-1.5 !text-xs" onClick={function () { handleSaveEdit(row); }}>
                              <Save size={14} /> Save
                            </button>
                            <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { setEditingId(""); }}>
                              <X size={14} /> Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { startEdit(row); }}>
                              <Pencil size={14} /> Update
                            </button>
                            <button className="btn-outline !px-3 !py-1.5 !text-xs" onClick={function () { handleDelete(row); }}>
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

export default BloodInventory;
