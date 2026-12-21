import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";

mkdirSync("data", { recursive: true });

const db = new DatabaseSync("data/karate-v2.db");

try {
  db.exec(`
    PRAGMA foreign_keys = ON;

    BEGIN;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS athletes (
      id INTEGER PRIMARY KEY,
      athlete_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      birth_date TEXT,
      nationality TEXT,
      dojo TEXT,
      club TEXT,
      province TEXT,
      photo_path TEXT,
      current_category_id INTEGER REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT,
      location TEXT,
      CHECK (
        end_date IS NULL OR end_date >= start_date
      )
    );

    CREATE TABLE IF NOT EXISTS event_entries (
      id INTEGER PRIMARY KEY,
      event_id INTEGER NOT NULL REFERENCES events(id),
      athlete_id INTEGER NOT NULL REFERENCES athletes(id),
      category_id INTEGER NOT NULL REFERENCES categories(id),

      medal TEXT CHECK (
        medal IN ('GOLD', 'SILVER', 'BRONZE', 'NONE')
      ),

      ranking_points REAL CHECK (ranking_points >= 0),

      UNIQUE (event_id, athlete_id, category_id),
      UNIQUE (id, athlete_id)
    );

    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY,
      entry_id INTEGER NOT NULL REFERENCES event_entries(id),

      opponent TEXT NOT NULL,
      round_name TEXT,
      match_date TEXT NOT NULL,

      scored INTEGER NOT NULL CHECK (scored >= 0),
      conceded INTEGER NOT NULL CHECK (conceded >= 0),

      yuko_for INTEGER NOT NULL DEFAULT 0
        CHECK (yuko_for >= 0),

      wazaari_for INTEGER NOT NULL DEFAULT 0
        CHECK (wazaari_for >= 0),

      ippon_for INTEGER NOT NULL DEFAULT 0
        CHECK (ippon_for >= 0),

      yuko_against INTEGER NOT NULL DEFAULT 0
        CHECK (yuko_against >= 0),

      wazaari_against INTEGER NOT NULL DEFAULT 0
        CHECK (wazaari_against >= 0),

      ippon_against INTEGER NOT NULL DEFAULT 0
        CHECK (ippon_against >= 0),

      penalties_for INTEGER NOT NULL DEFAULT 0
        CHECK (penalties_for BETWEEN 0 AND 5),

      penalties_against INTEGER NOT NULL DEFAULT 0
        CHECK (penalties_against BETWEEN 0 AND 5),

      result TEXT NOT NULL CHECK (result IN ('W', 'L')),
      decision_type TEXT,

      UNIQUE (id, entry_id)
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL COLLATE NOCASE UNIQUE,
      password_hash TEXT NOT NULL,

      role TEXT NOT NULL CHECK (
        role IN ('admin', 'coach', 'athlete')
      ),

      athlete_id INTEGER UNIQUE REFERENCES athletes(id),

      CHECK (
        (role = 'athlete' AND athlete_id IS NOT NULL)
        OR
        (role IN ('admin', 'coach') AND athlete_id IS NULL)
      )
    );

    CREATE TABLE IF NOT EXISTS coach_athletes (
      coach_id INTEGER NOT NULL REFERENCES users(id),
      athlete_id INTEGER NOT NULL REFERENCES athletes(id),

      PRIMARY KEY (coach_id, athlete_id)
    );

    CREATE TABLE IF NOT EXISTS coach_evaluations (
      id INTEGER PRIMARY KEY,

      coach_id INTEGER NOT NULL REFERENCES users(id),
      athlete_id INTEGER NOT NULL REFERENCES athletes(id),
      event_entry_id INTEGER,

      strengths TEXT,
      improvements TEXT,
      recommendation TEXT,

      visible_to_athlete INTEGER NOT NULL DEFAULT 0
        CHECK (visible_to_athlete IN (0, 1)),

      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (event_entry_id, athlete_id)
        REFERENCES event_entries(id, athlete_id)
    );

    CREATE INDEX IF NOT EXISTS idx_entries_athlete
      ON event_entries(athlete_id);

    CREATE INDEX IF NOT EXISTS idx_entries_category
      ON event_entries(category_id);

    CREATE INDEX IF NOT EXISTS idx_matches_entry
      ON matches(entry_id);

    COMMIT;
  `);

  console.log("Database K-PRO Analytics V2 berhasil dibuat!");

  console.table(
    db.prepare(`
      SELECT name
      FROM sqlite_master
      WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `).all()
  );

} finally {
  db.close();
}
