import { Router } from "express";
import { Customer, Prediction } from "../models/index.js";
import { wrap } from "../middleware/error.js";

const r = Router();

r.get("/overview", wrap(async (req, res) => {
  const org = req.orgId;
  const [totalCustomers, segments, preds] = await Promise.all([
    Customer.countDocuments({ organizationId: org }),
    Customer.aggregate([{ $match: { organizationId: org, segment: { $ne: null } } }, { $group: { _id: "$segment", count: { $sum: 1 } } }]),
    Prediction.aggregate([{ $match: { organizationId: org } }, { $group: { _id: "$modelType", count: { $sum: 1 } } }]),
  ]);
  res.json({ totalCustomers, segments: segments.map((s) => ({ segment: s._id, count: s.count })), predictionsByModel: preds.map((p) => ({ model: p._id, count: p.count })) });
}));

r.get("/segments", wrap(async (req, res) => {
  const rows = await Customer.aggregate([
    { $match: { organizationId: req.orgId, segment: { $ne: null } } },
    { $group: { _id: "$segment", customers: { $sum: 1 }, revenue: { $sum: { $ifNull: ["$features.monetary", 0] } } } },
    { $sort: { revenue: -1 } },
  ]);
  res.json(rows.map((x) => ({ segment: x._id, customers: x.customers, revenue: x.revenue })));
}));

// Risk distribution from the latest saved prediction of each customer for a model type (churn | purchase).
r.get("/risk/:type", wrap(async (req, res) => {
  const type = req.params.type === "purchase" ? "purchase" : "churn";
  const rows = await Prediction.aggregate([
    { $match: { organizationId: req.orgId, modelType: type, customerId: { $ne: null } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: "$customerId", level: { $first: "$result.risk_level" } } },
    { $group: { _id: "$level", count: { $sum: 1 } } },
  ]);
  res.json(rows.map((x) => ({ level: x._id, count: x.count })));
}));

export default r;
