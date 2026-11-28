import mongoose from "mongoose";
const { Schema, model } = mongoose;
const oid = Schema.Types.ObjectId;

export const Organization = model("Organization", new Schema(
  { name: { type: String, required: true, trim: true }, plan: { type: String, default: "free" } },
  { timestamps: true }));

export const User = model("User", new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["admin", "analyst", "viewer"], default: "viewer" },
  organizationId: { type: oid, ref: "Organization", required: true, index: true },
}, { timestamps: true }));

export const Customer = model("Customer", new Schema({
  organizationId: { type: oid, ref: "Organization", required: true, index: true },
  externalCustomerId: { type: String, required: true },
  email: String,
  segment: String,
  features: { type: Schema.Types.Mixed, default: {} }, // model input features (e.g. recency_days, frequency, monetary)
  datasetId: { type: oid, ref: "Dataset" },
}, { timestamps: true }).index({ organizationId: 1, externalCustomerId: 1 }, { unique: true }));

export const Dataset = model("Dataset", new Schema({
  organizationId: { type: oid, required: true, index: true },
  name: String, originalName: String, path: String, sizeBytes: Number,
  rows: Number, columns: [String],
  status: { type: String, enum: ["uploaded", "validated", "invalid", "processed"], default: "uploaded" },
  issues: [String],
  createdBy: { type: oid, ref: "User" },
}, { timestamps: true }));

export const Prediction = model("Prediction", new Schema({
  organizationId: { type: oid, required: true, index: true },
  customerId: { type: oid, ref: "Customer" },
  modelType: { type: String, enum: ["churn", "clv", "purchase", "segment"], required: true },
  result: Schema.Types.Mixed,
  modelVersion: String,
  createdBy: { type: oid, ref: "User" },
}, { timestamps: true }));
