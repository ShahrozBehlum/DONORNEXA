// Frontend form validation. The backend checks everything again.
import { bloodGroups, urgencyLevels } from "./constants";
import { calculateAge } from "./helpers";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const cnicRegex = /^\d{5}-\d{7}-\d$/; // XXXXX-XXXXXXX-X
const phoneRegex = /^03\d{2}-\d{7}$/; // 03XX-XXXXXXX
const nameRegex = /^[A-Za-z .'-]{3,50}$/;

// Checks fields that donors and hospitals both have
function validateCommon(form, nameLabel) {
  const errors = {};

  if (!nameRegex.test(form.name.trim())) {
    errors.name = nameLabel + " must be 3-50 letters";
  }
  if (!emailRegex.test(form.email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (form.password.length < 6) {
    errors.password = "Password must be at least 6 characters";
  }
  if (form.password !== form.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }
  if (!phoneRegex.test(form.phone)) {
    errors.phone = "Phone must be in format 03XX-XXXXXXX";
  }
  if (!form.city) {
    errors.city = "Please select a city";
  }
  if (form.address.trim().length < 5) {
    errors.address = "Address must be at least 5 characters";
  }
  return errors;
}

export function validateDonorForm(form) {
  const errors = validateCommon(form, "Name");

  if (!cnicRegex.test(form.cnic)) {
    errors.cnic = "CNIC must be in format XXXXX-XXXXXXX-X";
  }

  if (!form.dateOfBirth) {
    errors.dateOfBirth = "Enter your date of birth";
  } else {
    const age = calculateAge(form.dateOfBirth);
    if (age < 18 || age > 60) {
      errors.dateOfBirth = "Donor age must be between 18 and 60 years";
    }
  }

  if (!form.gender) {
    errors.gender = "Please select a gender";
  }
  if (!bloodGroups.includes(form.bloodGroup)) {
    errors.bloodGroup = "Please select a blood group";
  }

  const weight = Number(form.weight);
  if (!weight || weight < 30 || weight > 200) {
    errors.weight = "Enter a valid weight in kg";
  }

  if (form.lastDonationDate && new Date(form.lastDonationDate) > new Date()) {
    errors.lastDonationDate = "Last donation date cannot be in the future";
  }
  return errors;
}

// Edit donor profile form (no email, password or CNIC, they cannot be changed)
export function validateDonorProfileForm(form) {
  const errors = {};

  if (!nameRegex.test(form.name.trim())) {
    errors.name = "Name must be 3-50 letters";
  }
  if (!phoneRegex.test(form.phone)) {
    errors.phone = "Phone must be in format 03XX-XXXXXXX";
  }
  if (!form.dateOfBirth) {
    errors.dateOfBirth = "Enter your date of birth";
  } else {
    const age = calculateAge(form.dateOfBirth);
    if (age < 18 || age > 60) {
      errors.dateOfBirth = "Donor age must be between 18 and 60 years";
    }
  }
  if (!form.gender) {
    errors.gender = "Please select a gender";
  }
  if (!bloodGroups.includes(form.bloodGroup)) {
    errors.bloodGroup = "Please select a blood group";
  }
  const weight = Number(form.weight);
  if (!weight || weight < 30 || weight > 200) {
    errors.weight = "Enter a valid weight in kg";
  }
  if (!form.city) {
    errors.city = "Please select a city";
  }
  if (form.address.trim().length < 5) {
    errors.address = "Address must be at least 5 characters";
  }
  if (form.lastDonationDate && new Date(form.lastDonationDate) > new Date()) {
    errors.lastDonationDate = "Last donation date cannot be in the future";
  }
  return errors;
}

export function validateHospitalForm(form) {
  const errors = validateCommon(form, "Hospital name");

  if (form.licenceNumber.trim().length < 3) {
    errors.licenceNumber = "Enter a valid licence number";
  }
  return errors;
}

export function validateLoginForm(form) {
  const errors = {};
  if (!emailRegex.test(form.email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (!form.password) {
    errors.password = "Enter your password";
  }
  return errors;
}

export function validateContactForm(form) {
  const errors = {};
  if (form.name.trim().length < 3) errors.name = "Name must be at least 3 characters";
  if (!emailRegex.test(form.email.trim())) errors.email = "Enter a valid email address";
  if (form.subject.trim().length < 3) errors.subject = "Subject must be at least 3 characters";
  if (form.message.trim().length < 10) errors.message = "Message must be at least 10 characters";
  return errors;
}

// Checks a chosen file. Returns an error text, or "" if the file is fine.
export function checkPhotoFile(file) {
  if (!file) return "";
  if (file.type !== "image/jpeg" && file.type !== "image/png") return "Photo must be a JPG or PNG image";
  if (file.size > 2 * 1024 * 1024) return "Photo must be smaller than 2 MB";
  return "";
}

export function checkLicenceFile(file) {
  if (!file) return "Licence document (PDF) is required";
  if (file.type !== "application/pdf") return "Licence document must be a PDF file";
  if (file.size > 5 * 1024 * 1024) return "Licence document must be smaller than 5 MB";
  return "";
}

// Create or edit a blood request. When editing, blood group and city cannot change,
// so they are only checked when "isNew" is true.
export function validateRequestForm(form, isNew) {
  const errors = {};

  if (isNew && !bloodGroups.includes(form.bloodGroup)) {
    errors.bloodGroup = "Please select a blood group";
  }
  if (isNew && !form.city) {
    errors.city = "Please select a city";
  }

  const units = Number(form.unitsNeeded);
  if (!Number.isInteger(units) || units < 1 || units > 20) {
    errors.unitsNeeded = "Units needed must be a whole number from 1 to 20";
  }
  if (!urgencyLevels.includes(form.urgency)) {
    errors.urgency = "Please select urgency";
  }

  if (!form.requiredBy) {
    errors.requiredBy = "Enter the required date and time";
  } else if (new Date(form.requiredBy) <= new Date()) {
    errors.requiredBy = "Required date must be in the future";
  }

  if (form.ward.length > 50) {
    errors.ward = "Ward must be 50 characters or less";
  }
  if (form.notes.length > 300) {
    errors.notes = "Notes must be 300 characters or less";
  }
  return errors;
}

// Edit hospital profile form
export function validateHospitalProfileForm(form) {
  const errors = {};
  if (form.hospitalName.trim().length < 3) {
    errors.hospitalName = "Hospital name must be at least 3 characters";
  }
  if (!phoneRegex.test(form.phone)) {
    errors.phone = "Phone must be in format 03XX-XXXXXXX";
  }
  if (!form.city) {
    errors.city = "Please select a city";
  }
  if (form.address.trim().length < 5) {
    errors.address = "Address must be at least 5 characters";
  }
  return errors;
}

// Units in the inventory form
export function validateUnits(value) {
  const units = Number(value);
  if (value === "" || !Number.isInteger(units) || units < 0 || units > 1000) {
    return "Units must be a whole number from 0 to 1000";
  }
  return "";
}
