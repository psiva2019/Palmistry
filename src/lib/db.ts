import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export interface DbUser {
  id: number;
  google_sub: string;
  email: string;
  name: string;
  picture: string | null;
  preferred_gender: string | null;
  preferred_dominant_hand: string | null;
  reading_count: number;
  created_at: string;
  last_login_at: string;
  last_reading_at: string | null;
}

export interface DbUserReading {
  id: number;
  user_id: number;
  request_id: string;
  hand_side: string;
  dominant_hand: string;
  gender: string;
  brightness: number;
  sharpness: number;
  tilt_degrees: number;
  overall_summary_ta: string;
  created_at: string;
}

let dbInstance: DatabaseSync | null = null;

function getDbPath() {
  const configured = process.env.SQLITE_DB_PATH?.trim();
  if (configured) return configured;
  if (process.env.VERCEL === "1") return "/tmp/palmistry.db";
  return path.join(process.cwd(), "data", "palmistry.db");
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dbPath = getDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_sub TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL,
      name TEXT NOT NULL,
      picture TEXT,
      preferred_gender TEXT,
      preferred_dominant_hand TEXT,
      reading_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL,
      last_reading_at TEXT
    );

    CREATE TABLE IF NOT EXISTS user_readings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      request_id TEXT NOT NULL,
      hand_side TEXT NOT NULL,
      dominant_hand TEXT NOT NULL,
      gender TEXT NOT NULL,
      brightness REAL NOT NULL,
      sharpness REAL NOT NULL,
      tilt_degrees REAL NOT NULL,
      overall_summary_ta TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_user_readings_user_created
      ON user_readings (user_id, created_at DESC);
  `);

  dbInstance = db;
  return db;
}

export function upsertGoogleUser(profile: {
  sub: string;
  email: string;
  name: string;
  picture?: string | null;
}): DbUser {
  const db = getDb();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO users (google_sub, email, name, picture, created_at, last_login_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(google_sub) DO UPDATE SET
      email = excluded.email,
      name = excluded.name,
      picture = excluded.picture,
      last_login_at = excluded.last_login_at
  `).run(profile.sub, profile.email, profile.name, profile.picture ?? null, now, now);

  const user = db.prepare("SELECT * FROM users WHERE google_sub = ?").get(profile.sub) as DbUser | undefined;
  if (!user) {
    throw new Error("Failed to load user after upsert.");
  }
  return user;
}

export function getUserById(userId: number): DbUser | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as DbUser | undefined;
  return row ?? null;
}

export function recordUserReading(input: {
  userId: number;
  requestId: string;
  handSide: string;
  dominantHand: string;
  gender: string;
  brightness: number;
  sharpness: number;
  tiltDegrees: number;
  overallSummaryTa: string;
}) {
  const db = getDb();
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO user_readings (
      user_id, request_id, hand_side, dominant_hand, gender,
      brightness, sharpness, tilt_degrees, overall_summary_ta, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.userId,
    input.requestId,
    input.handSide,
    input.dominantHand,
    input.gender,
    input.brightness,
    input.sharpness,
    input.tiltDegrees,
    input.overallSummaryTa,
    now,
  );

  db.prepare(`
    UPDATE users
    SET
      reading_count = reading_count + 1,
      preferred_gender = ?,
      preferred_dominant_hand = ?,
      last_reading_at = ?
    WHERE id = ?
  `).run(input.gender, input.dominantHand, now, input.userId);
}

export function getRecentUserReadings(userId: number, limit = 5): DbUserReading[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM user_readings WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .all(userId, limit) as unknown as DbUserReading[];
}
