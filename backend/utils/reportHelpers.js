// Small helper functions used by the admin reports

// Returns the Monday dates (as "YYYY-MM-DD") of the last N weeks, oldest first.
// Example for 3 weeks: ["2026-10-26", "2026-11-02", "2026-11-09"]
function getLastWeeks(numberOfWeeks) {
  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  // getUTCDay(): Sunday = 0 ... Saturday = 6. We want days since Monday.
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  const thisMonday = new Date(today.getTime() - daysSinceMonday * millisecondsPerDay);

  const weeks = [];
  for (let i = numberOfWeeks - 1; i >= 0; i--) {
    const monday = new Date(thisMonday.getTime() - i * 7 * millisecondsPerDay);
    weeks.push(monday.toISOString().slice(0, 10));
  }
  return weeks;
}

// Turns a list of { _id: "role name", count: 5 } rows into { role name: 5 }
function toCountMap(rows) {
  const result = {};
  rows.forEach(function (row) {
    result[row._id] = row.count;
  });
  return result;
}

// Makes one value safe for a CSV file
function csvValue(value) {
  let text = String(value === undefined || value === null ? "" : value);

  // Stops spreadsheet formula injection (text starting with = + - @)
  if (typeof value === "string" && /^[=+\-@]/.test(text)) {
    text = "'" + text;
  }
  // Wrap in quotes if the text contains a comma, quote or new line
  if (/[",\n]/.test(text)) {
    text = '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

// sections = [ { title: "...", headers: [...], rows: [[...], [...]] } ]
function buildCsv(sections) {
  const lines = [];

  sections.forEach(function (section) {
    lines.push(csvValue(section.title));
    lines.push(section.headers.map(csvValue).join(","));
    section.rows.forEach(function (row) {
      lines.push(row.map(csvValue).join(","));
    });
    lines.push(""); // empty line between sections
  });

  return lines.join("\n");
}

module.exports = { getLastWeeks, toCountMap, csvValue, buildCsv };
