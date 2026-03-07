const multer = require("multer");
const path = require("path");

// Store uploaded files in /uploads with original filename
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, "../uploads"));
    },
    filename: (req, file, cb) => {
        // Keep original filename, add timestamp to avoid conflicts
        const uniqueName = Date.now() + "_" + file.originalname;
        cb(null, uniqueName);
    },
});

// No file type restriction — we encrypt/decrypt any file
const upload = multer({ storage });

module.exports = upload;