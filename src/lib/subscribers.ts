import { randomBytes } from "node:crypto";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SUBSCRIBER_CAP = Number(process.env.SUBSCRIBER_CAP) || 25;

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) return null;
  return email;
}

/** When ALLOWED_EMAILS is set, only those addresses may sign up. */
export function emailAllowed(email: string): boolean {
  const list = (process.env.ALLOWED_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return list.length === 0 || list.includes(email);
}

export function subscriberCap(): number {
  return SUBSCRIBER_CAP;
}

export function newToken(): string {
  return randomBytes(24).toString("base64url");
}
