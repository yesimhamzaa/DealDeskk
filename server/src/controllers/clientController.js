const Client = require("../models/Client");
const makeCrud = require("../utils/crudFactory");
const { alertClientMatches } = require("../services/matchService");

module.exports = makeCrud(Client, {
  name: "client",
  fields: ["name", "phone", "purpose", "type", "city", "budgetMin", "budgetMax", "minBedrooms", "status", "notes"],
  filters: ["purpose", "type", "city", "status"],
  afterSave: alertClientMatches, // new requirements may fit an existing property
});
