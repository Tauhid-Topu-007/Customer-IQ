import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { protect } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/error.js";
import auth from "./routes/auth.js";
import customers from "./routes/customers.js";
import datasets from "./routes/datasets.js";
import analytics from "./routes/analytics.js";
import predictions, { modelsRouter } from "./routes/predictions.js";

export const app = express();
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false }));
app.use("/api/v1/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 }));

app.get("/health", (req, res) => res.json({ status: "ok" }));
const v1 = express.Router();
v1.use("/auth", auth);
v1.use("/customers", protect, customers);
v1.use("/datasets", protect, datasets);
v1.use("/analytics", protect, analytics);
v1.use("/predictions", protect, predictions);
v1.use("/models", protect, modelsRouter);
app.use("/api/v1", v1);
app.use(notFound);
app.use(errorHandler);

connectDB().then(() => app.listen(env.port, () => console.log(`API on :${env.port}`)))
  .catch((e) => { console.error(e); process.exit(1); });
