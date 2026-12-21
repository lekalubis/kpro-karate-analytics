import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { existsSync } from "node:fs";

const path = join(process.cwd(), "data", "karate-v2.db");

if (!existsSync(path)) {
  throw new Error("Database V2 tidak ditemukan.");
}

const db = new DatabaseSync(path);

db.exec("PRAGMA foreign_keys = ON");

try {
  const athleteId = Number(process.argv[2]);

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    console.table(
      db.prepare("SELECT id, name FROM athletes").all()
    );

    console.log("Pilih salah satu ID atlet.");
  } else {
    const athlete = db.prepare(`
      SELECT id, name
      FROM athletes
      WHERE id = ?
    `).get(athleteId);

    if (!athlete) {
      throw new Error("Atlet tidak ditemukan.");
    }

    db.exec("BEGIN");

    try {
      db.prepare(`
        INSERT INTO users (
          username, password_hash, role
        )
        VALUES (?, ?, ?)
        ON CONFLICT(username) DO NOTHING
      `).run("pelatih_demo", "DEMO_DISABLED", "coach");

      const coach = db.prepare(`
        SELECT id
        FROM users
        WHERE username = ?
          AND role = 'coach'
          AND password_hash = 'DEMO_DISABLED'
      `).get("pelatih_demo");

      if (!coach) {
        throw new Error("Akun demo tidak tersedia.");
      }

      db.prepare(`
        INSERT OR IGNORE INTO coach_athletes (
          coach_id, athlete_id
        )
        VALUES (?, ?)
      `).run(coach.id, athleteId);

      db.exec("COMMIT");

      console.log("Pelatih simulasi berhasil disiapkan.");
      console.log("Atlet binaan:", athlete.name);
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
} finally {
  db.close();
}