const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");
const router = express.Router();

const JWT_SECRET = "crowdcare_secret_change_this";

// Register
router.post("/register", async (req, res) => {
  const { name, email, password, role } = req.body;
  console.log("📩 Register request:", req.body);
  if (!name || !email || !password) return res.status(400).json({ message: "All fields required" });

  try {
    const hashed = await bcrypt.hash(password, 10);
    const checkSql = "SELECT id FROM users WHERE email = ?";
    db.query(checkSql, [email], (checkErr, rows) => {
      if (checkErr) {
        console.error("DB check error:", checkErr);
        return res.status(500).json({ message: "DB error" });
      }
      if (rows.length > 0) return res.status(400).json({ message: "Email already registered" });

      const sql = "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)";
      db.query(sql, [name, email, hashed, role || "user"], (err) => {
        if (err) {
          console.error("DB insert error:", err);
          return res.status(500).json({ message: "DB error" });
        }
        return res.json({ message: "User registered successfully" });
      });
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error" });
  }
});

// Login
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  console.log("📩 Login attempt:", email);
  const sql = "SELECT * FROM users WHERE email = ?";
  db.query(sql, [email], async (err, rows) => {
    if (err) {
      console.error("DB error:", err);
      return res.status(500).json({ message: "DB error" });
    }
    if (rows.length === 0) return res.status(400).json({ message: "Invalid email or password" });

    const user = rows[0];
    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: "2h" });
    res.json({
      message: "Login successful",
      token,
      role: user.role,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  });
});

module.exports = router;
