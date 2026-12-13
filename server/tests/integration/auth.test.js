// INTEGRATION tests: real Express app + real (in-memory) MongoDB.
const { expect } = require("chai");
const { startDb, stopDb, clearDb, registerUser, auth, app, request } = require("./helpers");

describe("Auth API (integration)", () => {
  before(startDb);
  after(stopDb);
  afterEach(clearDb);

  describe("Auth API", () => {
    it("register returns a token and hides the password", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ name: "Sara", email: "sara@x.com", password: "secret123", agency: "Prime Estates" });

      expect(res.status).to.equal(201);
      expect(res.body.token).to.not.be.undefined;
      expect(res.body.user.password).to.be.undefined;
    });

    it("first user of an agency is the manager, the next is an agent", async () => {
      const first = await registerUser("Sara", "sara@x.com");
      const second = await registerUser("Omar", "omar@x.com");
      expect(first.user.role).to.equal("manager");
      expect(second.user.role).to.equal("agent");
    });

    it("register rejects a duplicate email", async () => {
      await registerUser("Sara", "sara@x.com");
      const res = await request(app)
        .post("/api/auth/register")
        .send({ name: "Other", email: "sara@x.com", password: "secret123", agency: "Other Agency" });
      expect(res.status).to.equal(409);
    });

    it("login works with the right password and fails with a wrong one", async () => {
      await registerUser("Sara", "sara@x.com");
      const good = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "secret123" });
      expect(good.status).to.equal(200);
      const bad = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "nope" });
      expect(bad.status).to.equal(401);
    });

    it("protected route needs a token", async () => {
      expect((await request(app).get("/api/properties")).status).to.equal(401);
    });

    it("only a manager can list the team", async () => {
      const manager = await registerUser("Sara", "sara@x.com");
      const agent = await registerUser("Omar", "omar@x.com");
      expect((await request(app).get("/api/auth/team").set(auth(agent))).status).to.equal(403);
      const ok = await request(app).get("/api/auth/team").set(auth(manager));
      expect(ok.body).to.have.lengthOf(2);
    });

    describe("password reset", () => {
      // The server prints the reset link instead of emailing it, so the test reads it from the log.
      async function requestLink(email) {
        const lines = [];
        const originalLog = console.log;
        console.log = (...args) => lines.push(args[0]); // silence and record console.log
        const res = await request(app).post("/api/auth/forgot-password").send({ email });
        const line = lines.find((t) => String(t).includes("/reset-password/"));
        console.log = originalLog;
        return { res, token: line && line.split("/reset-password/")[1] };
      }

      it("gives the same answer for a known and an unknown email", async () => {
        await registerUser("Sara", "sara@x.com");
        const known = await requestLink("sara@x.com");
        const unknown = await requestLink("nobody@x.com");
        expect(known.res.status).to.equal(200);
        expect(unknown.res.body).to.deep.equal(known.res.body);
        expect(unknown.token).to.be.undefined; // no link is created for an unknown email
      });

      it("a valid link sets a new password; the old one stops working", async () => {
        await registerUser("Sara", "sara@x.com");
        const { token } = await requestLink("sara@x.com");

        const reset = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "newpass99" });
        expect(reset.status).to.equal(200);

        const oldLogin = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "secret123" });
        const newLogin = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "newpass99" });
        expect(oldLogin.status).to.equal(401);
        expect(newLogin.status).to.equal(200);
      });

      it("a link works only once, and a made-up token is rejected", async () => {
        await registerUser("Sara", "sara@x.com");
        const { token } = await requestLink("sara@x.com");
        await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "newpass99" });

        const again = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "another99" });
        const fake = await request(app).post("/api/auth/reset-password/not-a-real-token").send({ password: "newpass99" });
        expect(again.status).to.equal(400);
        expect(fake.status).to.equal(400);
      });

      it("a too-short new password is rejected", async () => {
        await registerUser("Sara", "sara@x.com");
        const { token } = await requestLink("sara@x.com");
        const res = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "123" });
        expect(res.status).to.equal(400);
      });
    });
  });
});
