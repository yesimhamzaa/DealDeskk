const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Email is not valid"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false, // never returned by queries unless we ask for it
    },
    // Users with the same agency name share the same data.
    agency: { type: String, required: [true, "Agency name is required"], lowercase: true, trim: true },
    // The first user of an agency is the manager, everyone after is an agent.
    role: { type: String, enum: ["manager", "agent"], default: "agent" },
    // Password reset: only the HASH of the emailed token is stored, plus when it stops working.
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

// Runs before every save: hash the password (never store plain text).
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compares a typed password with the stored hash.
userSchema.methods.matchPassword = function (typedPassword) {
  return bcrypt.compare(typedPassword, this.password);
};

module.exports = mongoose.model("User", userSchema);
