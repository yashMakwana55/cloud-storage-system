const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

/* =========================
   Create Folder
========================= */
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { name, parent_id = null } = req.body;
    const owner_id = req.user.id;

    const result = await pool.query(
      `INSERT INTO folders (name, owner_id, parent_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, owner_id, parent_id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error("CREATE FOLDER ERROR:", err);
    res.status(500).json({ message: "Folder create error" });
  }
});

/* =========================
   Get Folders
========================= */
router.get("/", authMiddleware, async (req, res) => {
  try {
    const owner_id = req.user.id;

    const result = await pool.query(
      `SELECT * FROM folders 
       WHERE owner_id = $1 AND is_deleted = false
       ORDER BY created_at DESC`,
      [owner_id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Fetch folders error" });
  }
});

/* =========================
   Delete Folder (Soft Delete)
========================= */
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const folder_id = req.params.id;

    await pool.query(
      `UPDATE folders SET is_deleted = true WHERE id = $1`,
      [folder_id]
    );

    res.json({ message: "Folder moved to trash" });
  } catch (err) {
    res.status(500).json({ message: "Delete error" });
  }
});

module.exports = router;