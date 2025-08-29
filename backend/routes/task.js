const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const db = require("../db");
const router = express.Router();

// ensure uploads folder
const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// multer setup
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname || ".jpg"));
  }
});
const upload = multer({ storage });

// Create task (org/admin)
router.post("/create", (req, res) => {
  const { title, description, created_by } = req.body;
  if (!title || !created_by) return res.status(400).json({ message: "title and created_by required" });
  const sql = "INSERT INTO tasks (title, description, created_by) VALUES (?, ?, ?)";
  db.query(sql, [title, description || "", created_by], (err) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json({ message: "Task created successfully" });
  });
});

// list open tasks
router.get("/open", (req, res) => {
  const sql = "SELECT t.*, u.name AS org_name FROM tasks t LEFT JOIN users u ON t.created_by = u.id ORDER BY t.id DESC";
  db.query(sql, (err, rows) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json(rows);
  });
});

// assign task to user
router.post("/assign", (req, res) => {
  const { user_id, task_id } = req.body;
  if (!user_id || !task_id) return res.status(400).json({ message: "user_id and task_id required" });
  const sql = "INSERT INTO user_tasks (user_id, task_id, status) VALUES (?, ?, 'pending')";
  db.query(sql, [user_id, task_id], (err) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json({ message: "Task assigned!" });
  });
});

// tasks assigned to user
router.get("/assigned/:userId", (req, res) => {
  const sql = `
    SELECT ut.id AS user_task_id, t.id AS task_id, t.title, t.description, ut.status, ut.proof_path, ut.comment
    FROM user_tasks ut
    JOIN tasks t ON ut.task_id = t.id
    WHERE ut.user_id = ? ORDER BY ut.id DESC
  `;
  db.query(sql, [req.params.userId], (err, rows) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json(rows);
  });
});

// user uploads proof of completion (multipart/form-data)
router.post("/complete", upload.single("proof"), (req, res) => {
  const { user_task_id } = req.body;
  if (!user_task_id || !req.file) return res.status(400).json({ message: "user_task_id and proof file required" });
  const proofPath = `/uploads/${req.file.filename}`;
  const sql = "UPDATE user_tasks SET status='completed', proof_path=? WHERE id=?";
  db.query(sql, [proofPath, user_task_id], (err) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json({ message: "Proof uploaded. Awaiting verification.", proofPath });
  });
});

// org: list pending submissions for tasks created by this org
router.get("/submissions/pending/:orgId", (req, res) => {
  const sql = `
    SELECT ut.id AS user_task_id, ut.status, ut.proof_path, ut.comment,
           t.id AS task_id, t.title, t.created_by,
           u.id AS user_id, u.name AS user_name, u.email AS user_email
    FROM user_tasks ut
    JOIN tasks t ON ut.task_id = t.id
    JOIN users u ON ut.user_id = u.id
    WHERE t.created_by = ? AND ut.status = 'completed'
    ORDER BY ut.id DESC
  `;
  db.query(sql, [req.params.orgId], (err, rows) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json(rows);
  });
});

// org verifies submission (approve -> verified, comment)
router.post("/verify", (req, res) => {
  const { user_task_id, approve, comment } = req.body;
  if (!user_task_id) return res.status(400).json({ message: "user_task_id required" });
  const newStatus = approve ? "verified" : "pending";
  const sql = "UPDATE user_tasks SET status=?, comment=? WHERE id=?";
  db.query(sql, [newStatus, comment || "", user_task_id], (err) => {
    if (err) { console.error(err); return res.status(500).json({ message: "DB error" }); }
    res.json({ message: `Submission ${approve ? "approved" : "set to pending"}` });
  });
});

module.exports = router;
