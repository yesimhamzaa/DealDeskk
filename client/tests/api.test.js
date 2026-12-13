import { expect } from "chai";

// Fake browser storage so the api helper can run in Node.
const store = {};
globalThis.localStorage = {
  getItem: (k) => store[k] ?? null,
  setItem: (k, v) => (store[k] = v),
  removeItem: (k) => delete store[k],
};

import { list, create, update, login, forgotPassword, resetPassword } from "../src/api.js";

// fetch is replaced by a fake that records each request, so no real network request is made.
let calls; // the [url, options] of every request
function fakeFetch(response) {
  globalThis.fetch = async (url, options) => {
    calls.push([url, options]);
    return response;
  };
}
beforeEach(() => {
  delete store.token;
  calls = [];
});

describe("api helper", () => {
  it("sends the JWT in the Authorization header", async () => {
    store.token = "abc123";
    fakeFetch({ ok: true, json: async () => [] });

    await list("properties");

    const [url, options] = calls[0];
    expect(url).to.equal("/api/properties");
    expect(options.headers.Authorization).to.equal("Bearer abc123");
  });

  it("create sends a POST with the body as JSON", async () => {
    fakeFetch({ ok: true, json: async () => ({}) });

    await create("clients", { name: "Bilal" });

    const [url, options] = calls[0];
    expect(url).to.equal("/api/clients");
    expect(options.method).to.equal("POST");
    expect(JSON.parse(options.body)).to.deep.equal({ name: "Bilal" });
  });

  it("update sends a PUT to the record's URL", async () => {
    fakeFetch({ ok: true, json: async () => ({}) });
    await update("viewings", "42", { status: "done" });
    const [url, options] = calls[0];
    expect(url).to.equal("/api/viewings/42");
    expect(options.method).to.equal("PUT");
  });

  it("throws the server's error message when the response is not ok", async () => {
    fakeFetch({ ok: false, json: async () => ({ error: "Wrong email or password" }) });
    let message;
    try {
      await login({});
    } catch (err) {
      message = err.message;
    }
    expect(message).to.equal("Wrong email or password");
  });

  it("forgotPassword posts the email; resetPassword posts the new password to the token's URL", async () => {
    fakeFetch({ ok: true, json: async () => ({}) });

    await forgotPassword("sara@x.com");
    expect(calls[0][0]).to.equal("/api/auth/forgot-password");
    expect(JSON.parse(calls[0][1].body)).to.deep.equal({ email: "sara@x.com" });

    await resetPassword("abc123", "newpass99");
    expect(calls[1][0]).to.equal("/api/auth/reset-password/abc123");
    expect(JSON.parse(calls[1][1].body)).to.deep.equal({ password: "newpass99" });
  });
});
