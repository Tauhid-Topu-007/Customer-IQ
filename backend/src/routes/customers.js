import { Router } from "express";
import { Customer } from "../models/index.js";
import { authorize } from "../middleware/auth.js";
import { wrap } from "../middleware/error.js";

const r = Router();
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

r.get("/", wrap(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 25);
  const q = { organizationId: req.orgId };
  if (req.query.segment) q.segment = String(req.query.segment);
  if (req.query.search) q.externalCustomerId = new RegExp(esc(req.query.search), "i");
  const [items, total] = await Promise.all([
    Customer.find(q).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Customer.countDocuments(q),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
}));

r.get("/:id", wrap(async (req, res) => {
  const c = await Customer.findOne({ _id: req.params.id, organizationId: req.orgId });
  c ? res.json(c) : res.status(404).json({ error: "Customer not found" });
}));

r.post("/", authorize("admin", "analyst"), wrap(async (req, res) => {
  const { externalCustomerId, email, features } = req.body || {};
  const c = await Customer.create({ organizationId: req.orgId, externalCustomerId, email, features });
  res.status(201).json(c);
}));

r.put("/:id", authorize("admin", "analyst"), wrap(async (req, res) => {
  const { email, features, segment } = req.body || {};
  const c = await Customer.findOneAndUpdate({ _id: req.params.id, organizationId: req.orgId },
    { $set: { ...(email !== undefined && { email }), ...(features && { features }), ...(segment && { segment }) } }, { new: true });
  c ? res.json(c) : res.status(404).json({ error: "Customer not found" });
}));

r.delete("/:id", authorize("admin"), wrap(async (req, res) => {
  const c = await Customer.findOneAndDelete({ _id: req.params.id, organizationId: req.orgId });
  c ? res.json({ ok: true }) : res.status(404).json({ error: "Customer not found" });
}));

export default r;
