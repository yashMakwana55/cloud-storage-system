const express = require("express");
const router = express.Router();
const multer = require("multer");
const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");
const path = require("path");
const fs = require("fs");
const jwt = require("jsonwebtoken");

// =========================
// Storage Config
// =========================
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" + file.originalname;
    cb(null, uniqueName);
  },
});

const upload = multer({ storage });

// =========================
// Upload File
// =========================
router.post(
  "/upload",
  authMiddleware,
  upload.single("file"),
  async (req, res) => {
    try {
      const file = req.file;

      if (!file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const owner_id = req.user.id;

      const result = await pool.query(
        `INSERT INTO files 
        (name, mime_type, size_bytes, storage_key, owner_id)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [
          file.originalname,
          file.mimetype,
          file.size,
          file.filename,
          owner_id,
        ]
      );

      res.json(result.rows[0]);
    } catch (err) {
      console.error("UPLOAD ERROR:", err);
      res.status(500).json({ message: "Upload failed" });
    }
  }
);

// =========================
// Get Files (User Only)
// =========================
router.get("/", authMiddleware, async (req, res) => {
  try {
    const user_id = req.user.id;

    const result = await pool.query(
      `SELECT * FROM files 
       WHERE owner_id = $1 AND is_deleted = false
       ORDER BY created_at DESC`,
      [user_id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Fetch error" });
  }
});

// =========================
// Move File
// =========================
router.put("/move/:id", authMiddleware, async (req, res) => {
  try {
    const file_id = req.params.id;
    const { folder_id } = req.body;
    const user_id = req.user.id;

    const result = await pool.query(
      `UPDATE files 
       SET folder_id = $1 
       WHERE id = $2 AND owner_id = $3`,
      [folder_id, file_id, user_id]
    );

    if (result.rowCount === 0) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    res.json({ message: "File moved successfully ✅" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Move error" });
  }
});

// =========================
// Delete (Soft Delete)
// =========================
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const file_id = req.params.id;
    const user_id = req.user.id;

    const result = await pool.query(
      `UPDATE files 
       SET is_deleted = true 
       WHERE id = $1 AND owner_id = $2`,
      [file_id, user_id]
    );

    if (result.rowCount === 0) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    res.json({ message: "File moved to trash ✅" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Delete error" });
  }
});

// =========================
// Get Trash Files
// =========================
router.get("/trash", authMiddleware, async (req, res) => {
  try {
    const user_id = req.user.id;

    const result = await pool.query(
      `SELECT * FROM files 
       WHERE owner_id = $1 AND is_deleted = true`,
      [user_id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Trash fetch error" });
  }
});

// =========================
// Restore File
// =========================
router.put("/restore/:id", authMiddleware, async (req, res) => {
  try {
    const file_id = req.params.id;
    const user_id = req.user.id;

    const result = await pool.query(
      `UPDATE files 
       SET is_deleted = false 
       WHERE id = $1 AND owner_id = $2`,
      [file_id, user_id]
    );

    if (result.rowCount === 0) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    res.json({ message: "File restored ✅" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Restore error" });
  }
});

// =========================
// Download File
// =========================
router.get("/download/:id", async (req, res) => {
  try {
    const token =
      req.headers.authorization?.split(" ")[1] || req.query.token;

    if (!token) {
      return res.status(401).json({ message: "No token" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user_id = decoded.id;

    const file_id = req.params.id;

    const result = await pool.query(
      `SELECT * FROM files WHERE id = $1 AND owner_id = $2`,
      [file_id, user_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "File not found" });
    }

    const file = result.rows[0];

    const filePath = path.join(__dirname, "../uploads", file.storage_key);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "File missing" });
    }

    res.download(filePath, file.name);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Download error" });
  }
});

// =========================
// Search File
// =========================

router.get("/search", authMiddleware, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { query } = req.query;

    const result = await pool.query(
      `SELECT * FROM files 
       WHERE owner_id = $1 
       AND is_deleted = false
       AND name ILIKE $2
       ORDER BY created_at DESC`,
      [user_id, `%${query}%`]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Search error" });
  }
});

module.exports = router;