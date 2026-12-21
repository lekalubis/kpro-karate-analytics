import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { existsSync } from "node:fs";

const databasePath = join(
  process.cwd(), "data", "karate-v2.db"
);

if (!existsSync(databasePath)) {
  throw new Error("Database V2 tidak ditemukan.");
}

const db = new DatabaseSync(databasePath);

try {
  db.exec("PRAGMA foreign_keys = ON");

  const columns = db.prepare(
    "PRAGMA table_info(matches)"
  ).all();

  if (!columns.some(c => c.name === "entry_id")) {
    throw new Error("Struktur lama tidak ditemukan atau sudah dimigrasi.");
  }

  const count = db.prepare(
    "SELECT COUNT(*) AS total FROM matches"
  ).get();

  if (Number(count.total) > 0) {
    throw new Error("Masih terdapat data pertandingan lama.");
  }

  const backupPath = join(
    process.cwd(),
    "data",
    `karate-v2-backup-${Date.now()}.db`
  );

  db.prepare("VACUUM INTO ?").run(backupPath);

  console.log("Backup database berhasil dibuat.");

  db.exec("BEGIN IMMEDIATE");

  try {
    const check = db.prepare(
      "SELECT COUNT(*) AS total FROM matches"
    ).get();

    if (Number(check.total) > 0) {
      throw new Error("Tabel pertandingan tidak kosong.");
    }

    db.exec(`
      DROP TABLE matches;

      CREATE UNIQUE INDEX IF NOT EXISTS
        idx_entry_match_scope
      ON event_entries(id, event_id, category_id);

      CREATE TABLE matches (
        id INTEGER PRIMARY KEY,
        event_id INTEGER NOT NULL,
        category_id INTEGER NOT NULL,

        aka_entry_id INTEGER NOT NULL,
        ao_entry_id INTEGER NOT NULL,

        match_date TEXT NOT NULL,
        round_name TEXT NOT NULL,

        aka_score INTEGER NOT NULL CHECK(aka_score >= 0),
        ao_score INTEGER NOT NULL CHECK(ao_score >= 0),

        aka_yuko INTEGER NOT NULL CHECK(aka_yuko >= 0),
        aka_wazaari INTEGER NOT NULL CHECK(aka_wazaari >= 0),
        aka_ippon INTEGER NOT NULL CHECK(aka_ippon >= 0),

        ao_yuko INTEGER NOT NULL CHECK(ao_yuko >= 0),
        ao_wazaari INTEGER NOT NULL CHECK(ao_wazaari >= 0),
        ao_ippon INTEGER NOT NULL CHECK(ao_ippon >= 0),

        aka_penalties INTEGER NOT NULL
          CHECK(aka_penalties BETWEEN 0 AND 5),

        ao_penalties INTEGER NOT NULL
          CHECK(ao_penalties BETWEEN 0 AND 5),

        winner_side TEXT NOT NULL
          CHECK(winner_side IN ('AKA', 'AO')),

        decision_type TEXT NOT NULL
          CHECK(decision_type IN (
            'SCORE', 'TIEBREAK',
            'DISQUALIFICATION', 'OTHER'
          )),

        CHECK(aka_entry_id != ao_entry_id),

        FOREIGN KEY (
          aka_entry_id, event_id, category_id
        ) REFERENCES event_entries (
          id, event_id, category_id
        ),

        FOREIGN KEY (
          ao_entry_id, event_id, category_id
        ) REFERENCES event_entries (
          id, event_id, category_id
        )
      ) STRICT;

      CREATE INDEX idx_matches_aka
        ON matches(aka_entry_id);

      CREATE INDEX idx_matches_ao
        ON matches(ao_entry_id);

      CREATE INDEX idx_matches_event
        ON matches(event_id, category_id);

      CREATE VIEW match_athlete_stats AS

      SELECT
        id,
        aka_entry_id AS entry_id,
        ao_entry_id AS opponent_entry_id,
        match_date,
        round_name,
        aka_score AS scored,
        ao_score AS conceded,
        aka_yuko AS yuko_for,
        aka_wazaari AS wazaari_for,
        aka_ippon AS ippon_for,
        ao_yuko AS yuko_against,
        ao_wazaari AS wazaari_against,
        ao_ippon AS ippon_against,
        aka_penalties AS penalties_for,
        ao_penalties AS penalties_against,
        CASE
          WHEN winner_side = 'AKA' THEN 'W'
          ELSE 'L'
        END AS result,
        decision_type
      FROM matches

      UNION ALL

      SELECT
        id,
        ao_entry_id,
        aka_entry_id,
        match_date,
        round_name,
        ao_score,
        aka_score,
        ao_yuko,
        ao_wazaari,
        ao_ippon,
        aka_yuko,
        aka_wazaari,
        aka_ippon,
        ao_penalties,
        aka_penalties,
        CASE
          WHEN winner_side = 'AO' THEN 'W'
          ELSE 'L'
        END,
        decision_type
      FROM matches;
    `);

    const errors = db.prepare(
      "PRAGMA foreign_key_check"
    ).all();

    if (errors.length > 0) {
      throw new Error("Validasi relasi database gagal.");
    }

    db.exec("COMMIT");

    console.log("Migrasi pertandingan berhasil!");

    console.table(
      db.prepare("PRAGMA table_info(matches)").all()
    );

  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

} finally {
  db.close();
}