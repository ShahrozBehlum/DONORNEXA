// Donor eligibility rules
const Setting = require("../models/Setting");
const { calculateAge } = require("./validators");

// Admin can change the cool-down days. Default is 90.
async function getCooldownDays() {
  let setting = await Setting.findOne();
  if (!setting) {
    setting = await Setting.create({ cooldownDays: 90 });
  }
  return setting.cooldownDays;
}

// Date when the donor can donate again (null if never donated)
function getNextEligibleDate(lastDonationDate, cooldownDays) {
  if (!lastDonationDate) {
    return null;
  }
  const nextDate = new Date(lastDonationDate);
  nextDate.setDate(nextDate.getDate() + cooldownDays);
  return nextDate;
}

// Checks rules 1-5 (blood compatibility, rule 6, is checked in donorMatching.js)
// donor.user may be populated so we can read the account status.
// Returns: { eligible: true/false, reasons: [...], nextEligibleDate }
function checkDonorEligibility(donor, cooldownDays) {
  const reasons = [];

  // Rule 1: age between 18 and 60
  const age = calculateAge(donor.dateOfBirth);
  if (age < 18 || age > 60) {
    reasons.push("Age must be between 18 and 60 years");
  }

  // Rule 2: weight at least 50 kg
  if (donor.weight < 50) {
    reasons.push("Weight must be at least 50 kg");
  }

  // Rule 3: availability ON
  if (donor.isAvailable === false) {
    reasons.push("Donor is not available");
  }

  // Rule 4: account must be active
  if (donor.user && donor.user.status && donor.user.status !== "active") {
    reasons.push("Account is not active");
  }

  // Rule 5: last donation at least cooldownDays ago (never donated = fine)
  const nextEligibleDate = getNextEligibleDate(donor.lastDonationDate, cooldownDays);
  if (nextEligibleDate && nextEligibleDate > new Date()) {
    reasons.push("Donated recently. Eligible again on " + nextEligibleDate.toDateString());
  }

  return {
    eligible: reasons.length === 0,
    reasons: reasons,
    nextEligibleDate: nextEligibleDate,
  };
}

module.exports = { getCooldownDays, getNextEligibleDate, checkDonorEligibility };
