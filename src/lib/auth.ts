import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "palmistry_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  userId: number;
  sub: string;
  email: string;
  name: string;
  picture: string | null;
  exp: number;
}

export interface VerifiedGoogleProfile {
  sub: string;
  email: string;
  name: string;
  picture: string | null;
}

function getEncryptionKey(): Buffer {
  const secret = process.env.APP_ENCRYPTION_SECRET?.trim();
  if (!secret) {
    throw new Error("APP_ENCRYPTION_SECRET is not configured.");
  }
  return crypto.createHash("sha256").update(secret).digest();
}

export function encryptSession(payload: Omit<SessionPayload, "exp">): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const fullPayload: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(fullPayload), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const [ivPart, tagPart, dataPart] = parts;
    const key = getEncryptionKey();
    const iv = Buffer.from(ivPart, "base64url");
    const tag = Buffer.from(tagPart, "base64url");
    const data = Buffer.from(dataPart, "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(decrypted) as SessionPayload;
    if (
      typeof parsed.userId !== "number"
      || typeof parsed.sub !== "string"
      || typeof parsed.email !== "string"
      || typeof parsed.exp !== "number"
      || parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    return decryptSession(token);
  } catch {
    return null;
  }
}

export function getSessionCookieOptions(maxAge = SESSION_MAX_AGE_SECONDS) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function verifyGoogleIdToken(idToken: string): Promise<VerifiedGoogleProfile> {
  const clientId = (
    process.env.GOOGLE_CLIENT_ID?.trim()
    || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim()
  );
  if (!clientId) {
    throw new Error("NEXT_PUBLIC_GOOGLE_CLIENT_ID is not configured.");
  }

  const url = new URL("https://oauth2.googleapis.com/tokeninfo");
  url.searchParams.set("id_token", idToken);

  const response = await fetch(url.toString(), { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    throw new Error("Invalid Google ID token.");
  }

  const data = (await response.json()) as Record<string, string | undefined>;
  const validIssuer = data.iss === "accounts.google.com" || data.iss === "https://accounts.google.com";
  const exp = Number(data.exp ?? 0);

  if (data.aud !== clientId) throw new Error("Google token audience mismatch.");
  if (!validIssuer) throw new Error("Google token issuer mismatch.");
  if (data.email_verified !== "true") throw new Error("Google email is not verified.");
  if (!data.sub || !data.email) throw new Error("Google token profile is incomplete.");
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) throw new Error("Google token expired.");

  return {
    sub: data.sub,
    email: data.email,
    name: data.name?.trim() || data.email.split("@")[0],
    picture: data.picture || null,
  };
}
