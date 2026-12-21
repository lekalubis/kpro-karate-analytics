import "server-only";
import { join } from "node:path";

export const photoDirectory = join(
  process.cwd(),
  "data",
  "photos"
);

export function getPhotoFilePath(
  athleteId: number,
  filename: unknown
) {
  if (typeof filename !== "string") {
    return null;
  }

  const pattern = new RegExp(
    `^athlete-${athleteId}-[0-9a-f]{32}\\.jpg$`
  );

  if (!pattern.test(filename)) {
    return null;
  }

  return join(photoDirectory, filename);
}