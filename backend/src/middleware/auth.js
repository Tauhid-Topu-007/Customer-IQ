import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/index.js";

export async function protect(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Authentication required" });
  try {
    const { sub } = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(sub);
    if (!user) return res.status(401).json({ error: "User no longer exists" });
    req.user = user;
    req.orgId = user.organizationId; // every query MUST be scoped by req.orgId (tenant isolation)
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: "Insufficient permissions" });
