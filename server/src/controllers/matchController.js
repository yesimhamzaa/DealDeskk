const Property = require("../models/Property");
const Client = require("../models/Client");
const asyncHandler = require("../utils/asyncHandler");
const { clientsMatchingProperty, propertiesMatchingClient } = require("../services/matchService");

// GET /api/properties/:id/matches  -> clients who want this kind of property
exports.forProperty = asyncHandler(async (req, res) => {
  const property = await Property.findOne({ _id: req.params.id, agency: req.user.agency });
  if (!property) return res.status(404).json({ error: "Property not found" });
  res.json(await clientsMatchingProperty(property));
});

// GET /api/clients/:id/matches  -> properties that fit this client
exports.forClient = asyncHandler(async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, agency: req.user.agency });
  if (!client) return res.status(404).json({ error: "Client not found" });
  res.json(await propertiesMatchingClient(client));
});
