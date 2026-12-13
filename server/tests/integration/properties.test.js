const { expect } = require("chai");
const { startDb, stopDb, clearDb, registerUser, auth, sampleProperty, sampleClient, app, request } = require("./helpers");

describe("Properties and match API (integration)", () => {
  before(startDb);
  after(stopDb);
  afterEach(clearDb);

  describe("Properties CRUD", () => {
    it("create, read, update and delete a property", async () => {
      const manager = await registerUser("Sara", "sara@x.com");

      const created = await request(app).post("/api/properties").set(auth(manager)).send(sampleProperty);
      expect(created.status).to.equal(201);
      const id = created.body._id;

      const list = await request(app).get("/api/properties").set(auth(manager));
      expect(list.body).to.have.lengthOf(1);

      const updated = await request(app).put(`/api/properties/${id}`).set(auth(manager)).send({ status: "under_offer" });
      expect(updated.body.status).to.equal("under_offer");

      const deleted = await request(app).delete(`/api/properties/${id}`).set(auth(manager));
      expect(deleted.status).to.equal(200);
      expect((await request(app).get("/api/properties").set(auth(manager))).body).to.have.lengthOf(0);
    });

    it("validation errors return 400", async () => {
      const manager = await registerUser("Sara", "sara@x.com");
      const res = await request(app).post("/api/properties").set(auth(manager)).send({ title: "No price" });
      expect(res.status).to.equal(400);
    });

    it("another agency cannot see this agency's data", async () => {
      const manager = await registerUser("Sara", "sara@x.com", "Prime Estates");
      const outsider = await registerUser("Eve", "eve@x.com", "Rival Realty");
      const created = await request(app).post("/api/properties").set(auth(manager)).send(sampleProperty);

      expect((await request(app).get("/api/properties").set(auth(outsider))).body).to.have.lengthOf(0);
      expect((await request(app).get(`/api/properties/${created.body._id}`).set(auth(outsider))).status).to.equal(404);
    });

    it("an agent cannot delete a colleague's property, but the manager can", async () => {
      const manager = await registerUser("Sara", "sara@x.com");
      const agentA = await registerUser("Omar", "omar@x.com");
      const agentB = await registerUser("Zain", "zain@x.com");
      const created = await request(app).post("/api/properties").set(auth(agentA)).send(sampleProperty);
      const id = created.body._id;

      expect((await request(app).delete(`/api/properties/${id}`).set(auth(agentB))).status).to.equal(403);
      expect((await request(app).delete(`/api/properties/${id}`).set(auth(manager))).status).to.equal(200);
    });
  });

  describe("Match endpoints", () => {
    it("a client's matches contain only properties that fit", async () => {
      const manager = await registerUser("Sara", "sara@x.com");
      await request(app).post("/api/properties").set(auth(manager)).send(sampleProperty);                              // fits
      await request(app).post("/api/properties").set(auth(manager)).send({ ...sampleProperty, price: 20000000 });    // too expensive
      await request(app).post("/api/properties").set(auth(manager)).send({ ...sampleProperty, city: "Karachi" });     // wrong city
      const client = await request(app).post("/api/clients").set(auth(manager)).send(sampleClient);

      const res = await request(app).get(`/api/clients/${client.body._id}/matches`).set(auth(manager));
      expect(res.status).to.equal(200);
      expect(res.body).to.have.lengthOf(1);
      expect(res.body[0].price).to.equal(8000000);
    });

    it("a property's matches list the clients who want it", async () => {
      const manager = await registerUser("Sara", "sara@x.com");
      await request(app).post("/api/clients").set(auth(manager)).send(sampleClient);
      await request(app).post("/api/clients").set(auth(manager)).send({ ...sampleClient, name: "Picky", minBedrooms: 6 });
      const property = await request(app).post("/api/properties").set(auth(manager)).send(sampleProperty);

      const res = await request(app).get(`/api/properties/${property.body._id}/matches`).set(auth(manager));
      expect(res.body.map((c) => c.name)).to.deep.equal(["Bilal"]);
    });
  });
});
