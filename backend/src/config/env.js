const required = ["MONGODB_URI", "JWT_SECRET"];
for (const k of required) {
  if (!process.env[k]) throw new Error(`Missing required env var ${k} (copy .env.example to .env)`);
}
export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpires: process.env.JWT_EXPIRES_IN || "7d",
  mlUrl: process.env.ML_SERVICE_URL || "http://localhost:8000",
  mlKey: process.env.ML_INTERNAL_KEY || "",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
};
