// Blood inventory APIs. A hospital manages its own stock; admin can manage any.
const BloodInventory = require("../models/BloodInventory");
const Hospital = require("../models/Hospital");
const createAuditLog = require("../utils/auditLog");
const { bloodGroups } = require("../utils/validators");

// Checks the "units" value (whole number, 0 to 1000)
function isValidUnits(value) {
  const units = Number(value);
  return Number.isInteger(units) && units >= 0 && units <= 1000;
}

// Can this user change this inventory row?
async function canChangeInventory(req, inventory) {
  if (req.user.role === "admin") return true;
  const hospital = await Hospital.findOne({ user: req.user._id });
  return hospital && String(hospital._id) === String(inventory.hospital);
}

// GET /api/inventory   optional: ?bloodGroup=A+  and (admin) ?hospital=<id>
async function getInventory(req, res) {
  try {
    const filter = {};

    if (req.user.role === "hospital") {
      const hospital = await Hospital.findOne({ user: req.user._id });
      if (!hospital) return res.status(404).json({ message: "Hospital profile not found" });
      filter.hospital = hospital._id;
    } else if (req.query.hospital) {
      filter.hospital = req.query.hospital;
    }

    if (req.query.bloodGroup) filter.bloodGroup = req.query.bloodGroup;

    const inventory = await BloodInventory.find(filter)
      .populate("hospital", "hospitalName")
      .sort({ bloodGroup: 1 });

    res.json({ inventory: inventory });
  } catch (error) {
    res.status(500).json({ message: "Could not load inventory" });
  }
}

// POST /api/inventory   body: { bloodGroup, unitsAvailable, hospital (admin only) }
async function addInventory(req, res) {
  try {
    const body = req.body;
    const errors = {};

    if (!bloodGroups.includes(body.bloodGroup)) errors.bloodGroup = "Please select a blood group";
    if (!isValidUnits(body.unitsAvailable)) errors.unitsAvailable = "Units must be a whole number from 0 to 1000";

    // Which hospital? A hospital user = own hospital. Admin must send the hospital id.
    let hospital;
    if (req.user.role === "admin") {
      hospital = body.hospital ? await Hospital.findById(body.hospital) : null;
      if (!hospital) errors.hospital = "Please select a hospital";
    } else {
      hospital = await Hospital.findOne({ user: req.user._id });
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    const exists = await BloodInventory.findOne({ hospital: hospital._id, bloodGroup: body.bloodGroup });
    if (exists) {
      return res.status(400).json({ message: body.bloodGroup + " already exists in inventory. Please update it instead.", errors: { bloodGroup: "Already in inventory" } });
    }

    const inventory = await BloodInventory.create({
      hospital: hospital._id,
      bloodGroup: body.bloodGroup,
      unitsAvailable: Number(body.unitsAvailable),
    });

    await createAuditLog(req.user._id, "Inventory Added", "BloodInventory", "", body.bloodGroup + ": " + body.unitsAvailable, req);
    res.status(201).json({ message: "Inventory added", inventory: inventory });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Could not add inventory" });
  }
}

// PUT /api/inventory/:id   body: { unitsAvailable }
async function updateInventory(req, res) {
  try {
    const inventory = await BloodInventory.findById(req.params.id);
    if (!inventory) return res.status(404).json({ message: "Inventory record not found" });
    if (!(await canChangeInventory(req, inventory))) return res.status(403).json({ message: "Not allowed" });

    if (!isValidUnits(req.body.unitsAvailable)) {
      return res.status(400).json({ message: "Units must be a whole number from 0 to 1000", errors: { unitsAvailable: "Units must be a whole number from 0 to 1000" } });
    }

    const oldUnits = inventory.unitsAvailable;
    inventory.unitsAvailable = Number(req.body.unitsAvailable);
    await inventory.save();

    await createAuditLog(req.user._id, "Inventory Updated", "BloodInventory", inventory.bloodGroup + ": " + oldUnits, inventory.bloodGroup + ": " + inventory.unitsAvailable, req);
    res.json({ message: "Inventory updated", inventory: inventory });
  } catch (error) {
    res.status(400).json({ message: "Could not update inventory" });
  }
}

// DELETE /api/inventory/:id
async function deleteInventory(req, res) {
  try {
    const inventory = await BloodInventory.findById(req.params.id);
    if (!inventory) return res.status(404).json({ message: "Inventory record not found" });
    if (!(await canChangeInventory(req, inventory))) return res.status(403).json({ message: "Not allowed" });

    await BloodInventory.findByIdAndDelete(inventory._id);
    await createAuditLog(req.user._id, "Inventory Deleted", "BloodInventory", inventory.bloodGroup, "", req);
    res.json({ message: "Inventory record deleted" });
  } catch (error) {
    res.status(400).json({ message: "Could not delete inventory" });
  }
}

module.exports = { getInventory, addInventory, updateInventory, deleteInventory };
