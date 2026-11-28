import { Router } from "express";
import { Customer, Prediction } from "../models/index.js";
import { authorize } from "../middleware/auth.js";
import { wrap } from "../middleware/error.js";
import { mlModels, mlPredict } from "../services/ml.js";

const r = Router();
const TYPES = ["churn", "clv", "purchase", "segment"];

// POST /predictions/batch/:type  body: { limit? } - scores stored customers (max 500 per call), sequentially.
r.post("/batch/:type", authorize("admin", "analyst"), wrap(async (req, res) => {
  const { type } = req.params;
  if (!TYPES.includes(type)) return res.status(400).json({ error: `type must be one of ${TYPES.join(", ")}` });
  const limit = Math.min(500, Number(req.body?.limit) || 200);
  const customers = await Customer.find({ organizationId: req.orgId }).limit(limit);
  let scored = 0; const errors = [];
  for (const c of customers) {
    if (!c.features || !Object.keys(c.features).length) continue;
    try {
      const result = await mlPredict(type, c.features, false);
      await Prediction.create({ organizationId: req.orgId, customerId: c._id, modelType: type, result, modelVersion: result.model_version, createdBy: req.user.id });
      if (type === "segment") { c.segment = result.segment; await c.save(); }
      scored++;
    } catch (e) {
      errors.push(`${c.externalCustomerId}: ${e.message}`);
      if (errors.length >= 3) break; // stop early on systematic failures (e.g. wrong features or untrained model)
    }
  }
  res.json({ scored, attempted: customers.length, errors });
}));

// POST /predictions/:type  body: { features?, customerId?, explain? }
// With customerId, stored customer features are used and the result is saved on the customer.
r.post("/:type", authorize("admin", "analyst"), wrap(async (req, res) => {
  const { type } = req.params;
  if (!TYPES.includes(type)) return res.status(400).json({ error: `type must be one of ${TYPES.join(", ")}` });
  let { features, customerId, explain } = req.body || {};
  let customer = null;
  if (customerId) {
    customer = await Customer.findOne({ _id: customerId, organizationId: req.orgId });
    if (!customer) return res.status(404).json({ error: "Customer not found" });
    features = { ...customer.features, ...(features || {}) };
  }
  if (!features || typeof features !== "object") return res.status(400).json({ error: "features (or customerId) required" });

  const result = await mlPredict(type, features, Boolean(explain));
  const saved = await Prediction.create({
    organizationId: req.orgId, customerId: customer?._id, modelType: type, result,
    modelVersion: result.model_version, createdBy: req.user.id,
  });
  if (customer && type === "segment") { customer.segment = result.segment; await customer.save(); }
  res.json({ id: saved.id, ...result });
}));

r.get("/:id", wrap(async (req, res) => {
  const p = await Prediction.findOne({ _id: req.params.id, organizationId: req.orgId });
  p ? res.json(p) : res.status(404).json({ error: "Prediction not found" });
}));

export const modelsRouter = Router();
modelsRouter.get("/metrics", wrap(async (req, res) => {
  const all = await mlModels();
  res.json(Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.trained ? { trained: true, ...v.metadata } : v])));
}));
modelsRouter.get("/schemas", wrap(async (req, res) => {
  const all = await mlModels();
  res.json(Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.trained ? v.schema : null])));
}));
modelsRouter.get("/versions", wrap(async (req, res) => {
  const all = await mlModels();
  res.json(Object.entries(all).map(([k, v]) => ({ model: k, trained: v.trained, version: v.metadata?.version, trainedAt: v.metadata?.trained_at })));
}));

export default r;
