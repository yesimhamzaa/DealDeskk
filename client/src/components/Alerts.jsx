import { useEffect, useState } from "react";
import { useSocket } from "../context/SocketContext.jsx";

// Shows a banner whenever the server finds a property <-> client match (live, over WebSocket).
export default function Alerts() {
  const socket = useSocket();
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (!socket) return;

    const onMatch = (data) => {
      const text = data.property
        ? `"${data.property.title}" fits ${data.clients.map((c) => c.name).join(", ")}`
        : `${data.client.name} matches ${data.properties.map((p) => p.title).join(", ")}`;
      setAlerts((cur) => [...cur, { id: Date.now() + Math.random(), text }]);
    };

    socket.on("match:found", onMatch);
    return () => socket.off("match:found", onMatch);
  }, [socket]);

  const dismiss = (id) => setAlerts((cur) => cur.filter((a) => a.id !== id));

  return (
    <div className="alerts">
      {alerts.map((a) => (
        <div className="alert" key={a.id}>
          <span><b>New match:</b> {a.text}</span>
          <button className="close" onClick={() => dismiss(a.id)}>×</button>
        </div>
      ))}
    </div>
  );
}
