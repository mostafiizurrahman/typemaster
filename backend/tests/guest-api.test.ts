import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  createGuest: vi.fn(),
  findGuestByCredential: vi.fn(),
}));

vi.mock("../src/config/prisma.js", () => ({ prisma: { $queryRaw: mocks.queryRaw } }));
vi.mock("../src/modules/guest/guest.service.js", () => ({
  createGuest: mocks.createGuest,
  findGuestByCredential: mocks.findGuestByCredential,
  guestPublicFields: (guest: { id: string; createdAt: Date; expiresAt: Date }) => ({
    id: guest.id,
    createdAt: guest.createdAt.toISOString(),
    expiresAt: guest.expiresAt.toISOString(),
  }),
}));

process.env.DATABASE_URL ??= "postgresql://postgres:postgres@localhost:5432/typemaster";

const { app } = await import("../src/app.js");

const guest = {
  id: "8e297599-611d-40df-a70c-92255a25a558",
  createdAt: new Date("2026-12-24T00:00:00.000Z"),
  expiresAt: new Date("2027-03-24T00:00:00.000Z"),
};

describe("Phase 1 API", () => {
  beforeEach(() => {
    mocks.queryRaw.mockResolvedValue([{ "1": 1 }]);
    mocks.createGuest.mockResolvedValue({ guest, credential: "a".repeat(43) });
    mocks.findGuestByCredential.mockResolvedValue(guest);
  });

  it("checks the API and PostgreSQL query path", async () => {
    const response = await request(app).get("/api/v1/health");
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ status: "ok", database: "connected" });
    expect(mocks.queryRaw).toHaveBeenCalledOnce();
  });

  it("creates a guest and sets an HttpOnly cookie without returning its credential", async () => {
    const response = await request(app).post("/api/v1/guest").send({});
    expect(response.status).toBe(201);
    expect(response.body.data.id).toBe(guest.id);
    expect(JSON.stringify(response.body)).not.toContain("a".repeat(43));
    expect(response.headers["set-cookie"][0]).toMatch(/HttpOnly/i);
    expect(response.headers["set-cookie"][0]).toMatch(/SameSite=Lax/i);
  });

  it("returns an existing guest when the cookie is valid", async () => {
    const response = await request(app).post("/api/v1/guest").set("Cookie", `typemaster_guest=${"a".repeat(43)}`).send({});
    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(guest.id);
  });

  it("authenticates the current guest with the cookie", async () => {
    const response = await request(app).get("/api/v1/guest/me").set("Cookie", `typemaster_guest=${"a".repeat(43)}`);
    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(guest.id);
  });

  it("clears an invalid guest cookie and returns a safe 401 response", async () => {
    mocks.findGuestByCredential.mockResolvedValueOnce(null);
    const response = await request(app).get("/api/v1/guest/me").set("Cookie", "typemaster_guest=expired-session-token-12345678901234567890");
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("GUEST_CREDENTIAL_EXPIRED");
    expect(response.headers["set-cookie"][0]).toMatch(/Expires=Thu, 01 Jan 1970/i);
  });

  it("uses the consistent not-found error envelope", async () => {
    const response = await request(app).get("/api/v1/not-a-route").set("Cookie", `typemaster_guest=${"a".repeat(43)}`);
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("ROUTE_NOT_FOUND");
  });
});
