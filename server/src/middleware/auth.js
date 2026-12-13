const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");

// protect: only logged-in users pass. Reads "Authorization: Bearer <token>".
const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.split(" ")[1] : null;
  if (!token) return res.status(401).json({ error: "Not logged in" });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  const user = await User.findById(payload.id);
  if (!user) return res.status(401).json({ error: "User no longer exists" });

  req.user = user; // available in every later handler
  next();
});

// restrictTo("manager"): only the listed roles pass.
const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: "You are not allowed to do this" });
  }
  next();
};

module.exports = { protect, restrictTo };
