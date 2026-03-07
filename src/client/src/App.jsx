import { useState, useRef } from "react";
import JSZip from "jszip";
import "./App.css";

const API = "http://localhost:5000/api";

// === UTILS ===
function getFileIcon(name) {
    const ext = name.split(".").pop().toLowerCase();
    const icons = { pdf:"📄", jpg:"🖼", jpeg:"🖼", png:"🖼", gif:"🖼", mp4:"🎬", mp3:"🎵", zip:"📦", rar:"📦", doc:"📝", docx:"📝", txt:"📃", enc:"🔒", js:"💻", py:"💻", java:"💻" };
    return icons[ext] || "📁";
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function getFileType(name) {
    const ext = name.split(".").pop().toLowerCase();
    const types = { pdf:"PDF Document", jpg:"JPEG Image", jpeg:"JPEG Image", png:"PNG Image", mp4:"MP4 Video", mp3:"MP3 Audio", zip:"ZIP Archive", doc:"Word Document", docx:"Word Document", txt:"Text File", enc:"Encrypted File", js:"JavaScript", py:"Python", java:"Java" };
    return types[ext] || ext.toUpperCase() + " File";
}

function getStrength(pw) {
    if (!pw) return 0;
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
}

function downloadBlob(blob, name) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    window.URL.revokeObjectURL(url);
}

async function encryptFile(file, password, operation, encMode = "standard") {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("password", password);
    if (operation === "encrypt") formData.append("mode", encMode);
    const res = await fetch(`${API}/${operation}`, { method: "POST", body: formData });
    if (!res.ok) { const e = await res.json(); throw new Error(e.error || "Something went wrong"); }
    const blob = await res.blob();
    const name = operation === "encrypt" ? file.name + ".enc" : file.name.replace(".enc", "");
    return { blob, name };
}

async function zipFiles(files) {
    const zip = new JSZip();
    for (const f of files) { const buf = await f.arrayBuffer(); zip.file(f.name, buf); }
    const blob = await zip.generateAsync({ type: "blob" });
    return new File([blob], "files.zip", { type: "application/zip" });
}

// Runs progress steps up to 85%, then holds — API call resolves to 100%
function simulateProgress(steps, setProgress, setLabel) {
    let i = 0;
    const run = () => {
        if (i >= steps.length) return;
        setLabel(steps[i].label); setProgress(steps[i].pct);
        i++; setTimeout(run, steps[i - 1].delay);
    };
    run();
}

const ENCRYPT_STEPS = [
    { label: "Reading file...", pct: 20, delay: 500 },
    { label: "Applying Custom Cipher...", pct: 45, delay: 600 },
    { label: "Running AES-256 GCM...", pct: 70, delay: 600 },
    { label: "Encoding output...", pct: 85, delay: 500 },
];
const DECRYPT_STEPS = [
    { label: "Reading encrypted file...", pct: 20, delay: 500 },
    { label: "AES-256 GCM decryption...", pct: 50, delay: 600 },
    { label: "Reversing Custom Cipher...", pct: 70, delay: 600 },
    { label: "Restoring original file...", pct: 85, delay: 500 },
];

const STRENGTH_LABELS = ["", "Weak", "Weak", "Fair", "Strong", "Very Strong"];
const STRENGTH_COLORS = ["", "#ef4444", "#f97316", "#eab308", "#22c55e", "#10b981"];

// === MAIN APP ===
export default function App() {
    const [mode, setMode] = useState("encrypt");
    const [files, setFiles] = useState([]);
    const [password, setPassword] = useState("");
    const [showPw, setShowPw] = useState(false);
    const [encOption, setEncOption] = useState("separate");
    const [encMode, setEncMode] = useState("standard"); // "standard" or "maximum"
    const [status, setStatus] = useState(null);
    const [errorMsg, setErrorMsg] = useState("");
    const [progress, setProgress] = useState(0);
    const [progressLabel, setProgressLabel] = useState("");
    const [currentIdx, setCurrentIdx] = useState(0);
    const [results, setResults] = useState([]);
    const [dragging, setDragging] = useState(false);
    const fileInputRef = useRef();

    const strength = getStrength(password);

    const addFiles = (newFiles) => {
        const arr = Array.from(newFiles);
        const existing = files.map(f => f.name);
        setFiles(prev => [...prev, ...arr.filter(f => !existing.includes(f.name))]);
    };

    const reset = () => {
        setFiles([]); setPassword(""); setStatus(null); setErrorMsg("");
        setProgress(0); setProgressLabel(""); setCurrentIdx(0); setResults([]);
        setEncOption("separate"); setEncMode("standard"); setDragging(false);
    };

    const handleModeChange = (m) => { setMode(m); reset(); };

    const handleSubmit = async () => {
        if (files.length === 0) return setErrorMsg("Please select at least one file.");
        if (!password) return setErrorMsg("Please enter a password.");
        setErrorMsg(""); setStatus("loading");

        try {
            const steps = mode === "encrypt" ? ENCRYPT_STEPS : DECRYPT_STEPS;

            if (encOption === "zip" && files.length > 1) {
                setCurrentIdx(1); setProgressLabel("Zipping files..."); setProgress(10);
                const zipped = await zipFiles(files);
                simulateProgress(steps, setProgress, setProgressLabel); // runs in background, caps at 85%
                const result = await encryptFile(zipped, password, mode, encMode); // waits for real API
                setProgress(100); setProgressLabel("Done!"); setResults([result]);
                setTimeout(() => setStatus("success"), 300);
                return;
            }

            const allResults = [];
            for (let i = 0; i < files.length; i++) {
                setCurrentIdx(i + 1); setProgress(0);
                simulateProgress(steps, setProgress, setProgressLabel); // runs in background, caps at 85%
                const result = await encryptFile(files[i], password, mode, encMode); // waits for real API
                allResults.push(result);
            }
            setProgress(100); setProgressLabel("Done!"); setResults(allResults);
            setTimeout(() => setStatus("success"), 300);

        } catch (err) {
            setStatus("error");
            setErrorMsg(err.message || "Could not connect to server. Make sure it's running.");
        }
    };

    const currentFileName = encOption === "zip" && files.length > 1
        ? "files.zip"
        : files[currentIdx - 1]?.name || "";

    return (
        <div className="app">
            <div className="bg-grid" />
            <div className="bg-glow" />

            <div className="container">
                {/* HEADER */}
                <header>
                    <div className="logo">
                        <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                            <rect width="36" height="36" rx="10" fill="#00ff88" fillOpacity="0.15" />
                            <path d="M18 8L10 13V18C10 22.4 13.5 26.5 18 28C22.5 26.5 26 22.4 26 18V13L18 8Z" stroke="#00ff88" strokeWidth="1.5" fill="none"/>
                            <circle cx="18" cy="18" r="3" fill="#00ff88"/>
                            <path d="M18 15V13M18 23V21" stroke="#00ff88" strokeWidth="1.5" strokeLinecap="round"/>
                        </svg>
                        <span className="logo-text">CipherDrop</span>
                    </div>
                    <p className="tagline">AES-GCM + Custom Cipher Encryption</p>
                    <p className="sub-tagline">Secure file encryption · Built with Java + React</p>
                </header>

                {/* MODE TOGGLE */}
                <div className="mode-toggle">
                    <button className={`mode-btn ${mode === "encrypt" ? "active" : ""}`} onClick={() => handleModeChange("encrypt")}>🔒 Encrypt</button>
                    <button className={`mode-btn ${mode === "decrypt" ? "active" : ""}`} onClick={() => handleModeChange("decrypt")}>🔓 Decrypt</button>
                </div>

                {/* MAIN CARD */}
                <div className="card">
                    {status === "success" ? (
                        /* SUCCESS SCREEN */
                        <div className="success-screen">
                            <div className="success-badge">✓</div>
                            <div className="success-title">{mode === "encrypt" ? "Encryption Complete!" : "Decryption Complete!"}</div>
                            <div className="success-filename">{results.length === 1 ? `→ ${results[0].name}` : `→ ${results.length} files processed`}</div>
                            <div className="sec-badges">
                                <div className="sec-badge">🛡 AES-256 GCM</div>
                                <div className="sec-badge">🔀 Custom Cipher</div>
                                <div className="sec-badge">🔑 PBKDF2</div>
                            </div>
                            {results.length === 1 ? (
                                <button className="btn-primary" style={{marginBottom:"0.75rem"}} onClick={() => downloadBlob(results[0].blob, results[0].name)}>
                                    ⬇ Download {mode === "encrypt" ? "Encrypted" : "Decrypted"} File
                                </button>
                            ) : (
                                <div className="download-list">
                                    {results.map((r, i) => (
                                        <div key={i} className="download-item">
                                            <span className="download-item-name">{r.name}</span>
                                            <button className="download-item-btn" onClick={() => downloadBlob(r.blob, r.name)}>⬇ Download</button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <button className="btn-secondary" onClick={reset}>Process More Files</button>
                        </div>

                    ) : status === "loading" ? (
                        /* PROGRESS SCREEN */
                        <div className="progress-screen">
                            <div className="progress-header">
                                <div className="progress-file-icon">{getFileIcon(currentFileName)}</div>
                                <div style={{minWidth:0}}>
                                    <div className="progress-file-name">{currentFileName}</div>
                                    <div className="progress-file-op">
                                        {mode === "encrypt" ? "Encrypting..." : "Decrypting..."}
                                        {(encOption === "separate" && files.length > 1) && ` (${currentIdx} of ${files.length})`}
                                    </div>
                                </div>
                            </div>
                            <div className="progress-track"><div className="progress-fill" style={{width:`${progress}%`}} /></div>
                            <div className="progress-meta">
                                <span className="progress-lbl">{progressLabel}</span>
                                <span className="progress-pct">{progress}%</span>
                            </div>
                            <div className="progress-steps">
                                {(mode === "encrypt" ? ENCRYPT_STEPS : DECRYPT_STEPS).map((s, i) => {
                                    const activeIdx = progress < 40 ? 0 : progress < 65 ? 1 : progress < 90 ? 2 : progress < 100 ? 3 : 4;
                                    return (
                                        <div key={i} className={`progress-step ${i === activeIdx ? "active" : i < activeIdx ? "done" : ""}`}>
                                            {i < activeIdx ? <span className="step-check">✓</span> : i === activeIdx ? <div className="step-spinner" /> : <span className="step-placeholder" />}
                                            {s.label.replace("...", "")}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                    ) : (
                        /* MAIN FORM */
                        <>
                            {/* DROPZONE */}
                            <div
                                className={`dropzone ${dragging ? "dragging" : ""} ${files.length > 0 ? "has-files" : ""}`}
                                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
                                onClick={files.length === 0 ? () => fileInputRef.current.click() : undefined}
                            >
                                <input type="file" ref={fileInputRef} style={{display:"none"}} multiple onChange={(e) => addFiles(e.target.files)} />
                                {files.length > 0 ? (
                                    <div className="file-list">
                                        <div className="file-list-header">
                                            <span className="file-list-title">{files.length} file{files.length > 1 ? "s" : ""} selected</span>
                                            <button className="add-more-btn" onClick={() => fileInputRef.current.click()}>+ Add more</button>
                                        </div>
                                        {files.map((f, i) => (
                                            <div key={i} className="file-item">
                                                <div className="file-item-icon">{getFileIcon(f.name)}</div>
                                                <div className="file-item-info">
                                                    <span className="file-item-name">{f.name}</span>
                                                    <div className="file-item-meta">
                                                        <span className="file-chip">{formatSize(f.size)}</span>
                                                        <span className="file-chip">{getFileType(f.name)}</span>
                                                        <span className="file-chip ready"><span className="ready-dot" />Ready</span>
                                                    </div>
                                                </div>
                                                <button className="remove-file" onClick={(e) => { e.stopPropagation(); setFiles(files.filter((_,idx) => idx !== i)); }}>✕</button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div>
                                        <div className="drop-icon">
                                            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
                                                <path d="M20 8V28M20 8L13 15M20 8L27 15" stroke="#00ff88" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                <path d="M8 30H32" stroke="#00ff88" strokeWidth="2" strokeLinecap="round" opacity="0.4"/>
                                            </svg>
                                        </div>
                                        <p className="drop-text">Drop your files here</p>
                                        <p className="drop-sub">or click to browse — multiple files supported</p>
                                    </div>
                                )}
                            </div>

                            {/* ENCRYPTION OPTIONS - only show for multiple files in encrypt mode */}
                            {mode === "encrypt" && files.length > 1 && (
                                <div className="enc-options">
                                    <span className="enc-options-label">Encryption Mode</span>
                                    <div className="enc-options-group">
                                        {[
                                            { val: "separate", title: "Encrypt Separately", desc: "Each file gets its own .enc file", icon: "🗂" },
                                            { val: "zip", title: "Zip & Encrypt as One", desc: "Bundle all files into one encrypted archive", icon: "📦" },
                                        ].map(opt => (
                                            <div key={opt.val} className={`enc-option ${encOption === opt.val ? "selected" : ""}`} onClick={() => setEncOption(opt.val)}>
                                                <div className="enc-radio"><div className="enc-radio-dot" /></div>
                                                <div className="enc-option-text">
                                                    <div className="enc-option-title">{opt.title}</div>
                                                    <div className="enc-option-desc">{opt.desc}</div>
                                                </div>
                                                <div className="enc-option-icon">{opt.icon}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ENCRYPTION STRENGTH - only in encrypt mode */}
                            {mode === "encrypt" && (
                                <div className="enc-options">
                                    <span className="enc-options-label">Encryption Strength</span>
                                    <div className="enc-options-group">
                                        {[
                                            { val: "standard", title: "Standard", desc: "AES-256 + Custom Cipher · smaller file size", icon: "🛡" },
                                            { val: "maximum", title: "Maximum", desc: "AES-256 + Custom Cipher + Double Base64 · harder to reverse engineer", icon: "🔐" },
                                        ].map(opt => (
                                            <div key={opt.val} className={`enc-option ${encMode === opt.val ? "selected" : ""}`} onClick={() => setEncMode(opt.val)}>
                                                <div className="enc-radio"><div className="enc-radio-dot" /></div>
                                                <div className="enc-option-text">
                                                    <div className="enc-option-title">{opt.title}</div>
                                                    <div className="enc-option-desc">{opt.desc}</div>
                                                </div>
                                                <div className="enc-option-icon">{opt.icon}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* PASSWORD */}
                            <div className="password-section">
                                <label className="label">Password</label>
                                <div className="password-wrap">
                                    <input type={showPw ? "text" : "password"} className="input" placeholder="Enter encryption password" value={password} onChange={(e) => setPassword(e.target.value)} />
                                    <button className="toggle-pw" onClick={() => setShowPw(!showPw)}>{showPw ? "🙈" : "👁"}</button>
                                </div>
                                {password && mode === "encrypt" && (
                                    <div className="strength-bar">
                                        <div className="strength-track">
                                            {[1,2,3,4,5].map(i => <div key={i} className="strength-seg" style={{background: i <= strength ? STRENGTH_COLORS[strength] : "#1a1a2e"}} />)}
                                        </div>
                                        <span className="strength-lbl" style={{color: STRENGTH_COLORS[strength]}}>{STRENGTH_LABELS[strength]}</span>
                                    </div>
                                )}
                            </div>

                            {errorMsg && <div className="error-msg">⚠ {errorMsg}</div>}

                            <button className="btn-primary" onClick={handleSubmit}>
                                {mode === "encrypt" ? "🔒 Encrypt" : "🔓 Decrypt"}
                                {files.length > 1 ? ` (${files.length} files)` : " File"}
                            </button>
                        </>
                    )}
                </div>

                {/* PIPELINE - only in encrypt mode on main form */}
                {mode === "encrypt" && !status && (
                    <div className="pipeline">
                        <div className="pipeline-title">Encryption Pipeline</div>
                        <div className="pipeline-steps">
                            {[["📄","Plain File"],["🔀","Custom XOR Cipher"],["🛡","AES-256 GCM"],["🔒","Encrypted File"]].map(([icon, lbl], i, arr) => (
                                <>
                                    <div key={lbl} className="pipe-step">
                                        <div className="pipe-icon">{icon}</div>
                                        <div className="pipe-lbl">{lbl}</div>
                                    </div>
                                    {i < arr.length - 1 && <div key={i+"arrow"} className="pipe-arrow">→</div>}
                                </>
                            ))}
                        </div>
                    </div>
                )}

                {/* INFO STRIP */}
                <div className="info-strip">
                    {["AES-256 GCM", "Custom XOR Cipher", "PBKDF2 Key Derivation"].map(t => (
                        <div key={t} className="info-item"><span className="info-dot" />{t}</div>
                    ))}
                </div>

                {/* FOOTER */}
                <footer>
                    <p className="footer-text">Built by Manas · Hybrid Encryption Engine</p>
                    <div className="social-links">
                        <a href="https://github.com/GamerMANAS09" target="_blank" rel="noopener noreferrer" className="social-btn">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
                            GitHub
                        </a>
                        <a href="https://www.linkedin.com/in/manas-londhe-349b4a28a/" target="_blank" rel="noopener noreferrer" className="social-btn linkedin">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>
                            LinkedIn
                        </a>
                    </div>
                </footer>
            </div>
        </div>
    );
}