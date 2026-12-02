// Values that are used in many pages

// The ONLY allowed blood groups (used by every blood group dropdown)
export const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export const urgencyLevels = ["Critical", "Urgent", "Normal"];

export const genders = ["Male", "Female", "Other"];

// Where each role goes after login
export const dashboardPaths = {
  donor: "/donor/dashboard",
  hospital: "/hospital/dashboard",
  admin: "/admin/dashboard",
};

// Key used to save the login token in the browser
export const TOKEN_KEY = "donornexa_token";
