const asyncHandler = require("./asyncHandler");
const pick = require("./pick");
const { emitToAgency } = require("../config/socket");

// A user may change a record if they created it, or if they are the agency manager.
const canModify = (user, doc) => user.role === "manager" || String(doc.createdBy) === String(user._id);

// Builds the five CRUD handlers for any model, so we do not repeat the same code
// for Properties, Clients and Viewings (DRY principle).
//   name         -> prefix of the WebSocket events, e.g. "property" -> "property:created"
//   fields       -> the only fields a user may send when creating
//   updateFields -> the only fields a user may change later
//   filters      -> query-string filters allowed on the list, e.g. ?city=Lahore
//   populate     -> related documents to fill in (e.g. the property of a viewing)
//   beforeSave   -> optional check that returns an error message or null
//   afterSave    -> optional extra work after saving (e.g. look for matches)
module.exports = function makeCrud(Model, options) {
  const { name, fields, updateFields = fields, filters = [], populate = "", beforeSave, afterSave } = options;

  // Every query is limited to the logged-in user's agency: agencies never see each other's data.
  const withPopulate = (query) => (populate ? query.populate(populate) : query);
  const findOne = (req) => withPopulate(Model.findOne({ _id: req.params.id, agency: req.user.agency }));

  // Runs the optional afterSave hook without making the user wait for it.
  const runAfterSave = (doc) => {
    if (afterSave) Promise.resolve(afterSave(doc)).catch(console.error);
  };

  return {
    // GET /  -> list
    list: asyncHandler(async (req, res) => {
      const query = { agency: req.user.agency, ...pick(req.query, filters) };
      res.json(await withPopulate(Model.find(query).sort("-createdAt")));
    }),

    // GET /:id  -> read one
    getOne: asyncHandler(async (req, res) => {
      const doc = await findOne(req);
      if (!doc) return res.status(404).json({ error: "Not found" });
      res.json(doc);
    }),

    // POST /  -> create
    create: asyncHandler(async (req, res) => {
      const data = pick(req.body, fields);

      if (beforeSave) {
        const problem = await beforeSave(data, req.user);
        if (problem) return res.status(400).json({ error: problem });
      }

      const doc = await Model.create({ ...data, agency: req.user.agency, createdBy: req.user._id });
      if (populate) await doc.populate(populate);

      emitToAgency(req.user.agency, `${name}:created`, doc); // live update for everyone
      runAfterSave(doc);
      res.status(201).json(doc);
    }),

    // PUT /:id  -> update
    update: asyncHandler(async (req, res) => {
      const doc = await findOne(req);
      if (!doc) return res.status(404).json({ error: "Not found" });
      if (!canModify(req.user, doc)) return res.status(403).json({ error: "Only the creator or a manager can change this" });

      Object.assign(doc, pick(req.body, updateFields));
      await doc.save(); // save() runs the schema validators

      emitToAgency(req.user.agency, `${name}:updated`, doc);
      runAfterSave(doc);
      res.json(doc);
    }),

    // DELETE /:id  -> delete
    remove: asyncHandler(async (req, res) => {
      const doc = await findOne(req);
      if (!doc) return res.status(404).json({ error: "Not found" });
      if (!canModify(req.user, doc)) return res.status(403).json({ error: "Only the creator or a manager can delete this" });

      await doc.deleteOne();
      emitToAgency(req.user.agency, `${name}:deleted`, { _id: doc._id });
      res.json({ message: "Deleted" });
    }),
  };
};
