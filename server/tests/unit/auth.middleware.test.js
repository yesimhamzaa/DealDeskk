const { expect } = require("chai");
const jwt = require("jsonwebtoken");
const { protect, restrictTo } = require("../../src/middleware/auth");
const { spy, fakeRes } = require("./fakes");

process.env.JWT_SECRET = "test-secret";

describe("protect middleware", () => {
  it("returns 401 when there is no token", async () => {
    const res = fakeRes();
    const next = spy();
    await protect({ headers: {} }, res, next);
    expect(res.statusCode).to.equal(401);
    expect(next.calls).to.have.lengthOf(0);
  });

  it("returns 401 for a token signed with the wrong secret", async () => {
    const res = fakeRes();
    const bad = jwt.sign({ id: "123" }, "wrong-secret");
    await protect({ headers: { authorization: `Bearer ${bad}` } }, res, spy());
    expect(res.statusCode).to.equal(401);
  });
});

describe("restrictTo middleware", () => {
  it("lets an allowed role through", () => {
    const next = spy();
    restrictTo("manager")({ user: { role: "manager" } }, fakeRes(), next);
    expect(next.calls).to.have.lengthOf(1);
  });

  it("blocks a different role with 403", () => {
    const res = fakeRes();
    const next = spy();
    restrictTo("manager")({ user: { role: "agent" } }, res, next);
    expect(res.statusCode).to.equal(403);
    expect(next.calls).to.have.lengthOf(0);
  });
});
