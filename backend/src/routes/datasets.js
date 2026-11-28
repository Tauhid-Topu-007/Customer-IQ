import { Router } from "express";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { parse } from "csv-parse/sync";
import { Customer, Dataset } from "../models/index.js";
import { authorize } from "../middleware/auth.js";
import { wrap } from "../middleware/error.js";

const UPLOAD_DIR = path.resolve("uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const MAX_MB = 25;
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + ".csv"), // never trust the client file name
  }),
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => (/\.csv$/i.test(file.originalname) ? cb(null, true) : cb(new Error("Only .csv files are supported"))),
});

const r = Router();
const readCsv = (p) => parse(fs.readFileSync(p), { columns: true, skip_empty_lines: true, trim: true, bom: true });

r.post("/upload", authorize("admin", "analyst"), upload.single("file"), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Attach a CSV file in the 'file' field" });
  const ds = await Dataset.create({
    organizationId: req.orgId, name: req.body.name || req.file.originalname, originalName: req.file.originalname,
    path: req.file.path, sizeBytes: req.file.size, createdBy: req.user.id,
  });
  res.status(201).json(ds);
}));

r.get("/", wrap(async (req, res) => res.json(await Dataset.find({ organizationId: req.orgId }).sort({ createdAt: -1 }))));
r.get("/:id", wrap(async (req, res) => {
  const ds = await Dataset.findOne({ _id: req.params.id, organizationId: req.orgId });
  if (!ds) return res.status(404).json({ error: "Dataset not found" });
  const preview = readCsv(ds.path).slice(0, 10);
  res.json({ dataset: ds, preview });
}));

// Validation: a customer id column is required; reports missing values and duplicate ids.
r.post("/:id/validate", authorize("admin", "analyst"), wrap(async (req, res) => {
  const ds = await Dataset.findOne({ _id: req.params.id, organizationId: req.orgId });
  if (!ds) return res.status(404).json({ error: "Dataset not found" });
  const rows = readCsv(ds.path);
  const cols = rows.length ? Object.keys(rows[0]) : [];
  const idCol = req.body?.idColumn || cols.find((c) => /customer.*id|^id$/i.test(c));
  const issues = [];
  if (!rows.length) issues.push("File has no data rows");
  if (!idCol || !cols.includes(idCol)) issues.push("No customer id column found; pass idColumn");
  else {
    const ids = rows.map((x) => x[idCol]);
    if (ids.some((v) => !v)) issues.push(`Column ${idCol} has empty values`);
    if (new Set(ids).size !== ids.length) issues.push(`Column ${idCol} has duplicate values`);
  }
  for (const c of cols) {
    const missing = rows.filter((x) => x[c] === "" || x[c] == null).length;
    if (missing) issues.push(`Column ${c}: ${missing} missing values`);
  }
  Object.assign(ds, { rows: rows.length, columns: cols, issues, status: issues.some((i) => /id column|no data|empty|duplicate/i.test(i)) ? "invalid" : "validated" });
  await ds.save();
  res.json({ dataset: ds, idColumn: idCol });
}));

// Processing: imports rows as customers. Numeric columns are stored as model input features.
r.post("/:id/process", authorize("admin", "analyst"), wrap(async (req, res) => {
  const ds = await Dataset.findOne({ _id: req.params.id, organizationId: req.orgId });
  if (!ds) return res.status(404).json({ error: "Dataset not found" });
  if (ds.status !== "validated") return res.status(409).json({ error: "Validate the dataset first (status must be 'validated')" });
  const rows = readCsv(ds.path);
  const idCol = req.body?.idColumn || ds.columns.find((c) => /customer.*id|^id$/i.test(c));
  const emailCol = ds.columns.find((c) => /^e-?mail$/i.test(c));
  const ops = rows.map((row) => {
    const features = {};
    for (const [k, v] of Object.entries(row)) {
      if (k === idCol || k === emailCol) continue;
      features[k] = v !== "" && !Number.isNaN(Number(v)) ? Number(v) : v;
    }
    return { updateOne: {
      filter: { organizationId: req.orgId, externalCustomerId: String(row[idCol]) },
      update: { $set: { features, datasetId: ds.id, ...(emailCol && { email: row[emailCol] }) } },
      upsert: true,
    } };
  });
  const result = await Customer.bulkWrite(ops);
  ds.status = "processed";
  await ds.save();
  res.json({ dataset: ds, imported: result.upsertedCount, updated: result.modifiedCount });
}));

export default r;
