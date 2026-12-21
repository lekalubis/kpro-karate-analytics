"use server";

import sharp from "sharp";

import {
  mkdirSync,
  writeFileSync,
  rmSync,
} from "node:fs";

import { randomBytes } from "node:crypto";
import { join } from "node:path";

import { requireAdmin } from "../../../../lib/auth";
import { openV2Database } from "../../../../lib/db-v2";

import {
  photoDirectory,
  getPhotoFilePath,
} from "../../../../lib/athlete-photo";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

export async function uploadPhoto(formData: FormData) {
  await requireAdmin();

  const athleteId = Number(formData.get("athlete_id"));

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    redirect("/v2/atlet");
  }

  const path = `/v2/atlet/${athleteId}/kelola-foto`;
  const file = formData.get("photo");

  if (
    !(file instanceof File) ||
    file.size === 0 ||
    file.size > 800 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(
      file.type
    )
  ) {
    redirect(`${path}?status=invalid`);
  }

  let processed: Buffer;

  try {
    const input = Buffer.from(await file.arrayBuffer());

    const isJpeg =
      input[0] === 255 &&
      input[1] === 216 &&
      input[2] === 255;

    const isPng = input.subarray(0, 8).equals(
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );

    const isWebp =
      input.toString("ascii", 0, 4) === "RIFF" &&
      input.toString("ascii", 8, 12) === "WEBP";

    if (!isJpeg && !isPng && !isWebp) {
      throw new Error("Format gambar tidak valid.");
    }

    const image = sharp(input, {
      limitInputPixels: 20000000,
    });

    const metadata = await image.metadata();

    if (
      !["jpeg", "png", "webp"].includes(
        metadata.format ?? ""
      )
    ) {
      throw new Error("Format gambar tidak valid.");
    }

    processed = await image
      .rotate()
      .resize(512, 512, {
        fit: "cover",
        position: "centre",
      })
      .jpeg({ quality: 85 })
      .toBuffer();

  } catch {
    redirect(`${path}?status=invalid`);
  }

  const filename =
    `athlete-${athleteId}-${randomBytes(16).toString("hex")}.jpg`;

  const newPath = join(photoDirectory, filename);

  const db = openV2Database();

  try {
    const athlete = db.prepare(`
      SELECT photo_path
      FROM athletes
      WHERE id = ?
    `).get(athleteId);

    if (!athlete) {
      redirect("/v2/atlet");
    }

    mkdirSync(photoDirectory, {
      recursive: true,
    });

    writeFileSync(newPath, processed, {
      flag: "wx",
    });

    try {
      db.prepare(`
        UPDATE athletes
        SET photo_path = ?
        WHERE id = ?
      `).run(filename, athleteId);
    } catch (error) {
      rmSync(newPath, { force: true });
      throw error;
    }

    const previousPath = getPhotoFilePath(
      athleteId,
      athlete.photo_path
    );

    if (previousPath) {
      rmSync(previousPath, { force: true });
    }

  } finally {
    db.close();
  }

  revalidatePath(`/v2/atlet/${athleteId}`);
  revalidatePath("/v2/akun");
  revalidatePath("/v2/atlet-binaan");
  revalidatePath(path);

  redirect(`${path}?status=saved`);
}

export async function deletePhoto(formData: FormData) {
  await requireAdmin();

  const athleteId = Number(formData.get("athlete_id"));

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    redirect("/v2/atlet");
  }

  const path = `/v2/atlet/${athleteId}/kelola-foto`;

  const db = openV2Database();

  try {
    const athlete = db.prepare(`
      SELECT photo_path
      FROM athletes
      WHERE id = ?
    `).get(athleteId);

    if (!athlete) {
      redirect("/v2/atlet");
    }

    db.prepare(`
      UPDATE athletes
      SET photo_path = NULL
      WHERE id = ?
    `).run(athleteId);

    const oldPath = getPhotoFilePath(
      athleteId,
      athlete.photo_path
    );

    if (oldPath) {
      rmSync(oldPath, { force: true });
    }
  } finally {
    db.close();
  }

  revalidatePath(`/v2/atlet/${athleteId}`);
  revalidatePath("/v2/akun");
  revalidatePath("/v2/atlet-binaan");
  revalidatePath(path);

  redirect(`${path}?status=deleted`);
}