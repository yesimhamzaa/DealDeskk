// Tests the shared CRUD logic with a fake model (a hand-written test double), so no database is needed.
const { expect } = require("chai");
const makeCrud = require("../../src/utils/crudFactory");
const { spy, fakeRes } = require("./fakes");

// Fake Mongoose model that remembers how it was called.
function fakeModel(existingDoc) {
  const query = (result) => Object.assign(Promise.resolve(result), { sort: () => query(result) });
  return {
    find: spy((filter) => query([filter])),                // returns the filter so we can inspect it
    findOne: spy(() => query(existingDoc)),
    create: spy(async (data) => data),
  };
}

const manager = { _id: "m1", role: "manager", agency: "prime" };
const agentA = { _id: "a1", role: "agent", agency: "prime" };
const agentB = { _id: "b1", role: "agent", agency: "prime" };
const options = { name: "thing", fields: ["title"], filters: ["city"] };

describe("list", () => {
  it("always filters by the user's agency and only allowed query filters", async () => {
    const Model = fakeModel(null);
    const res = fakeRes();
    await makeCrud(Model, options).list({ user: agentA, query: { city: "Lahore", hack: "x" } }, res, spy());
    expect(res.body).to.deep.equal([{ agency: "prime", city: "Lahore" }]);
  });
});

describe("create", () => {
  it("ignores unknown fields and sets agency and createdBy from the logged-in user", async () => {
    const Model = fakeModel(null);
    const res = fakeRes();
    await makeCrud(Model, options).create({ user: agentA, body: { title: "T", agency: "evil", role: "manager" } }, res, spy());
    expect(Model.create.calls[0][0]).to.deep.equal({ title: "T", agency: "prime", createdBy: "a1" });
    expect(res.statusCode).to.equal(201);
  });

  it("stops with 400 when beforeSave reports a problem", async () => {
    const Model = fakeModel(null);
    const res = fakeRes();
    const crud = makeCrud(Model, { ...options, beforeSave: async () => "Bad link" });
    await crud.create({ user: agentA, body: { title: "T" } }, res, spy());
    expect(res.statusCode).to.equal(400);
    expect(Model.create.calls).to.have.lengthOf(0);
  });
});

describe("update and remove permissions", () => {
  const makeDoc = () => ({ createdBy: "a1", save: spy(), deleteOne: spy() });

  it("404 when the record is not in the user's agency", async () => {
    const res = fakeRes();
    await makeCrud(fakeModel(null), options).update({ user: agentA, params: { id: "1" }, body: {} }, res, spy());
    expect(res.statusCode).to.equal(404);
  });

  it("the creator may update their own record", async () => {
    const doc = makeDoc();
    const res = fakeRes();
    await makeCrud(fakeModel(doc), options).update({ user: agentA, params: { id: "1" }, body: { title: "New" } }, res, spy());
    expect(doc.title).to.equal("New");
    expect(doc.save.calls).to.have.lengthOf(1);
  });

  it("another agent gets 403 and nothing is saved", async () => {
    const doc = makeDoc();
    const res = fakeRes();
    await makeCrud(fakeModel(doc), options).remove({ user: agentB, params: { id: "1" } }, res, spy());
    expect(res.statusCode).to.equal(403);
    expect(doc.deleteOne.calls).to.have.lengthOf(0);
  });

  it("the manager may delete any record in the agency", async () => {
    const doc = makeDoc();
    const res = fakeRes();
    await makeCrud(fakeModel(doc), options).remove({ user: manager, params: { id: "1" } }, res, spy());
    expect(doc.deleteOne.calls).to.have.lengthOf(1);
  });
});
