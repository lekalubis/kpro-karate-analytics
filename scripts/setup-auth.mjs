import { DatabaseSync } from "node:sqlite";
import { randomBytes, scryptSync } from "node:crypto";
import { join } from "node:path";
import { existsSync } from "node:fs";

const path = join(process.cwd(), "data", "karate-v2.db");

if (!existsSync(path)) {
  throw new Error("Database tidak ditemukan.");
}

const db = new DatabaseSync(path);

db.exec("PRAGMA foreign_keys = ON");
db.exec("PRAGMA busy_timeout = 5000");

function hashPassword(password) {
  const salt = randomBytes(16);

  const hash = scryptSync(password, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 256 * 1024 * 1024,
  });

  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

try {
  const athleteId = Number(process.argv[2]);

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    console.table(
      db.prepare(`
        SELECT a.id, a.name
        FROM athletes a
        JOIN coach_athletes ca ON ca.athlete_id = a.id
        JOIN users u ON u.id = ca.coach_id
        WHERE u.username = 'pelatih_demo'
      `).all()
    );

    console.log("Pilih salah satu ID atlet binaan.");
  } else {
    const athlete = db.prepare(`
      SELECT a.id, a.name
      FROM athletes a
      JOIN coach_athletes ca ON ca.athlete_id = a.id
      JOIN users u ON u.id = ca.coach_id
      WHERE a.id = ?
        AND u.username = 'pelatih_demo'
        AND u.role = 'coach'
    `).get(athleteId);

    if (!athlete) {
      throw new Error("Atlet binaan tidak ditemukan.");
    }

    const backupPath = join(
      process.cwd(),
      "data",
      `karate-v2-auth-backup-${Date.now()}.db`
    );

    db.prepare("VACUUM INTO ?").run(backupPath);

    const accounts = [
      {
        username: "admin_demo",
        role: "admin",
        athleteId: null,
      },
      {
        username: "pelatih_demo",
        role: "coach",
        athleteId: null,
      },
      {
        username: "atlet_demo",
        role: "athlete",
        athleteId: athleteId,
      },
    ].map((account) => {
      const password = randomBytes(16).toString("hex");

      return {
        ...account,
        password,
        passwordHash: hashPassword(password),
      };
    });

    db.exec("BEGIN IMMEDIATE");

    try {
      db.exec(`
        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          user_id INTEGER NOT NULL,
          expires_at INTEGER NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (user_id)
            REFERENCES users(id)
            ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_sessions_user
          ON sessions(user_id);
      `);

      for (const account of accounts) {
        const existing = db.prepare(`
          SELECT id, role, athlete_id
          FROM users
          WHERE username = ?
        `).get(account.username);

        if (existing) {
          if (
            existing.role !== account.role ||
            existing.athlete_id !== account.athleteId
          ) {
            throw new Error(
              `Akun ${account.username} tidak sesuai.`
            );
          }

          db.prepare(`
            UPDATE users
            SET password_hash = ?
            WHERE id = ?
          `).run(account.passwordHash, existing.id);

          db.prepare(`
            DELETE FROM sessions
            WHERE user_id = ?
          `).run(existing.id);
        } else {
          db.prepare(`
            INSERT INTO users (
              username,
              password_hash,
              role,
              athlete_id
            )
            VALUES (?, ?, ?, ?)
          `).run(
            account.username,
            account.passwordHash,
            account.role,
            account.athleteId
          );
        }
      }

      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }

    console.log("Persiapan autentikasi berhasil.");
    console.log("Atlet terhubung:", athlete.name);
    console.log("Backup database:", backupPath);

    console.table(
      accounts.map((account) => ({
        username: account.username,
        password: account.password,
        role: account.role,
      }))
    );
  }
} finally {
  db.close();
}