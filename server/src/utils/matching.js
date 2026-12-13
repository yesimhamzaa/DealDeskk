// The match engine: a pure function (no database), so it is easy to unit test.

// Case-insensitive comparison that ignores extra spaces.
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

// Does this property satisfy what this client is looking for?
function isMatch(property, client) {
  if (property.status !== "available") return false;
  if (client.status === "closed") return false;
  if (property.purpose !== client.purpose) return false;
  if (property.type !== client.type) return false;
  if (!same(property.city, client.city)) return false;
  if (property.price < client.budgetMin) return false;
  if (client.budgetMax > 0 && property.price > client.budgetMax) return false; // 0 = no limit
  if (property.bedrooms < client.minBedrooms) return false;
  return true;
}

module.exports = { isMatch };
