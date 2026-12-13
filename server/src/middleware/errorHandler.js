// Central place that turns errors into clean JSON responses.
module.exports = (err, req, res, _next) => {
  if (err.name === "ValidationError") {
    const message = Object.values(err.errors).map((e) => e.message).join(", ");
    return res.status(400).json({ error: message });
  }
  if (err.name === "CastError") return res.status(400).json({ error: "Invalid id" });
  if (err.code === 11000) return res.status(409).json({ error: "Email already registered" });

  console.error(err);
  res.status(500).json({ error: "Server error" });
};
