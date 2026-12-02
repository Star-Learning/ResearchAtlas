import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { db } from "@/lib/database/client";
import { fail } from "@/lib/server/http";

const derive = promisify(scrypt);
const cookieName = "atlas_session";
const lifetime = 7 * 24 * 3600;
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const userFields = { id: true, name: true, email: true } as const;
export async function currentUser() {
  const raw = (await cookies()).get(cookieName)?.value;
  if (!raw || !/^[a-f\d]{64}$/.test(raw)) return null;
  const session = await db.session.findUnique({
    where: { id: digest(raw) },
    select: { expiresAt: true, user: { select: userFields } },
  });
  return session && session.expiresAt > new Date() ? session.user : null;
}
export async function requireUser() {
  return (await currentUser()) || fail(401, "Sign in to your workspace.");
}
const attempts = new Map<string, { count: number; since: number }>();
export async function authenticate(email: string, password: string) {
  const key = email.toLowerCase();
  const now = Date.now();
  if (attempts.size > 10000)
    for (const [k, v] of attempts)
      if (now - v.since > 600000) attempts.delete(k);
  let entry = attempts.get(key);
  if (!entry || now - entry.since > 600000) {
    entry = { count: 0, since: now };
    attempts.set(key, entry);
  }
  if (++entry.count > 15)
    fail(429, "Too many attempts. Try again in ten minutes.");
  const user = await db.user.findUnique({ where: { email: key } });
  const [salt, encoded] = (user?.passwordHash || "cb51298ee8c0b95c:00").split(
    ":",
  );
  const actual = (await derive(password, salt, 64)) as Buffer;
  const expected = Buffer.from(encoded || "", "hex");
  if (
    !user ||
    expected.length !== actual.length ||
    !timingSafeEqual(expected, actual)
  )
    fail(401, "Email or password is incorrect.");
  attempts.delete(key);
  const token = randomBytes(32).toString("hex");
  const jar = await cookies();
  const old = jar.get(cookieName)?.value;
  await db.$transaction([
    db.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          ...(old ? [{ id: digest(old) }] : []),
        ],
      },
    }),
    db.session.create({
      data: {
        id: digest(token),
        userId: user.id,
        expiresAt: new Date(now + lifetime * 1000),
      },
    }),
  ]);
  jar.set(cookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.COOKIE_SECURE === "true" ||
      process.env.APP_ORIGIN?.startsWith("https://"),
    maxAge: lifetime,
    path: "/",
  });
  return { id: user.id, name: user.name, email: user.email };
}
export async function signOut() {
  const jar = await cookies(),
    raw = jar.get(cookieName)?.value;
  if (raw) await db.session.deleteMany({ where: { id: digest(raw) } });
  jar.delete(cookieName);
}
