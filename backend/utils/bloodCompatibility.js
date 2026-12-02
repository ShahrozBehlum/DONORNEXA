// Blood compatibility (ABO + Rh) for RED BLOOD CELL donation.
// It is stored as a simple object (data-driven map), NOT as if/else chains.
// Meaning: "O-" can donate to the eight groups listed in its array.

const allBloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const donorCanGiveTo = {
  "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"], // universal donor
  "O+": ["O+", "A+", "B+", "AB+"],
  "A-": ["A-", "A+", "AB-", "AB+"],
  "A+": ["A+", "AB+"],
  "B-": ["B-", "B+", "AB-", "AB+"],
  "B+": ["B+", "AB+"],
  "AB-": ["AB-", "AB+"],
  "AB+": ["AB+"], // can donate only to AB+
};

// Which patient groups can this donor group donate to?
function getCompatibleRecipients(donorBloodGroup) {
  return donorCanGiveTo[donorBloodGroup] || [];
}

// Which donor groups can give blood to a patient with this group?
// We look through every group and keep the ones that list the patient group.
function getCompatibleDonors(requestBloodGroup) {
  const compatibleGroups = [];

  for (let i = 0; i < allBloodGroups.length; i++) {
    const donorGroup = allBloodGroups[i];
    if (donorCanGiveTo[donorGroup].includes(requestBloodGroup)) {
      compatibleGroups.push(donorGroup);
    }
  }
  return compatibleGroups;
}

// Quick yes/no check
function canDonate(donorBloodGroup, requestBloodGroup) {
  return getCompatibleRecipients(donorBloodGroup).includes(requestBloodGroup);
}

module.exports = { allBloodGroups, donorCanGiveTo, getCompatibleRecipients, getCompatibleDonors, canDonate };
