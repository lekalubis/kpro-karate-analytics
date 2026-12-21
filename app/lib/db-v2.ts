import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";

export function openV2Database() {
  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate-v2.db")
  );
  try {
    db.exec("PRAGMA foreign_keys = ON");
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function getCategoriesV2() {
  const db = openV2Database();
  try {
    return db.prepare(`
      SELECT id, name
      FROM categories
      ORDER BY name
    `).all().map((category) => ({
      id: Number(category.id),
      name: String(category.name),
    }));
  } finally {
    db.close();
  }
}

export function getAthletesV2() {
  const db = openV2Database();
  try {
    return db.prepare(`
      SELECT a.*, c.name AS category_name
      FROM athletes a
      LEFT JOIN categories c
        ON c.id = a.current_category_id
      ORDER BY a.name
    `).all().map((athlete) => ({
      id: Number(athlete.id),
      athlete_code: String(athlete.athlete_code),
      name: String(athlete.name),
      birth_date: String(athlete.birth_date ?? ""),
      nationality: String(athlete.nationality ?? ""),
      dojo: String(athlete.dojo ?? ""),
      club: String(athlete.club ?? ""),
      province: String(athlete.province ?? ""),
      photo_path: String(athlete.photo_path ?? ""),
      category_id: athlete.current_category_id === null
        ? null
        : Number(athlete.current_category_id),
      category_name: String(
        athlete.category_name ?? "Belum ditetapkan"
      ),
    }));
  } finally {
    db.close();
  }
}
export function getEventsV2() {
  const db = openV2Database();

  try {
    return db.prepare(`
      SELECT e.*,
        (
          SELECT COUNT(*)
          FROM event_entries ee
          WHERE ee.event_id = e.id
        ) AS entry_count
      FROM events e
      ORDER BY e.start_date DESC, e.id DESC
    `).all().map((event) => ({
      id: Number(event.id),
      name: String(event.name),
      start_date: String(event.start_date),
      end_date: String(event.end_date ?? ""),
      location: String(event.location ?? ""),
      entry_count: Number(event.entry_count),
    }));
  } finally {
    db.close();
  }
}

export function getEventEntriesV2(eventId: number) {
  const db = openV2Database();

  try {
    return db.prepare(`
      SELECT ee.*,
             a.name AS athlete_name,
             a.athlete_code,
             c.name AS category_name,
             (
               SELECT COUNT(*)
               FROM match_athlete_stats m
               WHERE m.entry_id = ee.id
             ) AS match_count
      FROM event_entries ee
      JOIN athletes a ON a.id = ee.athlete_id
      JOIN categories c ON c.id = ee.category_id
      WHERE ee.event_id = ?
      ORDER BY a.name, c.name
    `).all(eventId).map((entry) => ({
      id: Number(entry.id),
      event_id: Number(entry.event_id),
      athlete_id: Number(entry.athlete_id),
      athlete_name: String(entry.athlete_name),
      athlete_code: String(entry.athlete_code),
      category_id: Number(entry.category_id),
      category_name: String(entry.category_name),
      medal: entry.medal === null
        ? null : String(entry.medal),
      ranking_points: entry.ranking_points === null
        ? null : Number(entry.ranking_points),
      match_count: Number(entry.match_count),
    }));
  } finally {
    db.close();
  }
}
export function getEventMatchesV2(eventId: number) {
  const db = openV2Database();

  try {
    return db.prepare(`
      SELECT m.*,
             c.name AS category_name,
             a.name AS aka_name,
             a.athlete_code AS aka_code,
             b.name AS ao_name,
             b.athlete_code AS ao_code

      FROM matches m

      JOIN categories c
        ON c.id = m.category_id

      JOIN event_entries ea
        ON ea.id = m.aka_entry_id

      JOIN event_entries eb
        ON eb.id = m.ao_entry_id

      JOIN athletes a
        ON a.id = ea.athlete_id

      JOIN athletes b
        ON b.id = eb.athlete_id

      WHERE m.event_id = ?

      ORDER BY m.match_date DESC, m.id DESC

    `).all(eventId).map(match => ({
      id: Number(match.id),
      event_id: Number(match.event_id),
      category_id: Number(match.category_id),
      category_name: String(match.category_name),

      aka_entry_id: Number(match.aka_entry_id),
      ao_entry_id: Number(match.ao_entry_id),

      aka_name: String(match.aka_name),
      aka_code: String(match.aka_code),

      ao_name: String(match.ao_name),
      ao_code: String(match.ao_code),

      match_date: String(match.match_date),
      round_name: String(match.round_name),

      aka_score: Number(match.aka_score),
      ao_score: Number(match.ao_score),

      aka_yuko: Number(match.aka_yuko),
      aka_wazaari: Number(match.aka_wazaari),
      aka_ippon: Number(match.aka_ippon),

      ao_yuko: Number(match.ao_yuko),
      ao_wazaari: Number(match.ao_wazaari),
      ao_ippon: Number(match.ao_ippon),

      aka_penalties: Number(match.aka_penalties),
      ao_penalties: Number(match.ao_penalties),

      winner_side: String(match.winner_side),
      decision_type: String(match.decision_type),
    }));
  } finally {
    db.close();
  }
}

export function getAthleteHistoryV2(athleteId: number) {
  const db = openV2Database();

  try {
    return db.prepare(`
      SELECT
        ee.id,
        ee.event_id,
        ee.category_id,
        ee.medal,
        ee.ranking_points,

        e.name AS event_name,
        e.start_date,
        e.end_date,
        e.location,

        c.name AS category_name,

        COUNT(s.id) AS match_count,

        SUM(
          CASE WHEN s.result = 'W' THEN 1 ELSE 0 END
        ) AS wins,

        SUM(
          CASE WHEN s.result = 'L' THEN 1 ELSE 0 END
        ) AS losses,

        COALESCE(SUM(s.scored), 0) AS total_scored,
        COALESCE(SUM(s.conceded), 0) AS total_conceded

      FROM event_entries ee

      JOIN events e
        ON e.id = ee.event_id

      JOIN categories c
        ON c.id = ee.category_id

      LEFT JOIN match_athlete_stats s
        ON s.entry_id = ee.id

      WHERE ee.athlete_id = ?

      GROUP BY ee.id

      ORDER BY e.start_date DESC, ee.id DESC

    `).all(athleteId).map(entry => ({
      id: Number(entry.id),
      event_id: Number(entry.event_id),
      category_id: Number(entry.category_id),

      event_name: String(entry.event_name),
      category_name: String(entry.category_name),

      start_date: String(entry.start_date),
      end_date: String(entry.end_date ?? ""),
      location: String(entry.location ?? ""),

      medal: entry.medal === null
        ? null : String(entry.medal),

      ranking_points: entry.ranking_points === null
        ? null : Number(entry.ranking_points),

      match_count: Number(entry.match_count),
      wins: Number(entry.wins),
      losses: Number(entry.losses),

      total_scored: Number(entry.total_scored),
      total_conceded: Number(entry.total_conceded),
    }));
  } finally {
    db.close();
  }
}
export function getAthleteEntryMatchesV2(
  athleteId: number,
  entryId: number
) {
  const db = openV2Database();

  try {
    return db.prepare(`
      SELECT
        s.*,

        opponent.name AS opponent_name,
        opponent.athlete_code AS opponent_code,

        CASE
          WHEN m.aka_entry_id = s.entry_id THEN 'AKA'
          ELSE 'AO'
        END AS side

      FROM match_athlete_stats s

      JOIN event_entries ee
        ON ee.id = s.entry_id

      JOIN event_entries oe
        ON oe.id = s.opponent_entry_id

      JOIN athletes opponent
        ON opponent.id = oe.athlete_id

      JOIN matches m
        ON m.id = s.id

      WHERE ee.athlete_id = ?
      AND ee.id = ?

      ORDER BY s.match_date, s.id

    `).all(athleteId, entryId).map(match => ({
      id: Number(match.id),
      opponent_name: String(match.opponent_name),
      opponent_code: String(match.opponent_code),
      side: String(match.side),

      match_date: String(match.match_date),
      round_name: String(match.round_name),

      scored: Number(match.scored),
      conceded: Number(match.conceded),

      yuko_for: Number(match.yuko_for),
      wazaari_for: Number(match.wazaari_for),
      ippon_for: Number(match.ippon_for),

      yuko_against: Number(match.yuko_against),
      wazaari_against: Number(match.wazaari_against),
      ippon_against: Number(match.ippon_against),

      penalties_for: Number(match.penalties_for),
      penalties_against: Number(match.penalties_against),

      result: String(match.result),
      decision_type: String(match.decision_type),
    }));
  } finally {
    db.close();
  }
}

export function getAthletePerformanceV2(
  athleteId: number,
  entryId?: number
) {
  const db = openV2Database();

  try {
    return db.prepare(`
      SELECT
        s.*,
        ee.category_id,
        c.name AS category_name,
        e.name AS event_name,
        a.name AS opponent_name

      FROM match_athlete_stats s

      JOIN event_entries ee
        ON ee.id = s.entry_id

      JOIN categories c
        ON c.id = ee.category_id

      JOIN events e
        ON e.id = ee.event_id

      JOIN event_entries opponent
        ON opponent.id = s.opponent_entry_id

      JOIN athletes a
        ON a.id = opponent.athlete_id

      WHERE ee.athlete_id = ?
      AND (? IS NULL OR ee.id = ?)

      ORDER BY s.match_date ASC, s.id ASC

    `).all(
      athleteId,
      entryId ?? null,
      entryId ?? null
    ).map(match => ({
      id: Number(match.id),
      category_id: Number(match.category_id),
      category_name: String(match.category_name),
      event_name: String(match.event_name),
      opponent_name: String(match.opponent_name),

      match_date: String(match.match_date),
      round_name: String(match.round_name),

      scored: Number(match.scored),
      conceded: Number(match.conceded),

      yuko_for: Number(match.yuko_for),
      wazaari_for: Number(match.wazaari_for),
      ippon_for: Number(match.ippon_for),

      yuko_against: Number(match.yuko_against),
      wazaari_against: Number(match.wazaari_against),
      ippon_against: Number(match.ippon_against),

      penalties_for: Number(match.penalties_for),
      penalties_against: Number(match.penalties_against),

      result: String(match.result),
    }));
  } finally {
    db.close();
  }
}
export function getRankingsV2(categoryId: number) {
  const db = openV2Database();

  try {
    const rows = db.prepare(`
      WITH accumulated_points AS (
        SELECT
          a.id AS athlete_id,
          a.athlete_code,
          a.name AS athlete_name,
          a.club,
          a.province,
          ee.category_id,
          COUNT(*) AS event_count,
          SUM(ee.ranking_points) AS total_points
        FROM event_entries ee
        JOIN athletes a ON a.id = ee.athlete_id
        WHERE ee.category_id = ?
          AND a.current_category_id = ee.category_id
          AND ee.ranking_points IS NOT NULL
        GROUP BY a.id, ee.category_id
      )
      SELECT *,
        RANK() OVER (
          ORDER BY total_points DESC
        ) AS ranking
      FROM accumulated_points
      ORDER BY ranking ASC, athlete_name ASC
    `).all(categoryId);

    return rows.map((row) => ({
      athlete_id: Number(row.athlete_id),
      athlete_code: String(row.athlete_code),
      athlete_name: String(row.athlete_name),
      club: String(row.club ?? "—"),
      province: String(row.province ?? "—"),
      category_id: Number(row.category_id),
      event_count: Number(row.event_count),
      total_points: Number(row.total_points),
      ranking: Number(row.ranking),
    }));
  } finally {
    db.close();
  }
}
export function getDemoCoachV2(athleteId: number) {
  const db = openV2Database();

  try {
    const row = db.prepare(`
      SELECT u.id, u.username
      FROM users u
      JOIN coach_athletes ca ON ca.coach_id = u.id
      WHERE ca.athlete_id = ?
        AND u.role = 'coach'
        AND u.username = 'pelatih_demo'
        AND u.password_hash = 'DEMO_DISABLED'
    `).get(athleteId);

    return row
      ? {
          id: Number(row.id),
          username: String(row.username),
        }
      : null;
  } finally {
    db.close();
  }
}

export function getCoachEvaluationsV2(
  athleteId: number,
  coachId: number
) {
  const db = openV2Database();

  try {
    const rows = db.prepare(`
      SELECT
        ce.*,
        u.username AS coach_name,
        e.name AS event_name
      FROM coach_evaluations ce
      JOIN users u ON u.id = ce.coach_id
      JOIN coach_athletes ca
        ON ca.coach_id = ce.coach_id
        AND ca.athlete_id = ce.athlete_id
      LEFT JOIN event_entries ee
        ON ee.id = ce.event_entry_id
      LEFT JOIN events e ON e.id = ee.event_id
      WHERE ce.athlete_id = ?
        AND ce.coach_id = ?
      ORDER BY ce.created_at DESC, ce.id DESC
    `).all(athleteId, coachId);

    return rows.map((row) => ({
      id: Number(row.id),
      event_entry_id:
      row.event_entry_id === null
      ? null
      : Number(row.event_entry_id),
      coach_name: String(row.coach_name),
      event_name: String(
        row.event_name ?? "Evaluasi Umum"
      ),
      strengths: String(row.strengths ?? ""),
      improvements: String(row.improvements ?? ""),
      recommendation: String(row.recommendation ?? ""),
      visible_to_athlete:
        Number(row.visible_to_athlete) === 1,
      created_at: String(row.created_at),
    }));
  } finally {
    db.close();
  }
}

export function getVisibleEvaluationsV2(athleteId: number) {
  const db = openV2Database();

  try {
    const rows = db.prepare(`
      SELECT
        ce.*,
        u.username AS coach_name,
        e.name AS event_name
      FROM coach_evaluations ce
      JOIN users u ON u.id = ce.coach_id
      LEFT JOIN event_entries ee
        ON ee.id = ce.event_entry_id
      LEFT JOIN events e ON e.id = ee.event_id
      WHERE ce.athlete_id = ?
        AND ce.visible_to_athlete = 1
      ORDER BY ce.created_at DESC, ce.id DESC
    `).all(athleteId);

    return rows.map((row) => ({
      id: Number(row.id),
      event_entry_id:
        row.event_entry_id === null
          ? null
          : Number(row.event_entry_id),
      coach_name: String(row.coach_name),
      event_name: String(
        row.event_name ?? "Evaluasi Umum"
      ),
      strengths: String(row.strengths ?? ""),
      improvements: String(row.improvements ?? ""),
      recommendation: String(row.recommendation ?? ""),
      visible_to_athlete:
        Number(row.visible_to_athlete) === 1,
      created_at: String(row.created_at),
    }));
  } finally {
    db.close();
  }
}

export function getUsersV2() {
  const db = openV2Database();

  try {
    const rows = db.prepare(`
      SELECT
        u.id,
        u.username,
        u.role,
        u.athlete_id,
        a.name AS athlete_name
      FROM users u
      LEFT JOIN athletes a ON a.id = u.athlete_id
      ORDER BY u.id ASC
    `).all();

    return rows.map((row) => ({
      id: Number(row.id),
      username: String(row.username),
      role: String(row.role),
      athlete_id:
        row.athlete_id === null
          ? null
          : Number(row.athlete_id),
      athlete_name: String(row.athlete_name ?? "—"),
    }));
  } finally {
    db.close();
  }
}
export function getCoachAssignmentsV2() {
  const db = openV2Database();

  try {
    const rows = db.prepare(`
      SELECT
        ca.coach_id,
        ca.athlete_id,
        u.username AS coach_name,
        a.name AS athlete_name,
        c.name AS category_name
      FROM coach_athletes ca
      JOIN users u ON u.id = ca.coach_id
      JOIN athletes a ON a.id = ca.athlete_id
      LEFT JOIN categories c
        ON c.id = a.current_category_id
      WHERE u.role = 'coach'
      ORDER BY u.username ASC, a.name ASC
    `).all();

    return rows.map((row) => ({
      coach_id: Number(row.coach_id),
      athlete_id: Number(row.athlete_id),
      coach_name: String(row.coach_name),
      athlete_name: String(row.athlete_name),
      category_name: String(row.category_name ?? "—"),
    }));
  } finally {
    db.close();
  }
}
export function getAdminDashboardV2() {
  const db = openV2Database();

  try {
    const row = db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM athletes) AS athlete_count,
        (SELECT COUNT(*) FROM events) AS event_count,
        (SELECT COUNT(*) FROM matches) AS match_count,
        (SELECT COUNT(*) FROM users) AS user_count
    `).get();

    return {
      athletes: Number(row?.athlete_count ?? 0),
      events: Number(row?.event_count ?? 0),
      matches: Number(row?.match_count ?? 0),
      users: Number(row?.user_count ?? 0),
    };
  } finally {
    db.close();
  }
}

export function getCoachDashboardV2(coachId: number) {
  const db = openV2Database();

  try {
    const row = db.prepare(`
      SELECT
        (
          SELECT COUNT(*)
          FROM coach_athletes
          WHERE coach_id = ?
        ) AS athlete_count,

        (
          SELECT COUNT(DISTINCT s.id)
          FROM match_athlete_stats s
          JOIN event_entries ee
            ON ee.id = s.entry_id
          JOIN coach_athletes ca
            ON ca.athlete_id = ee.athlete_id
          WHERE ca.coach_id = ?
        ) AS match_count,

        (
          SELECT COUNT(*)
          FROM coach_evaluations ce
          JOIN coach_athletes ca
            ON ca.coach_id = ce.coach_id
            AND ca.athlete_id = ce.athlete_id
          WHERE ce.coach_id = ?
        ) AS evaluation_count
    `).get(coachId, coachId, coachId);

    return {
      athletes: Number(row?.athlete_count ?? 0),
      matches: Number(row?.match_count ?? 0),
      evaluations: Number(row?.evaluation_count ?? 0),
    };
  } finally {
    db.close();
  }
}