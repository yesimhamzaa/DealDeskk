import { useState } from "react";
import { useLiveList } from "../hooks/useLiveList.js";
import Field from "../components/Field.jsx";
import { formatPrice, toForm } from "../utils.js";
import * as api from "../api.js";

const emptyForm = { title: "", purpose: "sale", type: "house", city: "", area: "", price: "", bedrooms: 0 };

export default function Properties() {
  const { items: properties, error: loadError } = useLiveList("properties", "property");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null); // null = adding, otherwise the id being edited
  const [error, setError] = useState("");
  const [matches, setMatches] = useState(null); // { id, clients }

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  // Fills the form with the chosen property so it can be changed.
  function startEdit(p) {
    setForm(toForm(p, emptyForm));
    setEditingId(p._id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setForm(emptyForm);
    setEditingId(null);
  }

  // CREATE or UPDATE, depending on whether we are editing (the list updates via WebSocket).
  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) await api.update("properties", editingId, form);
      else await api.create("properties", form);
      cancelEdit();
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  // UPDATE: change only the status from the dropdown
  const changeStatus = (p, status) => api.update("properties", p._id, { status }).catch((err) => setError(err.message));

  // DELETE
  const handleDelete = (p) => window.confirm("Delete this property?") && api.remove("properties", p._id).catch((err) => setError(err.message));

  // READ matches: which clients want this property?
  async function showMatches(p) {
    setMatches({ id: p._id, clients: await api.getMatches("properties", p._id) });
  }

  // Opens WhatsApp with a ready-made message (dealers live in WhatsApp).
  function shareOnWhatsApp(p) {
    const text = `${p.title}\n${p.area ? p.area + ", " : ""}${p.city}\n${p.purpose === "sale" ? "For sale" : "For rent"}: PKR ${formatPrice(p.price)}\n${p.bedrooms} bedrooms`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }

  return (
    <>
      <form className={editingId ? "card form editing" : "card form"} onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit property" : "Add property"}</h3>
        {(error || loadError) && <p className="error">{error || loadError}</p>}

        <div className="grid">
          <Field label="Title" wide>
            <input name="title" placeholder="e.g. 5 marla house" value={form.title} onChange={handleChange} required />
          </Field>
          <Field label="Purpose">
            <select name="purpose" value={form.purpose} onChange={handleChange}>
              <option value="sale">For sale</option>
              <option value="rent">For rent</option>
            </select>
          </Field>
          <Field label="Type">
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
          <Field label="Area">
            <input name="area" placeholder="e.g. DHA Phase 5" value={form.area} onChange={handleChange} />
          </Field>
          <Field label="Price (PKR)">
            <input name="price" type="number" min="0" placeholder="e.g. 8000000" value={form.price} onChange={handleChange} required />
          </Field>
          <Field label="Bedrooms">
            <input name="bedrooms" type="number" min="0" value={form.bedrooms} onChange={handleChange} />
          </Field>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary">{editingId ? "Save changes" : "Save property"}</button>
          {editingId && <button type="button" className="btn" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <h3 className="section-title">Properties <span className="count">{properties.length}</span></h3>
      {properties.length === 0 && <p className="empty">No properties yet. Add your first listing above.</p>}

      {properties.map((p) => (
        <div className="card item" key={p._id}>
          <div className="item-top">
            <div>
              <div className="price">PKR {formatPrice(p.price)}</div>
              <h4>{p.title}</h4>
              <div className="chips">
                <span className="chip">{p.type}</span>
                <span className="chip">{p.purpose === "sale" ? "For sale" : "For rent"}</span>
                <span className="chip">{p.area ? `${p.area}, ${p.city}` : p.city}</span>
                <span className="chip">{p.bedrooms} bed</span>
              </div>
            </div>
            <select className={`status status-${p.status}`} value={p.status} onChange={(e) => changeStatus(p, e.target.value)}>
              <option value="available">Available</option>
              <option value="under_offer">Under offer</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="actions">
            <button className="btn" onClick={() => showMatches(p)}>Find buyers</button>
            <button className="btn" onClick={() => shareOnWhatsApp(p)}>Share on WhatsApp</button>
            <button className="btn" onClick={() => startEdit(p)}>Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(p)}>Delete</button>
          </div>

          {matches?.id === p._id && (
            <div className="callout">
              {matches.clients.length
                ? `Matching clients: ${matches.clients.map((c) => `${c.name} (${c.phone})`).join(", ")}`
                : "No matching clients yet."}
            </div>
          )}
        </div>
      ))}
    </>
  );
}
