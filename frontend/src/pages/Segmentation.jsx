import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api, { errMsg } from "../services/api.js";
import { Empty, Notice, PageHead, Panel } from "../components/ui.jsx";

// Starting points defined by business rules, not learned by a model. Test them before relying on them.
const PLAYBOOK = {
  Champions: "Reward with early access; ask for reviews and referrals.",
  "Loyal Customers": "Offer bundles and a loyalty tier to raise order value.",
  "Potential Loyalists": "Nudge toward a second and third purchase with a relevant follow-up.",
  "New Customers": "Send a welcome sequence and make the second order easy.",
  "At Risk": "Run a win-back message before they go quiet; compare against a holdout group.",
  Hibernating: "Try one low-cost reactivation message; stop contact if there is no response.",
};

export default function Segmentation() {
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.get("/analytics/segments").then((r) => setRows(r.data));
  useEffect(() => { load(); }, []);

  async function run() {
    setBusy(true); setMsg(null);
    try {
      const { data } = await api.post("/predictions/batch/segment", { limit: 500 });
      setMsg({ kind: data.errors.length ? "error" : "info", text: `Segmented ${data.scored} of ${data.attempted} customers.${data.errors.length ? " " + data.errors[0] : ""}` });
      await load();
    } catch (e) { setMsg({ kind: "error", text: errMsg(e) }); } finally { setBusy(false); }
  }

  return (
    <>
      <PageHead title="Segments">Groups of customers by how recently, how often and how much they buy. Segmenting needs recency_days, frequency and monetary on each customer.</PageHead>
      <div className="mb-5"><button className="btn" onClick={run} disabled={busy}>{busy ? "Segmenting…" : "Segment up to 500 customers"}</button></div>
      {msg && <div className="mb-5"><Notice kind={msg.kind}>{msg.text}</Notice></div>}
      {rows.length === 0 ? <Empty>No segmented customers yet.</Empty> : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Panel title="Customers and revenue by segment">
            <div className="h-72"><ResponsiveContainer><BarChart data={rows}><CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="segment" tick={{ fontSize: 11 }} /><YAxis yAxisId="l" tick={{ fontSize: 12 }} /><YAxis yAxisId="r" orientation="right" tick={{ fontSize: 12 }} />
              <Tooltip /><Legend />
              <Bar yAxisId="l" dataKey="customers" fill="#12595B" /><Bar yAxisId="r" dataKey="revenue" fill="#B7791F" name="revenue (monetary)" />
            </BarChart></ResponsiveContainer></div>
          </Panel>
          <Panel title="Suggested actions">
            <ul className="space-y-3">{rows.map((r) => (
              <li key={r.segment}><p className="font-semibold">{r.segment}</p><p className="text-sm text-muted">{PLAYBOOK[r.segment] || "No playbook entry."}</p></li>))}</ul>
            <p className="mt-4 text-sm text-muted">Whether a campaign changes behaviour can only be measured with a control group; these scores alone cannot show that.</p>
          </Panel>
        </div>)}
    </>
  );
}
