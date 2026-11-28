import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { Organization, User } from "../models/index.js";
import { protect } from "../middleware/auth.js";
import { wrap } from "../middleware/error.js";

const r = Router();
const sign = (u) => jwt.sign({ sub: u.id }, env.jwtSecret, { expiresIn: env.jwtExpires });
const pub = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, organizationId: u.organizationId });

r.post("/register", wrap(async (req, res) => {
  const { name, email, password, organizationName } = req.body || {};
  if (!name || !email || !password || password.length < 8)
    return res.status(400).json({ error: "name, email and a password of 8+ characters are required" });
  if (await User.findOne({ email: String(email).toLowerCase() })) return res.status(409).json({ error: "Email already registered" });
  // registration creates a new organization; the registrant becomes its admin
  const org = await Organization.create({ name: organizationName || `${name}'s organization` });
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: "admin", organizationId: org.id });
  res.status(201).json({ token: sign(user), user: pub(user) });
}));

r.post("/login", wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const user = await User.findOne({ email: String(email || "").toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(String(password || ""), user.passwordHash)))
    return res.status(401).json({ error: "Invalid email or password" });
  res.json({ token: sign(user), user: pub(user) });
}));

r.get("/me", protect, (req, res) => res.json({ user: pub(req.user) }));
r.post("/logout", protect, (req, res) => res.json({ ok: true })); // stateless JWT: the client discards the token

export default r;
