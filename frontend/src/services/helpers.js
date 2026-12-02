// Small helper functions used in many pages

// 12 Nov 2026
export function formatDate(date) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

// 12 Nov 2026, 06:30 pm
export function formatDateTime(date) {
  if (!date) return "-";
  return new Date(date).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

// Age in years from a date of birth
export function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return "";
  const today = new Date();
  const birth = new Date(dateOfBirth);
  if (isNaN(birth)) return "";

  let age = today.getFullYear() - birth.getFullYear();
  const monthDifference = today.getMonth() - birth.getMonth();
  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birth.getDate())) {
    age = age - 1;
  }
  return age;
}

// Time left until a date. Returns null when the time is over.
export function getTimeLeft(targetDate) {
  const difference = new Date(targetDate).getTime() - Date.now();
  if (difference <= 0) return null;

  return {
    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((difference / (1000 * 60)) % 60),
    seconds: Math.floor((difference / 1000) % 60),
  };
}

// Value for <input type="datetime-local">, like 2026-11-20T14:30 (in the user's own time zone)
export function toDateTimeLocal(date) {
  const d = date ? new Date(date) : new Date();
  const pad = function (n) {
    return String(n).padStart(2, "0");
  };
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
}
