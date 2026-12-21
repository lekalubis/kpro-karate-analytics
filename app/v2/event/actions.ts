"use server";

import { openV2Database } from "../../lib/db-v2";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../lib/auth";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function validDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);

  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export async function saveEvent(formData: FormData) {
  await requireAdmin();
  const rawId = text(formData, "id");
  const id = Number(rawId);
  const name = text(formData, "name");
  const location = text(formData, "location");
  const startDate = text(formData, "start_date");
  const endDate = text(formData, "end_date");

  if (
    !name ||
    !location ||
    name.length > 100 ||
    location.length > 100 ||
    !validDate(startDate) ||
    (endDate && (
      !validDate(endDate) ||
      endDate < startDate
    )) ||
    (rawId && (
      !Number.isSafeInteger(id) ||
      id <= 0
    ))
  ) {
    redirect("/v2/event?status=invalid");
  }

  const db = openV2Database();

  try {
    if (rawId) {
      const outside = db.prepare(`
        SELECT m.id
        FROM matches m
        WHERE m.event_id = ?
          AND (
            m.match_date < ?
            OR (? != '' AND m.match_date > ?)
          )
      `).get(id, startDate, endDate, endDate);

      if (outside) {
        redirect("/v2/event?status=invalid-date");
      }

      const result = db.prepare(`
        UPDATE events
        SET name = ?,
            location = ?,
            start_date = ?,
            end_date = ?
        WHERE id = ?
      `).run(
        name,
        location,
        startDate,
        endDate || null,
        id
      );

      if (Number(result.changes) === 0) {
        redirect("/v2/event?status=invalid");
      }
    } else {
      db.prepare(`
        INSERT INTO events (
          name,
          location,
          start_date,
          end_date
        )
        VALUES (?, ?, ?, ?)
      `).run(
        name,
        location,
        startDate,
        endDate || null
      );
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/event");
  redirect("/v2/event?status=saved");
}

export async function deleteEvent(formData: FormData) {
  await requireAdmin();
  const id = Number(text(formData, "id"));

  if (!Number.isSafeInteger(id) || id <= 0) {
    redirect("/v2/event?status=invalid");
  }

  const db = openV2Database();

  try {
    const result = db.prepare(`
      DELETE FROM events
      WHERE id = ?
        AND NOT EXISTS (
          SELECT 1 FROM event_entries WHERE event_id = ?
        )
    `).run(id, id);

    if (Number(result.changes) === 0) {
      redirect("/v2/event?status=in-use");
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/event");
  redirect("/v2/event?status=deleted");
}

export async function addEntry(formData: FormData) {
  await requireAdmin();
  const eventId = Number(text(formData, "event_id"));
  const athleteId = Number(text(formData, "athlete_id"));
  const categoryId = Number(text(formData, "category_id"));

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    redirect("/v2/event?status=invalid");
  }

  const path = `/v2/event/${eventId}`;

  if (
    !Number.isSafeInteger(athleteId) ||
    athleteId <= 0 ||
    !Number.isSafeInteger(categoryId) ||
    categoryId <= 0
  ) {
    redirect(`${path}?status=invalid`);
  }

  const db = openV2Database();

  try {
    const event = db.prepare(
      "SELECT id FROM events WHERE id = ?"
    ).get(eventId);

    const athlete = db.prepare(
      "SELECT id FROM athletes WHERE id = ?"
    ).get(athleteId);

    const category = db.prepare(
      "SELECT id FROM categories WHERE id = ?"
    ).get(categoryId);

    if (!event || !athlete || !category) {
      redirect(`${path}?status=invalid`);
    }

    const result = db.prepare(`
      INSERT INTO event_entries (
        event_id,
        athlete_id,
        category_id
      )
      VALUES (?, ?, ?)
      ON CONFLICT(event_id, athlete_id, category_id)
      DO NOTHING
    `).run(eventId, athleteId, categoryId);

    if (Number(result.changes) === 0) {
      redirect(`${path}?status=duplicate`);
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/event");
  revalidatePath(path);
  redirect(`${path}?status=entry-added`);
}

export async function deleteEntry(formData: FormData) {
  await requireAdmin();
  const eventId = Number(text(formData, "event_id"));
  const id = Number(text(formData, "id"));

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    redirect("/v2/event?status=invalid");
  }

  const path = `/v2/event/${eventId}`;

  if (!Number.isSafeInteger(id) || id <= 0) {
    redirect(`${path}?status=invalid`);
  }

  const db = openV2Database();

  try {
    const result = db.prepare(`
      WHERE id = ? AND event_id = ?
        AND medal IS NULL
        AND ranking_points IS NULL
        AND NOT EXISTS (
          SELECT 1 FROM match_athlete_stats
          WHERE entry_id = ?
        )
        AND NOT EXISTS (
          SELECT 1 FROM coach_evaluations
          WHERE event_entry_id = ?
        )
    `).run(id, eventId, id, id);

    if (Number(result.changes) === 0) {
      redirect(`${path}?status=in-use`);
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/event");
  revalidatePath(path);
  redirect(`${path}?status=entry-deleted`);
}

export async function updateEntryResult(formData: FormData) {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  const eventId = Number(text(formData, "event_id"));
  const medal = text(formData, "medal");
  const rawPoints = text(formData, "ranking_points");

  const points =
    rawPoints === ""
      ? null
      : Number(rawPoints);

  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    redirect("/v2/event?status=invalid");
  }

  const path = `/v2/event/${eventId}`;

  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    (medal !== "" &&
      !["GOLD", "SILVER", "BRONZE", "NONE"].includes(medal)) ||
    (points !== null &&
      (!Number.isFinite(points) || points < 0)) ||
    (medal === "" && points !== null) ||
    (medal !== "" && points === null)
  ) {
    redirect(`${path}?status=invalid`);
  }

  const db = openV2Database();

  try {
    const result = db.prepare(`
      UPDATE event_entries
      SET medal = ?,
          ranking_points = ?
      WHERE id = ? AND event_id = ?
    `).run(medal || null, points, id, eventId);

    if (Number(result.changes) === 0) {
      redirect(`${path}?status=invalid`);
    }
  } finally {
    db.close();
  }

  revalidatePath(path);
  redirect(`${path}?status=result-updated`);
}

export async function addMatch(formData: FormData) {
  await requireAdmin();
  const eventId = Number(text(formData, "event_id"));
  const categoryId = Number(text(formData, "category_id"));

  const akaId = Number(text(formData, "aka_entry_id"));
  const aoId = Number(text(formData, "ao_entry_id"));

  if (
    !Number.isSafeInteger(eventId) ||
    eventId <= 0 ||
    !Number.isSafeInteger(categoryId) ||
    categoryId <= 0
  ) {
    redirect("/v2/event?status=invalid");
  }

const rawMatchId = text(formData, "match_id");

const matchId = rawMatchId === ""
  ? null
  : Number(rawMatchId);

const path = `/v2/event/${eventId}/pertandingan`;

if (
  matchId !== null &&
  (!Number.isSafeInteger(matchId) || matchId <= 0)
) {
  redirect(`${path}?category=${categoryId}&status=invalid`);
}

const target = matchId === null
  ? `${path}?category=${categoryId}`
  : `${path}/${matchId}?category=${categoryId}`;

  const matchDate = text(formData, "match_date");
  const roundName = text(formData, "round_name");
  const winner = text(formData, "winner_side");
  const decision = text(formData, "decision_type");

  function readNumber(key: string) {
    const value = text(formData, key);
    return value === "" ? NaN : Number(value);
  }

  const akaYuko = readNumber("aka_yuko");
  const akaWazaari = readNumber("aka_wazaari");
  const akaIppon = readNumber("aka_ippon");

  const aoYuko = readNumber("ao_yuko");
  const aoWazaari = readNumber("ao_wazaari");
  const aoIppon = readNumber("ao_ippon");

  const akaPenalties = readNumber("aka_penalties");
  const aoPenalties = readNumber("ao_penalties");

  const akaTechnique =
    akaYuko + 2 * akaWazaari + 3 * akaIppon;

  const aoTechnique =
    aoYuko + 2 * aoWazaari + 3 * aoIppon;

  const rawAkaScore = text(formData, "aka_score");
  const rawAoScore = text(formData, "ao_score");

  const akaScore =
    rawAkaScore === ""
      ? akaTechnique
      : Number(rawAkaScore);

  const aoScore =
    rawAoScore === ""
      ? aoTechnique
      : Number(rawAoScore);

  if (
    !Number.isSafeInteger(akaId) ||
    akaId <= 0 ||
    !Number.isSafeInteger(aoId) ||
    aoId <= 0 ||
    akaId === aoId ||
    !validDate(matchDate) ||
    !roundName ||
    roundName.length > 100 ||
    !["AKA", "AO"].includes(winner) ||
    ![
      "SCORE",
      "TIEBREAK",
      "DISQUALIFICATION",
      "OTHER"
    ].includes(decision) ||
    [
      akaYuko,
      akaWazaari,
      akaIppon,
      aoYuko,
      aoWazaari,
      aoIppon
    ].some(n =>
      !Number.isSafeInteger(n) || n < 0 || n > 1000
    ) ||
    [akaScore, aoScore].some(n =>
      !Number.isSafeInteger(n) || n < 0 || n > 10000
    ) ||
    [akaPenalties, aoPenalties].some(n =>
      !Number.isInteger(n) || n < 0 || n > 5
    )
  ) {
    redirect(`${target}&status=invalid`);
  }

  if (
    ["SCORE", "TIEBREAK"].includes(decision) &&
    (akaScore !== akaTechnique || aoScore !== aoTechnique)
  ) {
    redirect(`${target}&status=invalid-score`);
  }

  if (
    decision === "SCORE" &&
    (
      akaScore === aoScore ||
      (akaScore > aoScore) !== (winner === "AKA")
    )
  ) {
    redirect(`${target}&status=invalid-winner`);
  }

  if (
    decision === "TIEBREAK" &&
    akaScore !== aoScore
  ) {
    redirect(`${target}&status=invalid-score`);
  }

  if (
    (akaPenalties === 5 && aoPenalties === 5) ||
    (akaPenalties === 5 &&
      (winner !== "AO" || decision !== "DISQUALIFICATION")) ||
    (aoPenalties === 5 &&
      (winner !== "AKA" || decision !== "DISQUALIFICATION"))
  ) {
    redirect(`${target}&status=invalid-penalty`);
  }

  const db = openV2Database();

  try {
    const event = db.prepare(`
      SELECT start_date, end_date
      FROM events
      WHERE id = ?
    `).get(eventId);

    if (!event) {
      redirect("/v2/event?status=invalid");
    }

    if (
      matchDate < String(event.start_date) ||
      (event.end_date !== null &&
        matchDate > String(event.end_date))
    ) {
      redirect(`${target}&status=invalid-date`);
    }

    const participants = db.prepare(`
      SELECT COUNT(*) AS total
      FROM event_entries
      WHERE event_id = ?
        AND category_id = ?
        AND id IN (?, ?)
    `).get(eventId, categoryId, akaId, aoId);

    if (Number(participants?.total) !== 2) {
      redirect(`${target}&status=invalid-participants`);
    }
    if (matchId !== null) {
  const existing = db.prepare(`
    SELECT id FROM matches
    WHERE id = ? AND event_id = ? AND category_id = ?
  `).get(matchId, eventId, categoryId);

  if (!existing) {
    redirect(`${path}?category=${categoryId}&status=invalid`);
  }

  const updated = db.prepare(`
    UPDATE matches
    SET aka_entry_id = ?,
        ao_entry_id = ?,
        match_date = ?,
        round_name = ?,
        aka_score = ?,
        ao_score = ?,
        aka_yuko = ?,
        aka_wazaari = ?,
        aka_ippon = ?,
        ao_yuko = ?,
        ao_wazaari = ?,
        ao_ippon = ?,
        aka_penalties = ?,
        ao_penalties = ?,
        winner_side = ?,
        decision_type = ?
    WHERE id = ?
    AND event_id = ?
    AND category_id = ?
    AND NOT EXISTS (
      SELECT 1 FROM matches other
      WHERE other.id != ?
      AND other.event_id = ?
      AND other.category_id = ?
      AND other.match_date = ?
      AND other.round_name = ? COLLATE NOCASE
      AND (
        (other.aka_entry_id = ? AND other.ao_entry_id = ?)
        OR
        (other.aka_entry_id = ? AND other.ao_entry_id = ?)
      )
    )
  `).run(
    akaId, aoId,
    matchDate, roundName,
    akaScore, aoScore,
    akaYuko, akaWazaari, akaIppon,
    aoYuko, aoWazaari, aoIppon,
    akaPenalties, aoPenalties,
    winner, decision,
    matchId, eventId, categoryId,
    matchId, eventId, categoryId,
    matchDate, roundName,
    akaId, aoId, aoId, akaId
  );

  if (Number(updated.changes) === 0) {
    redirect(`${target}&status=duplicate`);
  }

  revalidatePath(path);
  revalidatePath(`${path}/${matchId}`);
  revalidatePath(`/v2/event/${eventId}`);

  redirect(`${target}&status=saved`);
}
    const inserted = db.prepare(`
      INSERT INTO matches (
        event_id, category_id,
        aka_entry_id, ao_entry_id,
        match_date, round_name,
        aka_score, ao_score,
        aka_yuko, aka_wazaari, aka_ippon,
        ao_yuko, ao_wazaari, ao_ippon,
        aka_penalties, ao_penalties,
        winner_side, decision_type
      )
      SELECT
        ?, ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?, ?
      WHERE NOT EXISTS (
        SELECT 1 FROM matches
        WHERE event_id = ?
          AND category_id = ?
          AND match_date = ?
          AND round_name = ? COLLATE NOCASE
          AND (
            (aka_entry_id = ? AND ao_entry_id = ?)
            OR
            (aka_entry_id = ? AND ao_entry_id = ?)
          )
      )
    `).run(
      eventId, categoryId,
      akaId, aoId,
      matchDate, roundName,
      akaScore, aoScore,
      akaYuko, akaWazaari, akaIppon,
      aoYuko, aoWazaari, aoIppon,
      akaPenalties, aoPenalties,
      winner, decision,
      eventId, categoryId,
      matchDate, roundName,
      akaId, aoId,
      aoId, akaId
    );

    if (Number(inserted.changes) === 0) {
      redirect(`${target}&status=duplicate`);
    }
  } finally {
    db.close();
  }

  revalidatePath(path);
  revalidatePath(`/v2/event/${eventId}`);

  redirect(`${target}&status=saved`);
}

export async function deleteMatch(formData: FormData) {
  await requireAdmin();
  const matchId = Number(text(formData, "match_id"));
  const eventId = Number(text(formData, "event_id"));

  if (
    !Number.isSafeInteger(eventId) || eventId <= 0 ||
    !Number.isSafeInteger(matchId) || matchId <= 0
  ) {
    redirect("/v2/event?status=invalid");
  }

  const path = `/v2/event/${eventId}/pertandingan`;

  const db = openV2Database();
  let categoryId = 0;

  try {
    const match = db.prepare(`
      SELECT category_id
      FROM matches
      WHERE id = ? AND event_id = ?
    `).get(matchId, eventId);

    if (!match) {
      redirect(`${path}?status=invalid`);
    }

    categoryId = Number(match.category_id);

    const result = db.prepare(`
      DELETE FROM matches
      WHERE id = ? AND event_id = ?
    `).run(matchId, eventId);

    if (Number(result.changes) === 0) {
      redirect(`${path}?status=invalid`);
    }

  } finally {
    db.close();
  }

  revalidatePath(path);
  revalidatePath(`/v2/event/${eventId}`);

  redirect(`${path}?category=${categoryId}&status=deleted`);
}