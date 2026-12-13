// Returns a new object with only the listed keys that were actually sent.
// Stops a partial update from overwriting other fields with undefined.
module.exports = (obj, keys) =>
  Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
