import { readFile } from "node:fs/promises";

import {
  getCurrentUser,
  getAccessibleAthleteIds,
} from "../../../../lib/auth";

import { openV2Database } from "../../../../lib/db-v2";
import { getPhotoFilePath } from "../../../../lib/athlete-photo";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: {
    params: Promise<{ id: string }>;
  }
) {
  const user = await getCurrentUser();

  if (!user) {
    return new Response(null, {
      status: 401,
    });
  }

  const { id } = await params;
  const athleteId = Number(id);

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    return new Response(null, {
      status: 404,
    });
  }

  const allowedIds = getAccessibleAthleteIds(user);

  if (
    allowedIds !== null &&
    !allowedIds.has(athleteId)
  ) {
    return new Response(null, {
      status: 403,
    });
  }

  const db = openV2Database();

  let filePath: string | null = null;

  try {
    const athlete = db.prepare(`
      SELECT photo_path
      FROM athletes
      WHERE id = ?
    `).get(athleteId);

    filePath = getPhotoFilePath(
      athleteId,
      athlete?.photo_path
    );
  } finally {
    db.close();
  }

  if (!filePath) {
    return new Response(null, {
      status: 404,
    });
  }

  try {
    const image = await readFile(filePath);

    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, {
      status: 404,
    });
  }
}