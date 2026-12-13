import { useState } from "react";
import { useLiveList } from "../hooks/useLiveList.js";
import Field from "../components/Field.jsx";
import { toForm, toLocalInput } from "../utils.js";
import * as api from "../api.js";

const emptyForm = { property: "", client: "", date: "", note: "" };

export default function Viewings() {
  const { items: viewings, error: loadError } = useLiveList("viewings", "viewing");
  const { items: properties } = useLiveList("properties", "property"); // for the dropdown
  const { items: clients } = useLiveList("clients", "client");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function startEdit(v) {
    // a viewing's property and client are populated objects, so keep only their ids
    setForm({ ...toForm(v, emptyForm), property: v.property._id, client: v.client._id, date: toLocalInput(v.date) });
    setEditingId(v._id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEdit() {
    setForm(emptyForm);
    setEditingId(null);
  }

  // CREATE or UPDATE (when editing, only date and note are sent: the server ignores the rest)
  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) await api.update("viewings", editingId, { date: form.date, note: form.note });
      else await api.create("viewings", form);
      cancelEdit();
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  const changeStatus = (v, status) => api.update("viewings", v._id, { status }).catch((err) => setError(err.message));
  const handleDelete = (v) => window.confirm("Delete this viewing?") && api.remove("viewings", v._id).catch((err) => setError(err.message));

  return (
    <>
      <form className={editingId ? "card form editing" : "card form"} onSubmit={handleSubmit}>
        <h3>{editingId ? "Edit viewing" : "Schedule viewing"}</h3>
        {(error || loadError) && <p className="error">{error || loadError}</p>}

        <div className="grid">
          <Field label="Property">
            <select name="property" value={form.property} onChange={handleChange} required disabled={!!editingId}>
              <option value="">Choose property</option>
              {properties.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
            </select>
          </Field>
          <Field label="Client">
            <select name="client" value={form.client} onChange={handleChange} required disabled={!!editingId}>
              <option value="">Choose client</option>
              {clients.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Date and time">
            <input name="date" type="datetime-local" value={form.date} onChange={handleChange} required />
          </Field>
          <Field label="Note">
            <input name="note" placeholder="e.g. meet at the gate" value={form.note} onChange={handleChange} />
          </Field>
        </div>

        <div className="form-actions">
          <button className="btn btn-primary">{editingId ? "Save changes" : "Schedule"}</button>
          {editingId && <button type="button" className="btn" onClick={cancelEdit}>Cancel</button>}
        </div>
      </form>

      <h3 className="section-title">Viewings <span className="count">{viewings.length}</span></h3>
      {viewings.length === 0 && <p className="empty">No viewings yet. Schedule one above.</p>}

      {viewings.map((v) => (
        <div className="card item" key={v._id}>
          <div className="item-top">
            <div>
              <h4>{v.property?.title} <span className="muted">with</span> {v.client?.name}</h4>
              <div className="chips">
                <span className="chip">{new Date(v.date).toLocaleString()}</span>
                {v.note && <span className="chip">{v.note}</span>}
              </div>
            </div>
            <select className={`status status-${v.status}`} value={v.status} onChange={(e) => changeStatus(v, e.target.value)}>
              <option value="scheduled">Scheduled</option>
              <option value="done">Done</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="actions">
            <button className="btn" onClick={() => startEdit(v)}>Edit</button>
            <button className="btn btn-danger" onClick={() => handleDelete(v)}>Delete</button>
          </div>
        </div>
      ))}
    </>
  );
}
