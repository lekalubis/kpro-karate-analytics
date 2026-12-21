"use server";

import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../lib/auth";

function getMatchValues(formData: FormData) {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value.trim() : "";
  };

  const athleteId = Number(text("athlete_id"));
  const opponent = text("opponent");
  const event = text("event");
  const matchDate = text("match_date");
  const scoredInput = text("scored");
  const concededInput = text("conceded");
  const scored = Number(scoredInput);
  const conceded = Number(concededInput);
  const result = text("result");

  const date = new Date(`${matchDate}T00:00:00Z`);

  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(matchDate) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === matchDate;

  if (
    !Number.isSafeInteger(athleteId) || athleteId <= 0 ||
    !opponent || !event ||
    opponent.length > 100 || event.length > 100 ||
    !validDate ||
    !scoredInput || !concededInput ||
    !Number.isSafeInteger(scored) || scored < 0 ||
    !Number.isSafeInteger(conceded) || conceded < 0 ||
    !["W", "L"].includes(result)
  ) {
    throw new Error("Data pertandingan tidak valid.");
  }

  return [
    athleteId,
    opponent,
    event,
    matchDate,
    scored,
    conceded,
    result
  ] as const;
}

function getMatchId(formData: FormData) {
  const id = Number(formData.get("id"));

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("ID pertandingan tidak valid.");
  }

  return id;
}

function refreshPages() {
  revalidatePath("/pertandingan");
  revalidatePath("/");
  revalidatePath("/atlet");
}

export async function addMatch(formData: FormData) {
  await requireAdmin();
  const values = getMatchValues(formData);

  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    db.exec("PRAGMA foreign_keys = ON");

    db.prepare(`
      INSERT INTO matches (
        athlete_id, opponent, event, match_date,
        scored, conceded, result
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(...values);
  } finally {
    db.close();
  }

  refreshPages();
}

export async function updateMatch(formData: FormData) {
  await requireAdmin();
  const id = getMatchId(formData);
  const values = getMatchValues(formData);

  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    db.exec("PRAGMA foreign_keys = ON");

    const result = db.prepare(`
      UPDATE matches
      SET athlete_id = ?,
          opponent = ?,
          event = ?,
          match_date = ?,
          scored = ?,
          conceded = ?,
          result = ?
      WHERE id = ?
    `).run(...values, id);

    if (Number(result.changes) === 0) {
      throw new Error("Pertandingan tidak ditemukan.");
    }
  } finally {
    db.close();
  }

  refreshPages();
}

export async function deleteMatch(formData: FormData) {
  await requireAdmin();
  const id = getMatchId(formData);

  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    db.exec("PRAGMA foreign_keys = ON");

    const result = db.prepare(`
      DELETE FROM matches WHERE id = ?
    `).run(id);

    if (Number(result.changes) === 0) {
      throw new Error("Pertandingan tidak ditemukan.");
    }
  } finally {
    db.close();
  }

  refreshPages();
}