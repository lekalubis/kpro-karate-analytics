"use server";

import { openV2Database } from "../../lib/db-v2";
import {
  requireAdmin,
  hashPassword,
} from "../../lib/auth";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

const path = "/v2/pengguna";

export async function createAccount(formData: FormData) {
  await requireAdmin();

  const username = String(
    formData.get("username") ?? ""
  ).trim();

  const password = String(
    formData.get("password") ?? ""
  );

  const role = String(
    formData.get("role") ?? ""
  );

  const rawAthleteId = String(
    formData.get("athlete_id") ?? ""
  );

  const athleteId = rawAthleteId
    ? Number(rawAthleteId)
    : null;

  if (
    !/^[a-zA-Z0-9_.-]{3,50}$/.test(username) ||
    password.length < 8 ||
    password.length > 20 ||
    (role !== "coach" && role !== "athlete")
  ) {
    redirect(`${path}?status=invalid`);
  }

  if (
    (role === "coach" && athleteId !== null) ||
    (role === "athlete" &&
      (athleteId === null ||
        !Number.isSafeInteger(athleteId) ||
        athleteId <= 0))
  ) {
    redirect(`${path}?status=invalid`);
  }

  const passwordHash = await hashPassword(password);
  const db = openV2Database();

  let created = false;

  try {
    if (athleteId !== null) {
      const athlete = db.prepare(`
        SELECT id FROM athletes
        WHERE id = ?
      `).get(athleteId);

      if (!athlete) {
        redirect(`${path}?status=invalid`);
      }
    }

    const result = db.prepare(`
      INSERT INTO users (
        username,
        password_hash,
        role,
        athlete_id
      )
      VALUES (?, ?, ?, ?)
      ON CONFLICT DO NOTHING
    `).run(
      username,
      passwordHash,
      role,
      athleteId
    );

    created = Number(result.changes) === 1;
  } finally {
    db.close();
  }

  if (!created) {
    redirect(`${path}?status=duplicate`);
  }

  revalidatePath(path);

  redirect(`${path}?status=created`);
}

export async function resetAccountPassword(
  formData: FormData
) {
  await requireAdmin();

  const userId = Number(formData.get("user_id"));

  const password = String(
    formData.get("password") ?? ""
  );

  if (
    !Number.isSafeInteger(userId) ||
    userId <= 0 ||
    password.length < 8 ||
    password.length > 20
  ) {
    redirect(`${path}?status=invalid`);
  }

  const passwordHash = await hashPassword(password);
  const db = openV2Database();

  let updated = false;

  try {
    db.exec("BEGIN IMMEDIATE");

    try {
      const result = db.prepare(`
        UPDATE users
        SET password_hash = ?
        WHERE id = ?
          AND role IN ('coach', 'athlete')
      `).run(passwordHash, userId);

      updated = Number(result.changes) === 1;

      if (updated) {
        db.prepare(`
          DELETE FROM sessions
          WHERE user_id = ?
        `).run(userId);
      }

      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  } finally {
    db.close();
  }

  if (!updated) {
    redirect(`${path}?status=invalid`);
  }

  revalidatePath(path);

  redirect(`${path}?status=password-reset`);
}
export async function assignAthlete(formData: FormData) {
  await requireAdmin();

  const coachId = Number(formData.get("coach_id"));
  const athleteId = Number(formData.get("athlete_id"));

  const target = "/v2/pengguna/penugasan";

  if (
    !Number.isSafeInteger(coachId) ||
    !Number.isSafeInteger(athleteId) ||
    coachId <= 0 ||
    athleteId <= 0
  ) {
    redirect(`${target}?status=invalid`);
  }

  const db = openV2Database();
  let assigned = false;

  try {
    const result = db.prepare(`
      INSERT INTO coach_athletes (
        coach_id,
        athlete_id
      )
      SELECT u.id, a.id
      FROM users u
      CROSS JOIN athletes a
      WHERE u.id = ?
        AND u.role = 'coach'
        AND a.id = ?
      ON CONFLICT DO NOTHING
    `).run(coachId, athleteId);

    assigned = Number(result.changes) === 1;
  } finally {
    db.close();
  }

  if (!assigned) {
    redirect(`${target}?status=unavailable`);
  }

  revalidatePath(target);
  revalidatePath("/v2/akun");
  revalidatePath("/v2/ranking");

  redirect(`${target}?status=assigned`);
}

export async function removeAssignment(
  formData: FormData
) {
  await requireAdmin();

  const coachId = Number(formData.get("coach_id"));
  const athleteId = Number(formData.get("athlete_id"));

  const target = "/v2/pengguna/penugasan";

  if (
    !Number.isSafeInteger(coachId) ||
    !Number.isSafeInteger(athleteId) ||
    coachId <= 0 ||
    athleteId <= 0
  ) {
    redirect(`${target}?status=invalid`);
  }

  const db = openV2Database();
  let removed = false;

  try {
    const result = db.prepare(`
      DELETE FROM coach_athletes
      WHERE coach_id = ?
        AND athlete_id = ?
    `).run(coachId, athleteId);

    removed = Number(result.changes) === 1;
  } finally {
    db.close();
  }

  if (!removed) {
    redirect(`${target}?status=unavailable`);
  }

  revalidatePath(target);
  revalidatePath("/v2/akun");
  revalidatePath("/v2/ranking");

  redirect(`${target}?status=removed`);
}