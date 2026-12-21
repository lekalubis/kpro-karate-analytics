import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";

mkdirSync("data", { recursive: true });

const db = new DatabaseSync("data/karate.db");

db.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS athletes (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    club TEXT NOT NULL,
    category TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS matches (
    id INTEGER PRIMARY KEY,
    athlete_id INTEGER NOT NULL,
    opponent TEXT NOT NULL,
    event TEXT NOT NULL,
    match_date TEXT NOT NULL,
    scored INTEGER NOT NULL CHECK(scored >= 0),
    conceded INTEGER NOT NULL CHECK(conceded >= 0),
    result TEXT NOT NULL CHECK(result IN ('W', 'L')),
    FOREIGN KEY (athlete_id) REFERENCES athletes(id)
  );

  INSERT OR IGNORE INTO athletes
  VALUES (1, 'Atlet Demo', 'Klub Demo', 'Kumite');

  INSERT OR IGNORE INTO matches VALUES
    (1, 1, 'Atlet A', 'Simulasi', '2026-12-18', 6, 2, 'W'),
    (2, 1, 'Atlet B', 'Simulasi', '2026-12-18', 4, 1, 'W'),
    (3, 1, 'Atlet C', 'Simulasi', '2026-12-18', 2, 3, 'L'),
    (4, 1, 'Atlet D', 'Simulasi', '2026-12-18', 8, 4, 'W');
`);

console.log("Database berhasil dibuat!");
console.table(db.prepare("SELECT * FROM matches").all());

db.close();