import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";

export function getMatches() {
  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    const matches = db.prepare(`
      SELECT m.*, a.name AS athlete_name
      FROM matches m
      JOIN athletes a ON a.id = m.athlete_id
      ORDER BY m.match_date DESC, m.id DESC
    `).all();

    return matches.map((match) => ({
      id: Number(match.id),
      athlete_id: Number(match.athlete_id),
      athlete_name: String(match.athlete_name),
      opponent: String(match.opponent),
      event: String(match.event),
      scored: Number(match.scored),
      conceded: Number(match.conceded),
      result: String(match.result),
      match_date: String(match.match_date),
    }));
  } finally {
    db.close();
  }
}
export function getAthletes() {
  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    const athletes = db.prepare(`
      SELECT a.*,
  (
    SELECT COUNT(*)
    FROM matches m
    WHERE m.athlete_id = a.id
  ) AS match_count
FROM athletes a
ORDER BY a.id DESC
    `).all();

    return athletes.map((athlete) => ({
      id: Number(athlete.id),
      name: String(athlete.name),
      club: String(athlete.club),
      category: String(athlete.category),
      matchCount: Number(athlete.match_count),
    }));
  } finally {
    db.close();
  }
}