# CipherDrop

CipherDrop is a web app for password-based file encryption and decryption. It uses a React frontend, an Express API, and a Java backend that processes files with AES-GCM and a custom transformation. You can encrypt multiple files individually or bundle them into a ZIP archive before encrypting.

## Run locally on Windows

Install Node.js 22.12 or later with npm and JDK 23 with `javac` on your `PATH`. The server expects Java at `C:\Program Files\Java\jdk-23\bin\java.exe`. If your JDK is installed elsewhere, update `JAVA_BIN` in [the encryption controller](src/server/controllers/encrypt.controller.js).

From the repository root, install dependencies and compile the Java backend in PowerShell:

```powershell
npm install
npm --prefix src/server install
npm --prefix src/client install
New-Item -ItemType Directory -Force src/server/java/out | Out-Null
javac -d src/server/java/out src/server/java/*.java
```

Start the API from the repository root:

```powershell
npm --prefix src/server start
```

In a second terminal, start the frontend:

```powershell
npm --prefix src/client run dev
```

Open the URL Vite prints, usually [http://localhost:5173](http://localhost:5173). The frontend sends requests to the Express server on port `5000`. Open [http://localhost:5000](http://localhost:5000) to check that the API is running.

## Encrypt and decrypt files

1. Select **Encrypt**, add one or more files, and enter a password. For multiple files, choose whether to encrypt them separately or as one ZIP archive. Run encryption and download the `.enc` output.
2. Select **Decrypt**, add the `.enc` file, and enter the same password. Download the restored file or ZIP archive after decryption.

The browser sends files and passwords to the local API over HTTP. Use sample files when trying the app locally.
