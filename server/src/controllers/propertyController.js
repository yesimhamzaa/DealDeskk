const Property = require("../models/Property");
const makeCrud = require("../utils/crudFactory");
const { alertPropertyMatches } = require("../services/matchService");

module.exports = makeCrud(Property, {
  name: "property",
  fields: ["title", "purpose", "type", "city", "area", "price", "bedrooms", "status"],
  filters: ["purpose", "type", "city", "status"],
  afterSave: alertPropertyMatches, // a new/changed property may fit a waiting client
});
