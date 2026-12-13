// The match engine is a pure function, so we can test every rule directly.
const { expect } = require("chai");
const { isMatch } = require("../../src/utils/matching");

const property = { status: "available", purpose: "sale", type: "house", city: "Lahore", price: 8000000, bedrooms: 3 };
const client = { status: "active", purpose: "sale", type: "house", city: "lahore", budgetMin: 5000000, budgetMax: 9000000, minBedrooms: 3 };

describe("isMatch", () => {
  it("matches when every requirement is met (city compared ignoring case)", () => {
    expect(isMatch(property, client)).to.equal(true);
  });

  it("does not match when the price is above the budget", () => {
    expect(isMatch({ ...property, price: 9500000 }, client)).to.equal(false);
  });

  it("does not match when the price is below the minimum", () => {
    expect(isMatch({ ...property, price: 1000000 }, client)).to.equal(false);
  });

  it("budgetMax of 0 means no upper limit", () => {
    expect(isMatch({ ...property, price: 99000000 }, { ...client, budgetMax: 0 })).to.equal(true);
  });

  it("does not match when there are too few bedrooms", () => {
    expect(isMatch({ ...property, bedrooms: 2 }, client)).to.equal(false);
  });

  it("does not match a different city, type or purpose", () => {
    expect(isMatch({ ...property, city: "Karachi" }, client)).to.equal(false);
    expect(isMatch({ ...property, type: "plot" }, client)).to.equal(false);
    expect(isMatch({ ...property, purpose: "rent" }, client)).to.equal(false);
  });

  it("never matches a property that is not available or a closed client", () => {
    expect(isMatch({ ...property, status: "under_offer" }, client)).to.equal(false);
    expect(isMatch(property, { ...client, status: "closed" })).to.equal(false);
  });
});
