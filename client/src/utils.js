// Small helpers shared by the pages.

// 1200000 -> "1,200,000"
export const formatPrice = (n) => Number(n).toLocaleString();

// Turns a saved ISO date into the text a <input type="datetime-local"> needs
// ("YYYY-MM-DDTHH:mm" in the user's own time zone).
export function toLocalInput(iso) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

// Builds form values from a saved record: takes only the keys the form has,
// and falls back to the empty form's value when the record has none.
export const toForm = (doc, empty) =>
  Object.fromEntries(Object.keys(empty).map((key) => [key, doc[key] ?? empty[key]]));
