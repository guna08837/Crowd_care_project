const path = require("path");
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/task");
const certRoutes = require("./routes/certificate");

const app = express();
const PORT = 5000;

// middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// static frontend from backend/public
app.use(express.static(path.join(__dirname, "public")));

// serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/task", taskRoutes);
app.use("/api/certificate", certRoutes);

// fallback route: show login
app.get("/", (req, res) => res.sendFile(path.join(__dirname, "public", "login.html")));

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
