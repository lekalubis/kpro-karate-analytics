import "server-only";

import {
  randomBytes,
  createHash,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { openV2Database } from "./db-v2";

export type UserRole = "admin" | "coach" | "athlete";

export type CurrentUser = {
  id: number;
  username: string;
  role: UserRole;
  athlete_id: number | null;
};

const COOKIE_NAME = "kpro_session";
const SESSION_DURATION = 8 * 60 * 60 * 1000;

function hashToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}

function toUser(
  row: Record<string, unknown> | undefined
): CurrentUser | null {
  if (!row) return null;

  const role = row.role;

  if (
    role !== "admin" &&
    role !== "coach" &&
    role !== "athlete"
  ) {
    return null;
  }

  return {
    id: Number(row.id),
    username: String(row.username),
    role,
    athlete_id:
      row.athlete_id == null
        ? null
        : Number(row.athlete_id),
  };
}

async function verifyPassword(
  password: string,
  storedHash: string
) {
  const match = storedHash.match(
    /^scrypt\$([0-9a-f]{32})\$([0-9a-f]{128})$/
  );

  const salt = match
    ? Buffer.from(match[1], "hex")
    : Buffer.alloc(16);

  const expected = match
    ? Buffer.from(match[2], "hex")
    : Buffer.alloc(64);

  const actual = await new Promise<Buffer>(
    (resolve, reject) => {
      scrypt(
        password,
        salt,
        64,
        {
          N: 131072,
          r: 8,
          p: 1,
          maxmem: 256 * 1024 * 1024,
        },
        (error, key) => {
          if (error) reject(error);
          else resolve(key);
        }
      );
    }
  );

  const equal = timingSafeEqual(actual, expected);

  return Boolean(match) && equal;
}

export async function authenticate(
  username: string,
  password: string
) {
  const db = openV2Database();

  let row;

  try {
    row = db.prepare(`
      SELECT id, username, password_hash, role, athlete_id
      FROM users
      WHERE username = ?
    `).get(username);
  } finally {
    db.close();
  }

  const valid = await verifyPassword(
    password,
    String(row?.password_hash ?? "")
  );

  if (!valid) return null;

  return toUser(row);
}

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = Date.now() + SESSION_DURATION;

  const cookieStore = await cookies();
  const previousToken = cookieStore.get(COOKIE_NAME)?.value;

  const db = openV2Database();

  try {
    db.prepare(`
      DELETE FROM sessions
      WHERE expires_at <= ?
    `).run(Date.now());

    if (previousToken) {
      db.prepare(`
        DELETE FROM sessions
        WHERE token_hash = ?
      `).run(hashToken(previousToken));
    }

    db.prepare(`
      INSERT INTO sessions (
        token_hash, user_id, expires_at
      )
      VALUES (?, ?, ?)
    `).run(hashToken(token), userId, expiresAt);
  } finally {
    db.close();
  }

  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expiresAt),
    path: "/",
  });
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token || !/^[0-9a-f]{64}$/.test(token)) {
    return null;
  }

  const db = openV2Database();

  try {
    const row = db.prepare(`
      SELECT
        u.id,
        u.username,
        u.role,
        u.athlete_id
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
        AND s.expires_at > ?
    `).get(hashToken(token), Date.now());

    return toUser(row);
  } finally {
    db.close();
  }
}

export async function requireUser() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/v2/login");
  }

  return user;
}

export async function destroySession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (token) {
    const db = openV2Database();

    try {
      db.prepare(`
        DELETE FROM sessions
        WHERE token_hash = ?
      `).run(hashToken(token));
    } finally {
      db.close();
    }
  }

  cookieStore.delete(COOKIE_NAME);
}

export async function requireAdmin() {
  const user = await requireUser();

  if (user.role !== "admin") {
    redirect("/v2/akses-ditolak");
  }

  return user;
}
export function getAccessibleAthleteIds(user: CurrentUser) {
  if (user.role === "admin") {
    return null;
  }

  if (user.role === "athlete") {
    return new Set<number>(
      user.athlete_id !== null
        ? [user.athlete_id]
        : []
    );
  }

  const db = openV2Database();

  try {
    const rows = db.prepare(`
      SELECT athlete_id
      FROM coach_athletes
      WHERE coach_id = ?
    `).all(user.id);

    return new Set<number>(
      rows.map((row) => Number(row.athlete_id))
    );
  } finally {
    db.close();
  }
}

export async function requireAthleteAccess(
  athleteId: number
) {
  const user = await requireUser();

  if (!Number.isSafeInteger(athleteId) || athleteId <= 0) {
    redirect("/v2/akses-ditolak");
  }

  const allowedIds = getAccessibleAthleteIds(user);

  if (allowedIds !== null && !allowedIds.has(athleteId)) {
    redirect("/v2/akses-ditolak");
  }

  return user;
}

export async function requireCoachForAthlete(
  athleteId: number
) {
  const user = await requireAthleteAccess(athleteId);

  if (user.role !== "coach") {
    redirect("/v2/akses-ditolak");
  }

  return user;
}
export async function hashPassword(password: string) {
  const salt = randomBytes(16);

  const hash = await new Promise<Buffer>(
    (resolve, reject) => {
      scrypt(
        password,
        salt,
        64,
        {
          N: 131072,
          r: 8,
          p: 1,
          maxmem: 256 * 1024 * 1024,
        },
        (error, key) => {
          if (error) reject(error);
          else resolve(key);
        }
      );
    }
  );

  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}