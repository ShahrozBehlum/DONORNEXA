// Register, login and "who am I" functions
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const fs = require("fs");

const User = require("../models/User");
const Donor = require("../models/Donor");
const Hospital = require("../models/Hospital");
const City = require("../models/City");
const createAuditLog = require("../utils/auditLog");
const createNotification = require("../utils/notify");
const { validateDonorFields, validateHospitalFields } = require("../utils/validators");

// Create a JWT token that is valid for 7 days
function createToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// If registration fails, delete the uploaded files so they do not stay on disk
function deleteUploadedFiles(files) {
  if (!files) return;
  const allFiles = [].concat(files.photo || [], files.licenceFile || []);
  allFiles.forEach(function (file) {
    fs.unlink(file.path, function () {});
  });
}

// Load donor/hospital details for a user (used by login and /me)
async function getProfileForUser(user) {
  if (user.role === "donor") {
    return await Donor.findOne({ user: user._id }).populate("city");
  }
  if (user.role === "hospital") {
    return await Hospital.findOne({ user: user._id }).populate("city");
  }
  return null; // admin has no extra profile
}

// POST /api/auth/register  (body.role = "donor" or "hospital")
async function register(req, res) {
  if (req.body.role === "donor") {
    return registerDonor(req, res);
  }
  if (req.body.role === "hospital") {
    return registerHospital(req, res);
  }
  deleteUploadedFiles(req.files);
  return res.status(400).json({ message: "Role must be donor or hospital" });
}

// ---------- Donor registration ----------
async function registerDonor(req, res) {
  try {
    const body = req.body;

    // 1. Validate input
    const errors = validateDonorFields(body);
    if (Object.keys(errors).length > 0) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    // 2. Check that the city exists
    const city = await City.findById(body.city);
    if (!city) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "Selected city not found", errors: { city: "Selected city not found" } });
    }

    // 3. Check duplicate email and CNIC
    const emailExists = await User.findOne({ email: body.email.toLowerCase().trim() });
    if (emailExists) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "Email is already registered", errors: { email: "Email is already registered" } });
    }
    const cnicExists = await Donor.findOne({ cnic: body.cnic });
    if (cnicExists) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "CNIC is already registered", errors: { cnic: "CNIC is already registered" } });
    }

    // 4. Create the user account (password is hashed)
    const hashedPassword = await bcrypt.hash(body.password, 10);
    const user = await User.create({
      name: body.name.trim(),
      email: body.email.toLowerCase().trim(),
      password: hashedPassword,
      role: "donor",
    });

    // 5. Create the donor profile
    let photoPath = "";
    if (req.files && req.files.photo) {
      photoPath = "uploads/photos/" + req.files.photo[0].filename;
    }

    try {
      await Donor.create({
        user: user._id,
        phone: body.phone,
        cnic: body.cnic,
        dateOfBirth: body.dateOfBirth,
        gender: body.gender,
        bloodGroup: body.bloodGroup,
        weight: Number(body.weight),
        city: body.city,
        address: body.address.trim(),
        lastDonationDate: body.lastDonationDate ? body.lastDonationDate : null,
        photo: photoPath,
        isAvailable: body.isAvailable === "false" ? false : true,
      });
    } catch (profileError) {
      // Donor profile failed, so remove the user we just created
      await User.findByIdAndDelete(user._id);
      deleteUploadedFiles(req.files);
      throw profileError;
    }

    await createAuditLog(user._id, "User Registration", "User", "", "donor", req);

    return res.status(201).json({ message: "Registration successful. You can login now." });
  } catch (error) {
    deleteUploadedFiles(req.files);
    console.log(error);
    return res.status(500).json({ message: "Registration failed. Please try again." });
  }
}

// ---------- Hospital registration ----------
async function registerHospital(req, res) {
  try {
    const body = req.body;

    // 1. Validate input
    const errors = validateHospitalFields(body);
    if (!req.files || !req.files.licenceFile) {
      errors.licenceFile = "Licence document (PDF) is required";
    }
    if (Object.keys(errors).length > 0) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "Please fix the errors in the form", errors: errors });
    }

    // 2. Check city
    const city = await City.findById(body.city);
    if (!city) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "Selected city not found", errors: { city: "Selected city not found" } });
    }

    // 3. Check duplicate email and licence number
    const emailExists = await User.findOne({ email: body.email.toLowerCase().trim() });
    if (emailExists) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "Email is already registered", errors: { email: "Email is already registered" } });
    }
    const licenceExists = await Hospital.findOne({ licenceNumber: body.licenceNumber.trim() });
    if (licenceExists) {
      deleteUploadedFiles(req.files);
      return res.status(400).json({ message: "Licence number is already registered", errors: { licenceNumber: "Licence number is already registered" } });
    }

    // 4. Create user (name = hospital name)
    const hashedPassword = await bcrypt.hash(body.password, 10);
    const user = await User.create({
      name: body.name.trim(),
      email: body.email.toLowerCase().trim(),
      password: hashedPassword,
      role: "hospital",
    });

    // 5. Create hospital profile. Status is automatically "pending".
    try {
      await Hospital.create({
        user: user._id,
        hospitalName: body.name.trim(),
        licenceNumber: body.licenceNumber.trim(),
        licenceFile: "uploads/licences/" + req.files.licenceFile[0].filename,
        phone: body.phone,
        city: body.city,
        address: body.address.trim(),
      });
    } catch (profileError) {
      await User.findByIdAndDelete(user._id);
      deleteUploadedFiles(req.files);
      throw profileError;
    }

    await createAuditLog(user._id, "User Registration", "User", "", "hospital", req);

    // Tell every admin that a hospital is waiting for verification
    const admins = await User.find({ role: "admin" });
    for (let i = 0; i < admins.length; i++) {
      await createNotification(admins[i]._id, "New hospital registered: " + body.name.trim() + ". Verification is pending.");
    }

    return res.status(201).json({
      message: "Registration successful. Your hospital is pending admin verification.",
    });
  } catch (error) {
    deleteUploadedFiles(req.files);
    console.log(error);
    return res.status(500).json({ message: "Registration failed. Please try again." });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const email = req.body.email;
    const password = req.body.password;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // Find the user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Compare password with the hash stored in the database
    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.status === "blocked") {
      return res.status(403).json({ message: "Your account has been blocked by the admin" });
    }

    const token = createToken(user._id);
    const profile = await getProfileForUser(user);

    await createAuditLog(user._id, "Login", "User", "", user.role, req);

    return res.json({
      message: "Login successful",
      token: token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, status: user.status },
      profile: profile,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Login failed. Please try again." });
  }
}

// GET /api/auth/me  (needs token)
async function getMe(req, res) {
  try {
    const profile = await getProfileForUser(req.user);
    return res.json({ user: req.user, profile: profile });
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Could not load your account" });
  }
}

module.exports = { register, registerDonor, registerHospital, login, getMe };
