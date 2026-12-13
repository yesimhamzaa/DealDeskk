// UNIT tests: test one small piece in isolation (no database needed).
const { expect } = require("chai");
const User = require("../../src/models/User");
const Property = require("../../src/models/Property");
const Client = require("../../src/models/Client");
const pick = require("../../src/utils/pick");

const ID = "64b7f0f2a1b2c3d4e5f60718"; // any valid ObjectId

describe("User model validation", () => {
  const valid = { name: "Ali", email: "a@b.com", password: "secret1", agency: "Prime Estates" };

  it("rejects an invalid email", () => {
    const error = new User({ ...valid, email: "not-an-email" }).validateSync();
    expect(error.errors.email.message).to.equal("Email is not valid");
  });

  it("rejects a short password", () => {
    expect(new User({ ...valid, password: "123" }).validateSync().errors.password).to.not.be.undefined;
  });

  it("requires an agency and normalises it to lowercase", () => {
    expect(new User({ ...valid, agency: undefined }).validateSync().errors.agency).to.not.be.undefined;
    expect(new User(valid).agency).to.equal("prime estates");
  });

  it("defaults the role to agent", () => {
    expect(new User(valid).role).to.equal("agent");
  });
});

describe("Property model", () => {
  const valid = { agency: "a", createdBy: ID, title: "3 bed house", purpose: "sale", type: "house", city: "Lahore", price: 5000000 };

  it("a new property is available by default", () => {
    expect(new Property(valid).status).to.equal("available");
  });

  it("rejects a negative price and an unknown type", () => {
    const error = new Property({ ...valid, price: -1, type: "castle" }).validateSync();
    expect(error.errors.price).to.not.be.undefined;
    expect(error.errors.type).to.not.be.undefined;
  });
});

describe("Client model", () => {
  it("requires a phone number and defaults to status new", () => {
    const client = new Client({ agency: "a", createdBy: ID, name: "Bilal", purpose: "rent", type: "apartment", city: "Karachi" });
    expect(client.validateSync().errors.phone).to.not.be.undefined;
    expect(client.status).to.equal("new");
  });
});

describe("pick helper", () => {
  it("keeps only listed keys that were sent", () => {
    expect(pick({ a: 1, b: 2, c: 3 }, ["a", "c", "d"])).to.deep.equal({ a: 1, c: 3 });
  });
});
