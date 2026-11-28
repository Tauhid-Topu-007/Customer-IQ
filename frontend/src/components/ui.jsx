export const PageHead = ({ title, children }) => (
  <header className="mb-6 max-w-2xl">
    <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
    {children && <p className="mt-1 text-muted">{children}</p>}
  </header>
);

export const Panel = ({ title, children, className = "" }) => (
  <section className={`rounded-lg border border-line bg-white p-5 ${className}`}>
    {title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}
    {children}
  </section>
);

const COLORS = { high: "bg-risk-high/10 text-risk-high", medium: "bg-risk-medium/10 text-risk-medium", low: "bg-risk-low/10 text-risk-low" };
export const RiskBadge = ({ level }) => (
  <span className={`rounded px-2 py-0.5 text-sm font-semibold ${COLORS[level] || "bg-line text-muted"}`}>{level}</span>
);

export const Notice = ({ kind = "info", children }) => (
  <p role={kind === "error" ? "alert" : "status"}
    className={`rounded-md border px-3 py-2 text-sm ${kind === "error" ? "border-risk-high/40 bg-risk-high/5 text-risk-high" : "border-line bg-pine-soft text-pine-dark"}`}>{children}</p>
);

export const Empty = ({ children }) => <p className="rounded-md border border-dashed border-line px-4 py-6 text-center text-muted">{children}</p>;
