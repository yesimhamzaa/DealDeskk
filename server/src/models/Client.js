const mongoose = require("mongoose");

// A buyer or tenant the agent is working for, plus what they are looking for.
const clientSchema = new mongoose.Schema(
  {
    agency: { type: String, required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    name: { type: String, required: [true, "Name is required"], trim: true },
    phone: { type: String, required: [true, "Phone is required"], trim: true },
    purpose: { type: String, enum: ["sale", "rent"], required: [true, "Purpose is required"] },
    type: { type: String, enum: ["house", "apartment", "plot", "commercial"], required: [true, "Type is required"] },
    city: { type: String, required: [true, "City is required"], trim: true },
    budgetMin: { type: Number, default: 0, min: 0 },
    budgetMax: { type: Number, default: 0, min: 0 }, // 0 means "no upper limit"
    minBedrooms: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["new", "active", "closed"], default: "new" },
    notes: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Client", clientSchema);
