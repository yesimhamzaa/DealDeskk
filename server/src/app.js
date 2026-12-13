const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const propertyRoutes = require("./routes/propertyRoutes");
const clientRoutes = require("./routes/clientRoutes");
const viewingRoutes = require("./routes/viewingRoutes");
const errorHandler = require("./middleware/errorHandler");

// The Express app is built here (and exported) so tests can use it without starting a server.
const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*" }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/properties", propertyRoutes);
app.use("/api/clients", clientRoutes);
app.use("/api/viewings", viewingRoutes);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));
app.use(errorHandler); // must be last

module.exports = app;
