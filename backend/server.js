require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pool = require("./config/db");

const app = express();

const authRoutes = require("./routes/authRoutes");
const fileRoutes = require("./routes/fileRoutes"); // ✅ ADD THIS
const folderRoutes = require("./routes/folderRoutes");

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes); // ✅ ADD THIS
app.use("/api/folders", folderRoutes);

// Static folder
app.use("/uploads", express.static("uploads")); // ✅ ADD THIS

// Test Route
app.get("/", (req, res) => {
  res.send("🚀 Server is running");
});

// DB Test Route
app.get("/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({
      success: true,
      time: result.rows[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Server Start
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`✅ Server started on port ${PORT}`);
});