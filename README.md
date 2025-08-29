# CrowdCare (Local Fullstack)

## What this archive contains
- backend/: Node.js + Express backend with routes for auth, tasks, certificates.
- backend/public/: Plain HTML/CSS/JS frontend (no React).
- schema.sql: SQL file to create the 'crowdcare' database and tables.

## Quick start
1. Ensure MySQL is running and you can connect with user `root` and password `Guna@sql`.
2. Run the schema: `mysql -u root -p < schema.sql` (enter password when prompted).
3. Install backend deps:
   ```bash
   cd backend
   npm install
   ```
4. Create uploads dir:
   ```bash
   mkdir uploads
   ```
5. Start server:
   ```bash
   node server.js
   ```
6. Open `http://localhost:5000/login.html` and signup/login.

## Notes
- Uploaded proof images are saved to backend/uploads and served at /uploads/<filename>.
- Replace backend/public/images/logo.png with your logo.
- If you want a zip of this folder, create it with zip/Compress-Archive commands on your machine.
