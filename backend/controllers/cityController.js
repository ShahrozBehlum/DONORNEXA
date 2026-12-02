// Cities: everyone can read the list, only admin can add/edit/delete
const City = require("../models/City");
const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const createAuditLog = require("../utils/auditLog");
const { escapeRegex } = require("../utils/pagination");

// GET /api/cities  (public - needed by the registration forms)
async function getCities(req, res) {
  try {
    const cities = await City.find().sort({ cityName: 1 });
    res.json({ cities: cities });
  } catch (error) {
    res.status(500).json({ message: "Could not load cities" });
  }
}

// POST /api/cities  (admin)
async function addCity(req, res) {
  try {
    const cityName = (req.body.cityName || "").trim();
    const province = (req.body.province || "").trim();

    if (cityName.length < 2 || province.length < 2) {
      return res.status(400).json({ message: "City name and province are required" });
    }

    // escapeRegex makes special characters (like brackets) safe inside the search pattern
    const exists = await City.findOne({ cityName: new RegExp("^" + escapeRegex(cityName) + "$", "i") });
    if (exists) return res.status(400).json({ message: "This city already exists" });

    const city = await City.create({ cityName: cityName, province: province });
    await createAuditLog(req.user._id, "City Added", "City", "", cityName, req);
    res.status(201).json({ message: "City added", city: city });
  } catch (error) {
    res.status(500).json({ message: "Could not add city" });
  }
}

// PUT /api/cities/:id  (admin)
async function updateCity(req, res) {
  try {
    const city = await City.findById(req.params.id);
    if (!city) return res.status(404).json({ message: "City not found" });

    const cityName = (req.body.cityName || "").trim();
    const province = (req.body.province || "").trim();
    if (cityName.length < 2 || province.length < 2) {
      return res.status(400).json({ message: "City name and province are required" });
    }

    const oldName = city.cityName;
    city.cityName = cityName;
    city.province = province;
    await city.save();

    await createAuditLog(req.user._id, "City Updated", "City", oldName, cityName, req);
    res.json({ message: "City updated", city: city });
  } catch (error) {
    // Error code 11000 = duplicate city name
    if (error.code === 11000) return res.status(400).json({ message: "This city already exists" });
    res.status(400).json({ message: "Could not update city" });
  }
}

// DELETE /api/cities/:id  (admin) - a city that is in use cannot be deleted
async function deleteCity(req, res) {
  try {
    const city = await City.findById(req.params.id);
    if (!city) return res.status(404).json({ message: "City not found" });

    const donorCount = await Donor.countDocuments({ city: city._id });
    const hospitalCount = await Hospital.countDocuments({ city: city._id });
    if (donorCount > 0 || hospitalCount > 0) {
      return res.status(400).json({ message: "This city is used by donors or hospitals and cannot be deleted" });
    }

    await City.findByIdAndDelete(city._id);
    await createAuditLog(req.user._id, "City Deleted", "City", city.cityName, "", req);
    res.json({ message: "City deleted" });
  } catch (error) {
    res.status(400).json({ message: "Could not delete city" });
  }
}

module.exports = { getCities, addCity, updateCity, deleteCity };
