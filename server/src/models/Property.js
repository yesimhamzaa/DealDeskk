const mongoose = require("mongoose");

const propertySchema = new mongoose.Schema(
  {
    agency: { type: String, required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: [true, "Title is required"], trim: true },
    purpose: { type: String, enum: ["sale", "rent"], required: [true, "Purpose is required"] },
    type: { type: String, enum: ["house", "apartment", "plot", "commercial"], required: [true, "Type is required"] },
    city: { type: String, required: [true, "City is required"], trim: true },
    area: { type: String, default: "", trim: true }, // neighbourhood, e.g. "DHA Phase 5"
    price: { type: Number, required: [true, "Price is required"], min: [0, "Price cannot be negative"] },
    bedrooms: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["available", "under_offer", "closed"], default: "available" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Property", propertySchema);
