import { createHash, randomBytes } from "node:crypto";
import type { Guest } from "@prisma/client";
import { env } from "../../config/env.js";
import { prisma } from "../../config/prisma.js";

export function hashCredential(credential: string): string {
  return createHash("sha256").update(credential).digest("hex");
}

export function guestPublicFields(guest: Guest) {
  return {
    id: guest.id,
    createdAt: guest.createdAt.toISOString(),
    expiresAt: guest.expiresAt.toISOString(),
  };
}

export async function createGuest() {
  const credential = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + env.GUEST_CREDENTIAL_TTL_DAYS * 24 * 60 * 60 * 1000);
  const guest = await prisma.guest.create({
    data: { credentialHash: hashCredential(credential), expiresAt },
  });

  return { guest, credential };
}

export async function findGuestByCredential(credential: string) {
  const guest = await prisma.guest.findUnique({ where: { credentialHash: hashCredential(credential) } });
  if (!guest || guest.expiresAt <= new Date()) return null;

  return prisma.guest.update({
    where: { id: guest.id },
    data: { lastSeenAt: new Date() },
  });
}
