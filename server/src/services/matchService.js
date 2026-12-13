const Property = require("../models/Property");
const Client = require("../models/Client");
const { isMatch } = require("../utils/matching");
const { emitToAgency } = require("../config/socket");

// All open clients of the agency whose requirements fit this property.
async function clientsMatchingProperty(property) {
  const clients = await Client.find({ agency: property.agency, status: { $ne: "closed" } });
  return clients.filter((client) => isMatch(property, client));
}

// All available properties of the agency that fit this client.
async function propertiesMatchingClient(client) {
  const properties = await Property.find({ agency: client.agency, status: "available" });
  return properties.filter((property) => isMatch(property, client));
}

// After a property is saved: tell the whole agency if any client fits it.
async function alertPropertyMatches(property) {
  const clients = await clientsMatchingProperty(property);
  if (clients.length) emitToAgency(property.agency, "match:found", { property, clients });
}

// After a client is saved: tell the whole agency if any property fits them.
async function alertClientMatches(client) {
  const properties = await propertiesMatchingClient(client);
  if (properties.length) emitToAgency(client.agency, "match:found", { client, properties });
}

module.exports = { clientsMatchingProperty, propertiesMatchingClient, alertPropertyMatches, alertClientMatches };
