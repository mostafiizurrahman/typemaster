import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { env } from "../../config/env.js";
import { findGuestByCredential } from "./guest.service.js";

const credentialSchema = z.string().min(32).max(128);

export async function requireGuest(req: Request, res: Response, next: NextFunction) {
  const credential = req.cookies?.[env.GUEST_COOKIE_NAME];
  const parsedCredential = credentialSchema.safeParse(credential);
  if (!parsedCredential.success) {
    res.clearCookie(env.GUEST_COOKIE_NAME, cookieOptions());
    res.status(401).json({ error: { code: "GUEST_CREDENTIAL_INVALID", message: "A valid guest session is required." } });
    return;
  }

  const guest = await findGuestByCredential(parsedCredential.data);
  if (!guest) {
    res.clearCookie(env.GUEST_COOKIE_NAME, cookieOptions());
    res.status(401).json({ error: { code: "GUEST_CREDENTIAL_EXPIRED", message: "The guest session expired. Create a new guest session to continue." } });
    return;
  }

  res.locals.guest = guest;
  next();
}

export function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.COOKIE_SAME_SITE,
    path: "/",
    maxAge: env.GUEST_CREDENTIAL_TTL_DAYS * 24 * 60 * 60 * 1000,
  } as const;
}
