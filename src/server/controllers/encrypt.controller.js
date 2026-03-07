const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

const JAVA_BIN = '"C:\\Program Files\\Java\\jdk-23\\bin\\java"';
const JAVA_DIR = path.join(__dirname, "../java");
const OUT_DIR  = path.join(__dirname, "../java/out");

function runJava(args) {
    return new Promise((resolve, reject) => {
        const cmd = `${JAVA_BIN} -cp "${OUT_DIR}" Main ${args}`;
        exec(cmd, { cwd: JAVA_DIR }, (error, stdout, stderr) => {
            if (error) {
                const msg = stderr.includes("Wrong password") ? "Wrong password or corrupted file." : stderr || error.message;
                return reject(new Error(msg));
            }
            resolve(stdout);
        });
    });
}

exports.encryptFile = async (req, res) => {
    const file     = req.file;
    const password = req.body.password;
    const mode     = req.body.mode || "standard"; // "standard" or "maximum"

    if (!file || !password) return res.status(400).json({ error: "File and password are required." });

    const outputPath = file.path + ".enc";

    try {
        await runJava(`encrypt "${file.path}" "${outputPath}" "${password}" ${mode}`);
        res.download(outputPath, path.basename(file.originalname) + ".enc", () => {
            fs.unlinkSync(file.path);
            fs.unlinkSync(outputPath);
        });
    } catch (err) {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        res.status(500).json({ error: err.message });
    }
};

exports.decryptFile = async (req, res) => {
    const file     = req.file;
    const password = req.body.password;

    if (!file || !password) return res.status(400).json({ error: "File and password are required." });

    const originalName = file.originalname.replace(".enc", "");
    const outputPath   = path.join(path.dirname(file.path), originalName);

    try {
        await runJava(`decrypt "${file.path}" "${outputPath}" "${password}"`);
        res.download(outputPath, originalName, () => {
            fs.unlinkSync(file.path);
            fs.unlinkSync(outputPath);
        });
    } catch (err) {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        res.status(500).json({ error: err.message });
    }
};