const mongoose = require("mongoose");

// Connects Mongoose to MongoDB. Called once when the server starts.
async function connectDB(uri) {
  await mongoose.connect(uri);
  console.log("MongoDB connected");
}

module.exports = connectDB;
