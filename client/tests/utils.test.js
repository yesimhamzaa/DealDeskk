import { expect } from "chai";
import { formatPrice, toLocalInput, toForm } from "../src/utils.js";

describe("utils", () => {
  it("formatPrice adds thousands separators", () => {
    expect(formatPrice(1200000)).to.match(/^1.200.000$/);
  });

  it("toLocalInput gives the datetime-local format in local time", () => {
    const saved = new Date(2026, 11, 1, 10, 30).toISOString(); // 1 Dec 2026, 10:30 local
    expect(toLocalInput(saved)).to.equal("2026-12-01T10:30");
  });

  it("toForm keeps only the form's keys and fills gaps with defaults", () => {
    const empty = { title: "", bedrooms: 0 };
    const saved = { _id: "1", title: "House", agency: "x" }; // no bedrooms saved
    expect(toForm(saved, empty)).to.deep.equal({ title: "House", bedrooms: 0 });
  });
});
