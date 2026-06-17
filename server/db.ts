/**
 * @license Apache-2.0
 * server/db.ts - Local Persistent file-backed database helper
 * Acts identically to SQLite for clean, zero-dependency local Node.js operations.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface User {
  id: number;
  username: string;
  passwordHash: string;
  createdAt: string;
}

export interface Donor {
  id: number;
  name: string;
  bloodGroup: string;
  contact: string;
  location: string;
  createdAt: string;
  userId?: number;
}

export interface EmergencyRequest {
  id: number;
  patientName: string;
  bloodGroup: string;
  contact: string;
  location: string;
  status: 'Pending' | 'Completed';
  createdAt: string;
  userId?: number;
}

export interface DatabaseSchema {
  donors: Donor[];
  requests: EmergencyRequest[];
  users: User[];
}

const DB_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Realistic starting seed data to make the live presentation feel populated and operational
const initialSeedData: DatabaseSchema = {
  users: [],
  donors: [
    {
      id: 1,
      name: "Marcus Aurelius",
      bloodGroup: "O+",
      contact: "+1 (555) 012-3456",
      location: "Downtown, Metro City",
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString() // 4 days ago
    },
    {
      id: 2,
      name: "Sophia Carter",
      bloodGroup: "A-",
      contact: "+1 (555) 890-1234",
      location: "Westside Hospital District",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString() // 2 days ago
    },
    {
      id: 3,
      name: "Liam Johnson",
      bloodGroup: "B+",
      contact: "+1 (555) 432-1098",
      location: "North Suburbs",
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString() // 1 day ago
    },
    {
      id: 4,
      name: "Amara Patel",
      bloodGroup: "AB+",
      contact: "+1 (555) 765-4321",
      location: "East Riverfront",
      createdAt: new Date(Date.now() - 18 * 60 * 60 * 100).toISOString() // 18 hours ago
    },
    {
      id: 5,
      name: "David Vance",
      bloodGroup: "O-",
      contact: "+1 (555) 901-2345",
      location: "Downtown, Metro City",
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString() // 12 hours ago
    },
    {
      id: 6,
      name: "Ella Rodriguez",
      bloodGroup: "A+",
      contact: "+1 (555) 345-6789",
      location: "South Valley Heights",
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() // 3 days ago
    }
  ],
  requests: [
    {
      id: 1,
      patientName: "St. Jude ICU - Case 902",
      bloodGroup: "O-",
      contact: "+1 (555) 999-1111",
      location: "St. Jude Cardiovascular Unit",
      status: "Pending",
      createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() // 3 hours ago
    },
    {
      id: 2,
      patientName: "County General - ER Trauma",
      bloodGroup: "B+",
      contact: "+1 (555) 888-2222",
      location: "County General Hospital Room 405",
      status: "Pending",
      createdAt: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString() // 1.5 hours ago
    }
  ]
};

// Initialize the Database
export function initDB(): DatabaseSchema {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(initialSeedData, null, 2), 'utf8');
    return initialSeedData;
  }

  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const data = JSON.parse(raw);
    let updated = false;
    
    if (!data.users) {
      data.users = [];
      updated = true;
    }
    
    if (updated) {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
    }
    
    return data;
  } catch (e) {
    console.error("Failed to read local DB, rewriting seed data.", e);
    fs.writeFileSync(DB_FILE, JSON.stringify(initialSeedData, null, 2), 'utf8');
    return initialSeedData;
  }
}

// Read Current DB Contents
export function getDB(): DatabaseSchema {
  return initDB();
}

// Write DB Contents
export function saveDB(data: DatabaseSchema) {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
}

// Helper: Add Donor
export function addDonor(donor: Omit<Donor, 'id' | 'createdAt'>): Donor {
  const db = getDB();
  const nextId = db.donors.length > 0 ? Math.max(...db.donors.map(d => d.id)) + 1 : 1;
  const newDonor: Donor = {
    ...donor,
    id: nextId,
    createdAt: new Date().toISOString()
  };
  db.donors.unshift(newDonor); // Put on top
  saveDB(db);
  return newDonor;
}

// Helper: Add Emergency Request
export function addRequest(request: Omit<EmergencyRequest, 'id' | 'status' | 'createdAt'>): EmergencyRequest {
  const db = getDB();
  const nextId = db.requests.length > 0 ? Math.max(...db.requests.map(r => r.id)) + 1 : 1;
  const newRequest: EmergencyRequest = {
    ...request,
    id: nextId,
    status: 'Pending',
    createdAt: new Date().toISOString()
  };
  db.requests.unshift(newRequest); // Put on top
  saveDB(db);
  return newRequest;
}

// Hash Password Helper
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Create new authenticated User
export function registerUser(username: string, passwordHash: string): User {
  const db = getDB();
  const lowerUsername = username.trim().toLowerCase();
  
  if (db.users.some(u => u.username.toLowerCase() === lowerUsername)) {
    throw new Error("Username already taken.");
  }

  const nextId = db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1;
  const newUser: User = {
    id: nextId,
    username: username.trim(),
    passwordHash,
    createdAt: new Date().toISOString()
  };

  db.users.push(newUser);
  saveDB(db);
  return newUser;
}
