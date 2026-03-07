const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const encryptRoute = require("./routes/encrypt.route");

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Create temp folders if they don't exist
const uploadDir = path.join(__dirname, "uploads");
const outputDir = path.join(__dirname, "encrypted");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir);
}

// Routes
app.use("/api", encryptRoute);

// Health check route
app.get("/", (req, res) => {
    res.json({ status: "Server is running" });
});

// Start server (accessible from other devices on the network)
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Local: http://localhost:${PORT}`);
    console.log(`Network: http://192.168.1.10:${PORT}`);
});