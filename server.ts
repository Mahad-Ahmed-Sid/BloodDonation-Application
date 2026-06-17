/**
 * @license Apache-2.0
 * server.ts - Core Express Server
 * Handles state-driven API proxies and integrates Vite middleware in development
 * to support immediate live testing directly from the workspace preview iframe.
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { getDB, addDonor, addRequest, initDB, hashPassword, registerUser } from './server/db.js';

// Initialize the file-backed database store
initDB();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse incoming request JSON and url-encoded payloads
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ==========================================
  // --- COMPLETE BACK-END API ROUTES ---
  // ==========================================

  // 0. User Authentication Endpoints (Signup and Login)
  app.post('/api/auth/signup', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password || !username.trim() || !password.trim()) {
      return res.status(400).json({ success: false, message: "Username and password are required." });
    }
    try {
      const hash = hashPassword(password);
      const user = registerUser(username, hash);
      res.json({
        success: true,
        user: { id: user.id, username: user.username }
      });
    } catch (e: any) {
      res.status(400).json({ success: false, message: e.message });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password || !username.trim() || !password.trim()) {
      return res.status(400).json({ success: false, message: "Username and password are required." });
    }
    try {
      const db = getDB();
      const user = db.users.find(u => u.username.toLowerCase() === username.trim().toLowerCase());
      if (!user) {
        return res.status(401).json({ success: false, message: "Invalid username or password." });
      }
      const hash = hashPassword(password);
      if (user.passwordHash !== hash) {
        return res.status(401).json({ success: false, message: "Invalid username or password." });
      }
      res.json({
        success: true,
        user: { id: user.id, username: user.username }
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // 1. Live Aggregate statistics & lists
  app.get('/api/stats', (req, res) => {
    try {
      const db = getDB();
      const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
      const stats: Record<string, number> = {};

      // Calculate count per blood group
      bloodGroups.forEach(bg => {
        stats[bg] = db.donors.filter(d => d.bloodGroup === bg).length;
      });

      res.json({
        success: true,
        stats,
        totalDonors: db.donors.length,
        recentDonors: db.donors.slice(0, 10), // Limit to 10
        recentRequests: db.requests.slice(0, 10) // Limit to 10
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // 2. Register a new donor
  app.post('/api/donors', (req, res) => {
    const { name, bloodGroup, contact, location } = req.body;

    if (!name || !bloodGroup || !contact || !location) {
      return res.status(400).json({ success: false, message: "All donor fields are required." });
    }

    try {
      const newDonor = addDonor({ name, bloodGroup, contact, location });
      res.json({ success: true, donor: newDonor });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // 3. Post a critical emergency request
  app.post('/api/requests', (req, res) => {
    const { patientName, bloodGroup, contact, location } = req.body;

    if (!patientName || !bloodGroup || !contact || !location) {
      return res.status(400).json({ success: false, message: "All emergency alert fields are required." });
    }

    try {
      const newRequest = addRequest({ patientName, bloodGroup, contact, location });
      res.json({ success: true, request: newRequest });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // 4. Live dynamic donor matching engine
  app.get('/api/matches', (req, res) => {
    const bloodGroup = (req.query.bloodGroup as string) || '';
    const location = (req.query.location as string) || '';

    try {
      const db = getDB();
      let matches = db.donors;

      // Filter by blood group if specified
      if (bloodGroup) {
        matches = matches.filter(d => d.bloodGroup.toLowerCase() === bloodGroup.toLowerCase());
      }

      // Filter by location (flexible subset matching) if specified
      if (location) {
        const queryLoc = location.toLowerCase();
        matches = matches.filter(d => d.location.toLowerCase().includes(queryLoc));
      }

      res.json({
        success: true,
        count: matches.length,
        data: matches
      });
    } catch (e: any) {
      res.status(500).json({ success: false, message: e.message });
    }
  });

  // ==========================================
  // --- VITE MIDDLEWARE CONFIGURATION ---
  // ==========================================
  if (process.env.NODE_ENV !== "production") {
    // Development Mode
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // Bind to 0.0.0.0 and port 3000 as explicitly required by container environment
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[LifeStream Match Backend] Serving active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
