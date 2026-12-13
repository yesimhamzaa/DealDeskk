import { useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import Properties from "./Properties.jsx";
import Clients from "./Clients.jsx";
import Viewings from "./Viewings.jsx";
import Team from "./Team.jsx";

export default function Dashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("properties");

  const tabs = [
    { key: "properties", label: "Properties" },
    { key: "clients", label: "Clients" },
    { key: "viewings", label: "Viewings" },
    ...(user.role === "manager" ? [{ key: "team", label: "Team" }] : []),
  ];

  return (
    <>
      <nav className="tabs">
        {tabs.map((t) => (
          <button key={t.key} className={tab === t.key ? "tab active" : "tab"} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "properties" && <Properties />}
      {tab === "clients" && <Clients />}
      {tab === "viewings" && <Viewings />}
      {tab === "team" && <Team />}
    </>
  );
}
