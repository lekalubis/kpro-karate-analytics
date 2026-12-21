"use server";

import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "../lib/auth";

export async function addAthlete(formData: FormData) {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const club = String(formData.get("club") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();

  if (
    !name || !club || !category ||
    name.length > 100 ||
    club.length > 100 ||
    category.length > 50
  ) {
    throw new Error("Data atlet tidak valid.");
  }

  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    db.prepare(`
      INSERT INTO athletes (name, club, category)
      VALUES (?, ?, ?)
    `).run(name, club, category);
  } finally {
    db.close();
  }

  revalidatePath("/atlet");
}

export async function updateAthlete(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim();
  const club = String(formData.get("club") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();

  if (
    !Number.isInteger(id) || id <= 0 ||
    !name || !club || !category ||
    name.length > 100 ||
    club.length > 100 ||
    category.length > 50
  ) {
    throw new Error("Data atlet tidak valid.");
  }

  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    db.prepare(`
      UPDATE athletes
      SET name = ?, club = ?, category = ?
      WHERE id = ?
    `).run(name, club, category, id);
  } finally {
    db.close();
  }

  revalidatePath("/atlet");
}
export async function deleteAthlete(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));

  if (!Number.isInteger(id) || id <= 0) {
    throw new Error("ID atlet tidak valid.");
  }

  const db = new DatabaseSync(
    join(process.cwd(), "data", "karate.db")
  );

  try {
    db.exec("PRAGMA foreign_keys = ON");

    const result = db.prepare(`
      DELETE FROM athletes
      WHERE id = ?
      AND NOT EXISTS (
        SELECT 1 FROM matches
        WHERE athlete_id = ?
      )
    `).run(id, id);

    if (Number(result.changes) === 0) {
      throw new Error(
        "Atlet tidak ditemukan atau memiliki riwayat pertandingan."
      );
    }
  } finally {
    db.close();
  }

  revalidatePath("/atlet");
}

