// UNIT tests for the password-reset token helper (no database needed).
const { expect } = require("chai");
const { createResetToken, hashToken } = require("../../src/utils/resetToken");

describe("reset token", () => {
  it("the stored hash is the hash of the emailed token, and is not the token itself", () => {
    const { token, hash } = createResetToken();
    expect(hash).to.equal(hashToken(token));
    expect(hash).to.not.equal(token);
    expect(hash).to.have.lengthOf(64); // SHA-256 as hex
  });

  it("every token is different (unguessable)", () => {
    expect(createResetToken().token).to.not.equal(createResetToken().token);
  });

  it("the link expires about 15 minutes from now", () => {
    const { expires } = createResetToken();
    const minutes = (expires - Date.now()) / 60000;
    expect(minutes).to.be.greaterThan(14);
    expect(minutes).to.be.at.most(15);
  });
});
