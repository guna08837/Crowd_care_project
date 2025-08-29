const express = require("express");
const db = require("../db");
const router = express.Router();

// issue certificate
router.post("/issue", (req, res) => {
  const { user_id, task_id, certificate_name } = req.body;
  if (!user_id || !task_id || !certificate_name) return res.status(400).json({ message: "user_id, task_id, certificate_name required" });
  const sql = "INSERT INTO certificates (user_id, task_id, certificate_name) VALUES (?, ?, ?)";
  db.query(sql, [user_id, task_id, certificate_name], (err) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json({ message: "Certificate issued" });
  });
});

// list user's certificates
router.get("/user/:id", (req, res) => {
  const sql = `
    SELECT c.id, c.certificate_name, c.issued_date, t.title AS task_title
    FROM certificates c
    LEFT JOIN tasks t ON c.task_id = t.id
    WHERE c.user_id = ? ORDER BY c.id DESC
  `;
  db.query(sql, [req.params.id], (err, rows) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json(rows);
  });
});

// optional: download certificate (placeholder)
router.get("/download/:id", (req, res) => {
  const sql = "SELECT * FROM certificates WHERE id = ?";
  db.query(sql, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ message: "DB error" });
    if (rows.length === 0) return res.status(404).json({ message: "Not found" });
    res.json(rows[0]);
  });
});

module.exports = router;
