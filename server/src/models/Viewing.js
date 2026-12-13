const mongoose = require("mongoose");

// A scheduled visit: one client looks at one property at a given time.
const viewingSchema = new mongoose.Schema(
  {
    agency: { type: String, required: true, index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    property: { type: mongoose.Schema.Types.ObjectId, ref: "Property", required: [true, "Property is required"] },
    client: { type: mongoose.Schema.Types.ObjectId, ref: "Client", required: [true, "Client is required"] },
    date: { type: Date, required: [true, "Date is required"] },
    status: { type: String, enum: ["scheduled", "done", "cancelled"], default: "scheduled" },
    note: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Viewing", viewingSchema);
