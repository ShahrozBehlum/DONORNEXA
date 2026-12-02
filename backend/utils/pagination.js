// Helpers for search + pagination in list APIs

// Reads ?page=2&limit=10 from the URL
function getPagination(query) {
  let page = parseInt(query.page);
  let limit = parseInt(query.limit);
  if (!page || page < 1) page = 1;
  if (!limit || limit < 1) limit = 10;
  if (limit > 100) limit = 100;
  return { page: page, limit: limit, skip: (page - 1) * limit };
}

// Stops users from breaking our search with special regex characters
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = { getPagination, escapeRegex };
