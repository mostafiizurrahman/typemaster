import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { guestRouter } from "./modules/guest/guest.routes.js";
import { learningRouter } from "./modules/learning/learning.routes.js";
import { practiceRouter } from "./modules/practice/practice.routes.js";
import { typingTestRouter } from "./modules/typing-tests/typing-test.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true, methods: ["GET", "POST", "OPTIONS"] }));
app.use(express.json({ limit: "256kb" }));
app.use(cookieParser());
app.use("/api", rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false }));

app.get("/api/v1/health", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ data: { status: "ok", database: "connected", timestamp: new Date().toISOString() } });
  } catch (error) {
    next(error);
  }
});

app.use("/api/v1/guest", rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: "draft-8", legacyHeaders: false }));
app.use("/api/v1/guest", guestRouter);
app.use("/api/v1", learningRouter);
app.use("/api/v1/practice", practiceRouter);
app.use("/api/v1/typing-tests", typingTestRouter);
app.use(notFoundHandler);
app.use(errorHandler);
