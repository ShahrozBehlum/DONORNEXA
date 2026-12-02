// Simple validation helpers used by the controllers.
// The frontend validates too, but the backend NEVER trusts the frontend.

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

// Regular expressions
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cnicRegex = /^\d{5}-\d{7}-\d$/; // XXXXX-XXXXXXX-X
const phoneRegex = /^03\d{2}-\d{7}$/; // 03XX-XXXXXXX
const nameRegex = /^[A-Za-z .'-]{3,50}$/;

// Calculate age in years from a date of birth
function calculateAge(dateOfBirth) {
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDifference = today.getMonth() - birth.getMonth();

  // If birthday has not come yet this year, subtract one year
  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birth.getDate())) {
    age = age - 1;
  }
  return age;
}

// Check fields common to donor and hospital registration.
// Returns an object like { email: "Invalid email" }. Empty object = no errors.
function validateCommonFields(body) {
  const errors = {};

  if (!body.name || !nameRegex.test(body.name.trim())) {
    errors.name = "Name must be 3-50 letters";
  }
  if (!body.email || !emailRegex.test(body.email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (!body.password || body.password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }
  if (body.password !== body.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }
  if (!body.phone || !phoneRegex.test(body.phone)) {
    errors.phone = "Phone must be in format 03XX-XXXXXXX";
  }
  if (!body.city) {
    errors.city = "Please select a city";
  }
  if (!body.address || body.address.trim().length < 5) {
    errors.address = "Address must be at least 5 characters";
  }
  return errors;
}

// Extra checks for donors only
function validateDonorFields(body) {
  const errors = validateCommonFields(body);

  if (!body.cnic || !cnicRegex.test(body.cnic)) {
    errors.cnic = "CNIC must be in format XXXXX-XXXXXXX-X";
  }

  if (!body.dateOfBirth || isNaN(new Date(body.dateOfBirth))) {
    errors.dateOfBirth = "Enter a valid date of birth";
  } else {
    const age = calculateAge(body.dateOfBirth);
    if (age < 18 || age > 60) {
      errors.dateOfBirth = "Donor age must be between 18 and 60 years";
    }
  }

  if (!["Male", "Female", "Other"].includes(body.gender)) {
    errors.gender = "Please select a gender";
  }
  if (!bloodGroups.includes(body.bloodGroup)) {
    errors.bloodGroup = "Please select a valid blood group";
  }

  const weight = Number(body.weight);
  if (!weight || weight < 30 || weight > 200) {
    errors.weight = "Enter a valid weight in kg";
  }

  if (body.lastDonationDate) {
    const lastDate = new Date(body.lastDonationDate);
    if (isNaN(lastDate) || lastDate > new Date()) {
      errors.lastDonationDate = "Last donation date cannot be in the future";
    }
  }
  return errors;
}

// Extra checks for hospitals only
function validateHospitalFields(body) {
  const errors = validateCommonFields(body);

  if (!body.licenceNumber || body.licenceNumber.trim().length < 3) {
    errors.licenceNumber = "Enter a valid licence number";
  }
  return errors;
}

// Checks used when a donor edits their profile (no email/password/CNIC here)
function validateDonorProfileUpdate(body) {
  const errors = {};

  if (!body.name || !nameRegex.test(body.name.trim())) {
    errors.name = "Name must be 3-50 letters";
  }
  if (!body.phone || !phoneRegex.test(body.phone)) {
    errors.phone = "Phone must be in format 03XX-XXXXXXX";
  }
  if (!body.city) {
    errors.city = "Please select a city";
  }
  if (!body.address || body.address.trim().length < 5) {
    errors.address = "Address must be at least 5 characters";
  }
  if (!body.dateOfBirth || isNaN(new Date(body.dateOfBirth))) {
    errors.dateOfBirth = "Enter a valid date of birth";
  } else {
    const age = calculateAge(body.dateOfBirth);
    if (age < 18 || age > 60) {
      errors.dateOfBirth = "Donor age must be between 18 and 60 years";
    }
  }
  if (!["Male", "Female", "Other"].includes(body.gender)) {
    errors.gender = "Please select a gender";
  }
  if (!bloodGroups.includes(body.bloodGroup)) {
    errors.bloodGroup = "Please select a valid blood group";
  }
  const weight = Number(body.weight);
  if (!weight || weight < 30 || weight > 200) {
    errors.weight = "Enter a valid weight in kg";
  }
  if (body.lastDonationDate) {
    const lastDate = new Date(body.lastDonationDate);
    if (isNaN(lastDate) || lastDate > new Date()) {
      errors.lastDonationDate = "Last donation date cannot be in the future";
    }
  }
  return errors;
}

// Checks used when a hospital edits its profile
function validateHospitalProfileUpdate(body) {
  const errors = {};

  if (!body.hospitalName || body.hospitalName.trim().length < 3) {
    errors.hospitalName = "Hospital name must be at least 3 characters";
  }
  if (!body.phone || !phoneRegex.test(body.phone)) {
    errors.phone = "Phone must be in format 03XX-XXXXXXX";
  }
  if (!body.city) {
    errors.city = "Please select a city";
  }
  if (!body.address || body.address.trim().length < 5) {
    errors.address = "Address must be at least 5 characters";
  }
  return errors;
}

module.exports = {
  validateDonorProfileUpdate,
  validateHospitalProfileUpdate,
  bloodGroups,
  emailRegex,
  cnicRegex,
  phoneRegex,
  calculateAge,
  validateCommonFields,
  validateDonorFields,
  validateHospitalFields,
};
