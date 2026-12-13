const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const app = require("../../src/app");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

let mongo;

// Starts a throw-away in-memory MongoDB for the test file.
exports.startDb = async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // A fresh database has no indexes yet (e.g. the unique email), so create them.
  await Promise.all(Object.values(mongoose.models).map((m) => m.createIndexes()));
};

exports.stopDb = async () => {
  await mongoose.disconnect();
  await mongo.stop();
};

exports.clearDb = async () => {
  for (const key in mongoose.connection.collections) {
    await mongoose.connection.collections[key].deleteMany({});
  }
};

// Registers a user and returns { token, user }.
exports.registerUser = async (name, email, agency = "Prime Estates") => {
  const res = await request(app).post("/api/auth/register").send({ name, email, password: "secret123", agency });
  return res.body;
};

// Builds the Authorization header for a registered user.
exports.auth = (session) => ({ Authorization: `Bearer ${session.token}` });

exports.sampleProperty = {
  title: "3 bed house", purpose: "sale", type: "house", city: "Lahore", area: "DHA", price: 8000000, bedrooms: 3,
};

exports.sampleClient = {
  name: "Bilal", phone: "0300-1234567", purpose: "sale", type: "house", city: "Lahore",
  budgetMin: 5000000, budgetMax: 9000000, minBedrooms: 3,
};

exports.app = app;
exports.request = request;
