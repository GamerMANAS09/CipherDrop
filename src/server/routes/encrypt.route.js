const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload.middleware");
const { encryptFile, decryptFile } = require("../controllers/encrypt.controller");

// POST /api/encrypt — upload file + password, get back .enc file
router.post("/encrypt", upload.single("file"), encryptFile);

// POST /api/decrypt — upload .enc file + password, get back original file
router.post("/decrypt", upload.single("file"), decryptFile);

module.exports = router;