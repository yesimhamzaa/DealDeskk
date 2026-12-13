import { useEffect, useState } from "react";
import * as api from "../api.js";
import { useSocket } from "../context/SocketContext.jsx";

// Loads a list over HTTP, then keeps it up to date from WebSocket events.
//   resource  -> API name, e.g. "properties"
//   eventName -> event prefix, e.g. "property" (server sends property:created, ...)
export function useLiveList(resource, eventName) {
  const socket = useSocket();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  // 1) first load over HTTP
  useEffect(() => {
    api.list(resource).then(setItems).catch((err) => setError(err.message));
  }, [resource]);

  // 2) live changes over WebSocket (from any user of the agency)
  useEffect(() => {
    if (!socket) return;

    const onCreated = (doc) => setItems((cur) => (cur.some((i) => i._id === doc._id) ? cur : [doc, ...cur]));
    const onUpdated = (doc) => setItems((cur) => cur.map((i) => (i._id === doc._id ? doc : i)));
    const onDeleted = ({ _id }) => setItems((cur) => cur.filter((i) => i._id !== _id));

    socket.on(`${eventName}:created`, onCreated);
    socket.on(`${eventName}:updated`, onUpdated);
    socket.on(`${eventName}:deleted`, onDeleted);

    return () => {
      socket.off(`${eventName}:created`, onCreated);
      socket.off(`${eventName}:updated`, onUpdated);
      socket.off(`${eventName}:deleted`, onDeleted);
    };
  }, [socket, eventName]);

  return { items, error };
}
