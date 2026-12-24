import { Router } from "express";
import { env } from "../../config/env.js";
import { requireGuest, cookieOptions } from "./guest.middleware.js";
import { createGuest, findGuestByCredential, guestPublicFields } from "./guest.service.js";

export const guestRouter = Router();

guestRouter.post("/", async (req, res) => {
  const existingCredential = req.cookies?.[env.GUEST_COOKIE_NAME];
  if (typeof existingCredential === "string") {
    const existingGuest = await findGuestByCredential(existingCredential);
    if (existingGuest) {
      res.cookie(env.GUEST_COOKIE_NAME, existingCredential, cookieOptions());
      res.status(200).json({ data: guestPublicFields(existingGuest) });
      return;
    }
  }

  const { guest, credential } = await createGuest();
  res.cookie(env.GUEST_COOKIE_NAME, credential, cookieOptions());
  res.status(201).json({ data: guestPublicFields(guest) });
});

guestRouter.get("/me", requireGuest, (req, res) => {
  res.json({ data: guestPublicFields(res.locals.guest) });
});
