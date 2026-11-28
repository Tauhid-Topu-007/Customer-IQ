import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import api, { errMsg } from "../services/api.js";
import { Notice, PageHead, Panel, RiskBadge } from "../components/ui.jsx";
import ShapBars from "../components/ShapBars.jsx";

const COPY = {
  churn: { title: "Churn risk", lead: "How likely a customer is to leave, with the factors behind the score. The trained benchmark uses the IBM Telco dataset, so it fits subscription-style data, not e-commerce orders." },
  clv: { title: "Future value", lead: "Expected revenue from this customer over the model's prediction horizon (not their past spend)." },
  purchase: { title: "Repeat purchase", lead: "How likely this customer is to buy again within the model's prediction horizon." },
};

export default function Predict({ type }) {
  const [schema, setSchema] = useState(undefined);
  const [form, setForm] = useState({});
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const copy = COPY[type];

  useEffect(() => {
    setRes(null); setErr(""); setForm({}); setCustomerId("");
    api.get("/models/schemas").then((r) => setSchema(r.data[type === "clv" ? "clv" : type] ?? null)).catch((e) => { setErr(errMsg(e)); setSchema(null); });
    api.get("/customers", { params: { limit: 100 } }).then((r) => setCustomers(r.data.items));
  }, [type]);

  const numeric = useMemo(() => new Set(schema?.numeric || []), [schema]);
  const pick = (id) => {
    setCustomerId(id);
    const c = customers.find((x) => x._id === id);
    if (c) setForm({ ...form, ...Object.fromEntries(Object.entries(c.features || {}).map(([k, v]) => [k, String(v)])) });
  };

  async function submit(e) {
    e.preventDefault(); setErr(""); setBusy(true); setRes(null);
    const features = Object.fromEntries(schema.features.map((k) => [k, numeric.has(k) ? (form[k] === "" || form[k] == null ? null : Number(form[k])) : form[k]]));
    try { setRes((await api.post(`/predictions/${type}`, { features, customerId: customerId || undefined, explain: true })).data); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHead title={copy.title}>{copy.lead}</PageHead>
      {schema === undefined && <p className="text-muted">Loading…</p>}
      {schema === null && <Notice kind="error">{err || `No trained ${type} model yet. Train it with the scripts in ml-service/training (see README), then restart the ML service.`}</Notice>}
      {schema && (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <Panel title="Customer details">
            <form onSubmit={submit} className="space-y-3">
              {customers.length > 0 && (
                <div><label className="label" htmlFor="cust">Fill from a customer</label>
                  <select id="cust" className="field" value={customerId} onChange={(e) => pick(e.target.value)}>
                    <option value="">Enter values manually</option>
                    {customers.map((c) => <option key={c._id} value={c._id}>{c.externalCustomerId}</option>)}
                  </select></div>)}
              <div className="grid gap-3 sm:grid-cols-2">
                {schema.features.map((k) => (
                  <div key={k}><label className="label" htmlFor={k}>{k.replace(/_/g, " ")}</label>
                    {schema.categories?.[k] ? (
                      <select id={k} className="field" required value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })}>
                        <option value="" disabled>Select…</option>{schema.categories[k].map((v) => <option key={v}>{v}</option>)}
                      </select>
                    ) : <input id={k} className="field" type="number" step="any" value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
                  </div>))}
              </div>
              <button className="btn" disabled={busy}>{busy ? "Scoring…" : "Score customer"}</button>
              {err && <Notice kind="error">{err}</Notice>}
            </form>
          </Panel>
          {res && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
              <Panel title="Result">
                {res.probability != null && <p className="flex items-center gap-3"><span className="font-display text-4xl font-bold">{(res.probability * 100).toFixed(1)}%</span><RiskBadge level={res.risk_level} /></p>}
                {res.predicted_future_revenue != null && <p className="font-display text-4xl font-bold">R$ {res.predicted_future_revenue.toFixed(2)}<span className="ml-2 text-base font-normal text-muted">over {res.horizon_days} days</span></p>}
                <p className="mt-1 text-sm text-muted">Model version {res.model_version}. Scores are model estimates, not guarantees.</p>
                {res.explanation?.top_factors && <div className="mt-5"><h3 className="mb-2 font-semibold">What drove this score</h3><ShapBars factors={res.explanation.top_factors} /></div>}
                {res.explanation?.error && <p className="mt-4 text-sm text-muted">{res.explanation.error}</p>}
              </Panel>
            </motion.div>)}
        </div>)}
    </>
  );
}
