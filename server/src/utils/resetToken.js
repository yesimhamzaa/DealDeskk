const crypto = require("crypto");

// How long a reset link stays valid (15 minutes).
const LIFETIME_MS = 15 * 60 * 1000;

// SHA-256 of a token. We store only this hash, so a leaked database cannot be used to reset passwords.
const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

// Makes a new random token. `token` goes into the emailed link; `hash` and `expires` go into the database.
function createResetToken() {
  const token = crypto.randomBytes(32).toString("hex"); // 64 unguessable characters
  return { token, hash: hashToken(token), expires: new Date(Date.now() + LIFETIME_MS) };
}

module.exports = { createResetToken, hashToken };
