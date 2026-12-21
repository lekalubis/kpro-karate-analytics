"use server";

import { openV2Database } from "../../../../lib/db-v2";
import { requireCoachForAthlete } from "../../../../lib/auth";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
export async function saveEvaluation(formData: FormData) {
  const athleteId = Number(formData.get("athlete_id"));

  const rawId = String(
    formData.get("evaluation_id") ?? ""
  );

  const evaluationId = rawId ? Number(rawId) : null;

  const rawEntry = String(
    formData.get("event_entry_id") ?? ""
  );

  const entryId = rawEntry ? Number(rawEntry) : null;

  const strengths = String(
    formData.get("strengths") ?? ""
  ).trim();

  const improvements = String(
    formData.get("improvements") ?? ""
  ).trim();

  const recommendation = String(
    formData.get("recommendation") ?? ""
  ).trim();

  const visible =
    formData.get("visible_to_athlete") === "on" ? 1 : 0;

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    redirect("/v2/atlet");
  }

  const path = `/v2/atlet/${athleteId}/evaluasi`;

  if (
    !strengths ||
    !improvements ||
    !recommendation ||
    strengths.length > 2000 ||
    improvements.length > 2000 ||
    recommendation.length > 2000 ||
    (entryId !== null &&
      (!Number.isSafeInteger(entryId) || entryId <= 0)) ||
    (evaluationId !== null &&
      (!Number.isSafeInteger(evaluationId) ||
        evaluationId <= 0))
  ) {
    redirect(`${path}?status=invalid`);
  }

  const coach = await requireCoachForAthlete(athleteId);
  const db = openV2Database();
  let saved = false;

  try {
    if (entryId !== null) {
      const entry = db.prepare(`
        SELECT id
        FROM event_entries
        WHERE id = ? AND athlete_id = ?
      `).get(entryId, athleteId);

      if (!entry) {
        redirect(`${path}?status=invalid`);
      }
    }

    if (evaluationId !== null) {
      const result = db.prepare(`
        UPDATE coach_evaluations
        SET
          event_entry_id = ?,
          strengths = ?,
          improvements = ?,
          recommendation = ?,
          visible_to_athlete = ?
        WHERE id = ?
          AND athlete_id = ?
          AND coach_id = ?
      `).run(
        entryId,
        strengths,
        improvements,
        recommendation,
        visible,
        evaluationId,
        athleteId,
        coach.id
      );

      saved = Number(result.changes) === 1;
    } else {
      const result = db.prepare(`
        INSERT INTO coach_evaluations (
          coach_id,
          athlete_id,
          event_entry_id,
          strengths,
          improvements,
          recommendation,
          visible_to_athlete
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(
        coach.id,
        athleteId,
        entryId,
        strengths,
        improvements,
        recommendation,
        visible
      );

      saved = Number(result.changes) === 1;
    }
  } finally {
    db.close();
  }

  if (!saved) {
    redirect(`${path}?status=unavailable`);
  }

  revalidatePath(path);
  revalidatePath(`/v2/atlet/${athleteId}`);

  redirect(`${path}?status=saved`);
}

export async function deleteEvaluation(
  formData: FormData
) {
  const athleteId = Number(formData.get("athlete_id"));
  const evaluationId = Number(
    formData.get("evaluation_id")
  );

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    redirect("/v2/atlet");
  }

  const path = `/v2/atlet/${athleteId}/evaluasi`;

  if (
    !Number.isSafeInteger(evaluationId) ||
    evaluationId <= 0
  ) {
    redirect(`${path}?status=invalid`);
  }

  const coach = await requireCoachForAthlete(athleteId);

  const db = openV2Database();
  let deleted = false;

  try {
    const result = db.prepare(`
      DELETE FROM coach_evaluations
      WHERE id = ?
        AND athlete_id = ?
        AND coach_id = ?
    `).run(evaluationId, athleteId, coach.id);

    deleted = Number(result.changes) === 1;
  } finally {
    db.close();
  }

  if (!deleted) {
    redirect(`${path}?status=unavailable`);
  }

  revalidatePath(path);
  revalidatePath(`/v2/atlet/${athleteId}`);

  redirect(`${path}?status=deleted`);
}

