// Simple donor matching. No AI, no external APIs - just points and sorting.
//
// Score (max 100):
//   Exact blood group match ..... 50 points
//   Same city ................... 20 points
//   Days since last donation .... max 20 points
//   Response rate ............... max 10 points
const Donor = require("../models/Donor");
const { getCompatibleDonors } = require("./bloodCompatibility");
const { getCooldownDays, checkDonorEligibility } = require("./donorEligibility");

// How many donors we notify first, depending on urgency
const topDonorsToNotify = {
  Normal: 5,
  Urgent: 10,
  Critical: 20,
};

// Calculates the score of ONE donor for ONE request
function calculateMatchScore(donor, request) {
  let score = 0;

  // 1. Exact blood group: 50 points
  if (donor.bloodGroup === request.bloodGroup) {
    score = score + 50;
  }

  // 2. Same city: 20 points
  if (String(donor.city) === String(request.city)) {
    score = score + 20;
  }

  // 3. Days since last donation: 1 point per 9 days, maximum 20 points
  //    (never donated = full 20 points)
  if (!donor.lastDonationDate) {
    score = score + 20;
  } else {
    const millisecondsPerDay = 1000 * 60 * 60 * 24;
    const daysSince = (Date.now() - new Date(donor.lastDonationDate).getTime()) / millisecondsPerDay;
    const daysPoints = Math.min(20, Math.floor(daysSince / 9));
    score = score + daysPoints;
  }

  // 4. Response rate: (responded / notified) x 10 points
  //    (new donors who were never notified get 5 points)
  if (donor.totalNotified === 0) {
    score = score + 5;
  } else {
    const responseRate = donor.totalResponded / donor.totalNotified;
    score = score + Math.round(responseRate * 10);
  }

  return score;
}

// Finds the best donors for a request. Returns a sorted array:
// [ { donor, score, compatibility }, ... ]  (highest score first)
async function findMatchingDonors(request) {
  const cooldownDays = await getCooldownDays();

  // Step 1: which blood groups are compatible?
  const compatibleGroups = getCompatibleDonors(request.bloodGroup);

  // Step 2: basic database filter
  const filter = { bloodGroup: { $in: compatibleGroups }, isAvailable: true };

  // Normal and Urgent requests: same city only.
  // Critical requests: the pool is expanded to ALL cities.
  if (request.urgency !== "Critical") {
    filter.city = request.city;
  }

  const donors = await Donor.find(filter).populate("user", "status");

  // Step 3: keep only eligible donors and calculate their scores
  const matches = [];
  for (let i = 0; i < donors.length; i++) {
    const donor = donors[i];
    const eligibility = checkDonorEligibility(donor, cooldownDays);

    if (eligibility.eligible) {
      matches.push({
        donor: donor,
        score: calculateMatchScore(donor, request),
        compatibility: donor.bloodGroup === request.bloodGroup ? "Exact Match" : "Compatible",
      });
    }
  }

  // Step 4: highest score first
  matches.sort(function (a, b) {
    return b.score - a.score;
  });

  // Step 5: only the top donors are notified first
  const limit = topDonorsToNotify[request.urgency] || 5;
  return matches.slice(0, limit);
}

module.exports = { calculateMatchScore, findMatchingDonors, topDonorsToNotify };
