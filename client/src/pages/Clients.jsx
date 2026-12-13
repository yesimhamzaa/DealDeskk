import { useState } from "react";
import { useLiveList } from "../hooks/useLiveList.js";
import Field from "../components/Field.jsx";
import { formatPrice, toForm } from "../utils.js";
import * as api from "../api.js";

const emptyForm = { name: "", phone: "", purpose: "sale", type: "house", city: "", budgetMin: 0, budgetMax: 0, minBedrooms: 0, notes: "" };

export default function Clients() {
  const { items: clients, error: loadError } = useLiveList("clients", "client");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [matches, setMatches] = useState(null); // { id, properties }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function startEdit(c) {
    setForm(toForm(c, emptyForm));
    setEditingId(c._id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setForm(emptyForm);
    setEditingId(null);
  }

  // CREATE or UPDATE
  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) await api.update("clients", editingId, form);
      else await api.create("clients", form);
      cancelEdit();
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  const changeStatus = (c, status) => api.update("clients", c._id, { status }).catch((err) => setError(err.message));
  const handleDelete = (c) => window.confirm("Delete this client?") && api.remove("clients", c._id).catch((err) => setError(err.message));

  // READ matches: which properties fit this client?
  async function showMatches(c) {
    setMatches({ id: c._id, properties: await api.getMatches("clients", c._id) });
  }

  return (
    <>
      <form className={editingId ? "card form editing" : "card form"} onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit client" : "Add client (buyer / tenant)"}</h3>
        {(error || loadError) && <p className="error">{error || loadError}</p>}

        <div className="grid">
          <Field label="Name">
            <input name="name" value={form.name} onChange={handleChange} required />
          </Field>
          <Field label="Phone">
            <input name="phone" placeholder="e.g. 0300 1234567" value={form.phone} onChange={handleChange} required />
          </Field>
          <Field label="Looking to">
            <select name="purpose" value={form.purpose} onChange={handleChange}>
              <option value="sale">Buy</option>
              <option value="rent">Rent</option>
            </select>
          </Field>
          <Field label="Property type">
            <select name="type" value={form.type} onChange={handleChange}>
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="plot">Plot</option>
              <option value="commercial">Commercial</option>
            </select>
          </Field>
          <Field label="City">
            <input name="city" placeholder="e.g. Lahore" value={form.city} onChange={handleChange} required />
          </Field>
          <Field label="Minimum bedrooms">
            <input name="minBedrooms" type="number" min="0" value={form.minBedrooms} onChange={handleChange} />
          </Field>
          <Field label="Minimum budget (PKR)">
            <input name="budgetMin" type="number" min="0" value={form.budgetMin} onChange={handleChange} />
          </Field>
          <Field label="Maximum budget (PKR, 0 = no limit)">
            <input name="budgetMax" type="number" min="0" value={form.budgetMax} onChange={handleChange} />
          </Field>
          <Field label="Notes" wide>
            <input name="notes" placeholder="Anything worth remembering" value={form.notes} onChange={handleChange} />
          </Field>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary">{editingId ? "Save changes" : "Save client"}</button>
          {editingId && <button type="button" className="btn" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <h3 className="section-title">Clients <span className="count">{clients.length}</span></h3>
      {clients.length === 0 && <p className="empty">No clients yet. Add a buyer or tenant above.</p>}

      {clients.map((c) => (
        <div className="card item" key={c._id}>
          <div className="item-top">
            <div>
              <h4>{c.name} <span className="muted phone">{c.phone}</span></h4>
              <div className="chips">
                <span className="chip">{c.purpose === "sale" ? "Buying" : "Renting"}</span>
                <span className="chip">{c.type}</span>
                <span className="chip">{c.city}</span>
                <span className="chip">PKR {formatPrice(c.budgetMin)} – {c.budgetMax ? formatPrice(c.budgetMax) : "no limit"}</span>
                <span className="chip">{c.minBedrooms}+ bed</span>
              </div>
              {c.notes && <p className="muted note">{c.notes}</p>}
            </div>
            <select className={`status status-${c.status}`} value={c.status} onChange={(e) => changeStatus(c, e.target.value)}>
              <option value="new">New</option>
              <option value="active">Active</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="actions">
            <button className="btn" onClick={() => showMatches(c)}>Find properties</button>
            <button className="btn" onClick={() => startEdit(c)}>Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(c)}>Delete</button>
          </div>

          {matches?.id === c._id && (
            <div className="callout">
              {matches.properties.length
                ? `Matching properties: ${matches.properties.map((p) => p.title).join(", ")}`
                : "No matching properties yet."}
            </div>
          )}
        </div>
      ))}
    </>
  );
}
