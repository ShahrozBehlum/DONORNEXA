// APIs that anyone can call without login
const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const BloodRequest = require("../models/BloodRequest");
const Donation = require("../models/Donation");
const ContactMessage = require("../models/ContactMessage");
const expireOldRequests = require("../utils/requestExpiry");
const { emailRegex } = require("../utils/validators");

// GET /api/public/stats  (numbers for the home page)
async function getStats(req, res) {
  try {
    await expireOldRequests();

    const totalDonors = await Donor.countDocuments();
    const activeRequests = await BloodRequest.countDocuments({
      status: { $in: ["Open", "Partially Fulfilled"] },
      requiredBy: { $gt: new Date() },
    });
    const verifiedHospitals = await Hospital.countDocuments({ verificationStatus: "verified" });
    const successfulDonations = await Donation.countDocuments();

    res.json({ totalDonors, activeRequests, verifiedHospitals, successfulDonations });
  } catch (error) {
    res.status(500).json({ message: "Could not load statistics" });
  }
}

// POST /api/public/contact
async function submitContact(req, res) {
  try {
    const { name, email, subject, message } = req.body;
    const errors = {};

    if (!name || name.trim().length < 3) errors.name = "Name must be at least 3 characters";
    if (!email || !emailRegex.test(email.trim())) errors.email = "Enter a valid email address";
    if (!subject || subject.trim().length < 3) errors.subject = "Subject must be at least 3 characters";
    if (!message || message.trim().length < 10) errors.message = "Message must be at least 10 characters";

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    await ContactMessage.create({
      name: name.trim(), email: email.trim(), subject: subject.trim(), message: message.trim(),
    });
    res.status(201).json({ message: "Thank you! Your message has been sent." });
  } catch (error) {
    res.status(500).json({ message: "Could not send your message" });
  }
}

module.exports = { getStats, submitContact };
