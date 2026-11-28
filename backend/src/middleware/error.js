export const notFound = (req, res) => res.status(404).json({ error: "Not found" });
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.name === "ValidationError" || err.name === "CastError") return res.status(400).json({ error: err.message });
  if (err.code === 11000) return res.status(409).json({ error: "Duplicate record" });
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : "Internal server error" });
};
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
