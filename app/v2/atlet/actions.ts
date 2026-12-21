"use server";

import { openV2Database } from "../../lib/db-v2";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "../../lib/auth";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function addCategory(formData: FormData) {
  await requireAdmin();
  const name = text(formData, "name");
  if (!name || name.length > 100) {
    redirect("/v2/atlet?status=invalid");
  }
  const db = openV2Database();
  try {
    const existing = db.prepare(`
      SELECT id FROM categories WHERE name = ? COLLATE NOCASE
    `).get(name);
    if (existing) {
      redirect("/v2/atlet?status=duplicate-category");
    }
    db.prepare(`
      INSERT INTO categories (name) VALUES (?)
    `).run(name);
  } finally {
    db.close();
  }
  revalidatePath("/v2/atlet");
  redirect("/v2/atlet?status=category-added");
}

export async function addAthlete(formData: FormData) {
  await requireAdmin();
  const code = text(formData, "athlete_code");
  const name = text(formData, "name");
  const birthDate = text(formData, "birth_date");
  const nationality = text(formData, "nationality");
  const dojo = text(formData, "dojo");
  const club = text(formData, "club");
  const province = text(formData, "province");
  const categoryId = Number(text(formData, "category_id"));

  const date = new Date(`${birthDate}T00:00:00Z`);
  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === birthDate &&
    date <= new Date();

  if (
    !code || !name || !validDate ||
    !nationality || !dojo || !club || !province ||
    code.length > 40 ||
    [name, nationality, dojo, club, province]
      .some((value) => value.length > 100) ||
    !Number.isSafeInteger(categoryId) || categoryId <= 0
  ) {
    redirect("/v2/atlet?status=invalid");
  }

  const db = openV2Database();
  try {
    const existing = db.prepare(`
      SELECT id FROM athletes WHERE athlete_code = ?
    `).get(code);
    if (existing) {
      redirect("/v2/atlet?status=duplicate-athlete");
    }
    const category = db.prepare(`
      SELECT id FROM categories WHERE id = ?
    `).get(categoryId);
    if (!category) {
      redirect("/v2/atlet?status=invalid");
    }
    db.prepare(`
      INSERT INTO athletes (
        athlete_code, name, birth_date, nationality, dojo,
        club, province, current_category_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      code, name, birthDate, nationality, dojo, club, province, categoryId
    );
  } finally {
    db.close();
  }
  revalidatePath("/v2/atlet");
  redirect("/v2/atlet?status=athlete-added");
}
export async function updateCategory(formData: FormData) {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  const name = text(formData, "name");

  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    !name ||
    name.length > 100
  ) {
    redirect("/v2/atlet?status=invalid");
  }

  const db = openV2Database();

  try {
    const existing = db.prepare(`
      SELECT id FROM categories
      WHERE name = ? COLLATE NOCASE
      AND id != ?
    `).get(name, id);

    if (existing) {
      redirect("/v2/atlet?status=duplicate-category");
    }

    const result = db.prepare(`
      UPDATE categories
      SET name = ?
      WHERE id = ?
    `).run(name, id);

    if (Number(result.changes) === 0) {
      redirect("/v2/atlet?status=invalid");
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/atlet");
  redirect("/v2/atlet?status=category-updated");
}
export async function deleteCategory(formData: FormData) {
  await requireAdmin();
  const id = Number(text(formData, "id"));

  if (!Number.isSafeInteger(id) || id <= 0) {
    redirect("/v2/atlet?status=invalid");
  }

  const db = openV2Database();

  try {
    const result = db.prepare(`
      DELETE FROM categories
      WHERE id = ?
      AND NOT EXISTS (
        SELECT 1 FROM athletes
        WHERE current_category_id = ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM event_entries
        WHERE category_id = ?
      )
    `).run(id, id, id);

    if (Number(result.changes) === 0) {
      redirect("/v2/atlet?status=category-in-use");
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/atlet");
  redirect("/v2/atlet?status=category-deleted");
}
export async function updateAthlete(formData: FormData) {
  await requireAdmin();
  const id = Number(text(formData, "id"));
  const code = text(formData, "athlete_code");
  const name = text(formData, "name");
  const birthDate = text(formData, "birth_date");
  const nationality = text(formData, "nationality");
  const dojo = text(formData, "dojo");
  const club = text(formData, "club");
  const province = text(formData, "province");
  const categoryId = Number(text(formData, "category_id"));

  const date = new Date(`${birthDate}T00:00:00Z`);

  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(birthDate) &&
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === birthDate &&
    date <= new Date();

  if (
    !Number.isSafeInteger(id) || id <= 0 ||
    !code || !name || !validDate ||
    !nationality || !dojo || !club || !province ||
    code.length > 40 ||
    [name, nationality, dojo, club, province]
      .some((value) => value.length > 100) ||
    !Number.isSafeInteger(categoryId) || categoryId <= 0
  ) {
    redirect("/v2/atlet?status=invalid");
  }

  const db = openV2Database();

  try {
    const existing = db.prepare(`
      SELECT id FROM athletes
      WHERE athlete_code = ? AND id != ?
    `).get(code, id);

    if (existing) {
      redirect("/v2/atlet?status=duplicate-athlete");
    }

    const category = db.prepare(`
      SELECT id FROM categories WHERE id = ?
    `).get(categoryId);

    if (!category) {
      redirect("/v2/atlet?status=invalid");
    }

    const result = db.prepare(`
      UPDATE athletes
      SET athlete_code = ?,
          name = ?,
          birth_date = ?,
          nationality = ?,
          dojo = ?,
          club = ?,
          province = ?,
          current_category_id = ?
      WHERE id = ?
    `).run(
      code, name, birthDate, nationality,
      dojo, club, province, categoryId, id
    );

    if (Number(result.changes) === 0) {
      redirect("/v2/atlet?status=invalid");
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/atlet");
  redirect("/v2/atlet?status=athlete-updated");
}

export async function deleteAthlete(formData: FormData) {
  await requireAdmin();
  const id = Number(text(formData, "id"));

  if (!Number.isSafeInteger(id) || id <= 0) {
    redirect("/v2/atlet?status=invalid");
  }

  const db = openV2Database();

  try {
    const result = db.prepare(`
      DELETE FROM athletes
      WHERE id = ?
      AND NOT EXISTS (
        SELECT 1 FROM event_entries WHERE athlete_id = ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM users WHERE athlete_id = ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM coach_athletes WHERE athlete_id = ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM coach_evaluations WHERE athlete_id = ?
      )
    `).run(id, id, id, id, id);

    if (Number(result.changes) === 0) {
      redirect("/v2/atlet?status=athlete-in-use");
    }
  } finally {
    db.close();
  }

  revalidatePath("/v2/atlet");
  redirect("/v2/atlet?status=athlete-deleted");
}