const jwt = require("jsonwebtoken");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { createResetToken, hashToken } = require("../utils/resetToken");

// Creates a signed token that stores the user's id. Valid for 7 days.
const signToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

// Never send the password hash back to the browser.
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  agency: user.agency,
  role: user.role,
});

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password, agency } = req.body;

  // The first person to register an agency becomes its manager; later users are agents.
  // (Role is decided here, never taken from the request, so nobody can promote themselves.)
  const agencyName = (agency || "").trim().toLowerCase();
  const agencyExists = agencyName ? await User.exists({ agency: agencyName }) : false;

  const user = await User.create({ name, email, password, agency, role: agencyExists ? "agent" : "manager" });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = await User.findOne({ email }).select("+password"); // ask for the hidden field
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

// GET /api/auth/me  (used by the client to restore a session)
exports.me = (req, res) => res.json({ user: publicUser(req.user) });

// GET /api/auth/team  (manager only) -> everyone in the manager's agency
exports.team = asyncHandler(async (req, res) => {
  res.json(await User.find({ agency: req.user.agency }).select("name email role"));
});

// POST /api/auth/forgot-password  { email }
// Always gives the same answer, so nobody can use this form to find out which emails are registered.
exports.forgotPassword = asyncHandler(async (req, res) => {
  const email = (req.body.email || "").trim().toLowerCase();
  const user = await User.findOne({ email });

  if (user) {
    const { token, hash, expires } = createResetToken();
    // updateOne writes just these two fields (no password re-validation needed).
    await User.updateOne({ _id: user._id }, { resetTokenHash: hash, resetTokenExpires: expires });

    // In production this line would send an email. There is no mail server in this project,
    // so the link is printed in the server log (run: docker compose logs server).
    const link = `${process.env.CLIENT_ORIGIN || "http://localhost:5173"}/reset-password/${token}`;
    console.log(`[password reset] ${user.email} -> ${link}`);
  }

  res.json({ message: "If that email is registered, a reset link has been created." });
});

// POST /api/auth/reset-password/:token  { password }
exports.resetPassword = asyncHandler(async (req, res) => {
  // Find the user whose stored hash matches this token and whose link has not expired.
  const user = await User.findOne({
    resetTokenHash: hashToken(req.params.token),
    resetTokenExpires: { $gt: new Date() },
  }).select("+password");

  if (!user) return res.status(400).json({ error: "Reset link is invalid or has expired" });

  user.password = req.body.password; // the pre-save hook hashes it; the model checks the length
  user.resetTokenHash = undefined; // the link works only once
  user.resetTokenExpires = undefined;
  await user.save();

  res.json({ message: "Password updated. You can now log in." });
});
