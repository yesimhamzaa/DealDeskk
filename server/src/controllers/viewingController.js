const Viewing = require("../models/Viewing");
const Property = require("../models/Property");
const Client = require("../models/Client");
const makeCrud = require("../utils/crudFactory");

// A viewing may only link a property and a client that belong to the user's agency.
async function checkOwnership(data, user) {
  const [property, client] = await Promise.all([
    Property.exists({ _id: data.property, agency: user.agency }),
    Client.exists({ _id: data.client, agency: user.agency }),
  ]);
  return property && client ? null : "Property or client not found in your agency";
}

module.exports = makeCrud(Viewing, {
  name: "viewing",
  fields: ["property", "client", "date", "note"],
  updateFields: ["date", "status", "note"], // the property and client cannot be swapped later
  populate: "property client",
  beforeSave: checkOwnership,
});
