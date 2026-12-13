const { expect } = require("chai");
const { startDb, stopDb, clearDb, registerUser, auth, sampleProperty, sampleClient, app, request } = require("./helpers");

describe("Viewings API (integration)", () => {
  before(startDb);
  after(stopDb);
  afterEach(clearDb);

  describe("Viewings CRUD", () => {
    async function setup() {
      const manager = await registerUser("Sara", "sara@x.com");
      const property = await request(app).post("/api/properties").set(auth(manager)).send(sampleProperty);
      const client = await request(app).post("/api/clients").set(auth(manager)).send(sampleClient);
      return { manager, propertyId: property.body._id, clientId: client.body._id };
    }

    it("schedule a viewing, change its status, delete it", async () => {
      const { manager, propertyId, clientId } = await setup();

      const created = await request(app)
        .post("/api/viewings").set(auth(manager))
        .send({ property: propertyId, client: clientId, date: "2026-12-01T10:00:00Z" });
      expect(created.status).to.equal(201);
      expect(created.body.property.title).to.equal("3 bed house"); // populated, not just an id

      const updated = await request(app).put(`/api/viewings/${created.body._id}`).set(auth(manager)).send({ status: "done" });
      expect(updated.body.status).to.equal("done");

      expect((await request(app).delete(`/api/viewings/${created.body._id}`).set(auth(manager))).status).to.equal(200);
    });

    it("cannot book a viewing with a property from another agency", async () => {
      const { propertyId, clientId } = await setup();
      const outsider = await registerUser("Eve", "eve@x.com", "Rival Realty");
      const res = await request(app)
        .post("/api/viewings").set(auth(outsider))
        .send({ property: propertyId, client: clientId, date: "2026-12-01T10:00:00Z" });
      expect(res.status).to.equal(400);
    });
  });
});
