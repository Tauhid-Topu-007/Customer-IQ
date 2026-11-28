import { useEffect, useState } from "react";
import api, { errMsg } from "../services/api.js";
import { Notice, PageHead, Panel } from "../components/ui.jsx";

const fmt = (v) => (typeof v === "number" ? v.toFixed(3) : String(v));

export default function Models() {
  const [m, setM] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api.get("/models/metrics").then((r) => setM(r.data)).catch((e) => setErr(errMsg(e))); }, []);
  if (err) return <Notice kind="error">{err}</Notice>;
  if (!m) return <p className="text-muted">Loading…</p>;
  return (
    <>
      <PageHead title="Models">What each model was trained on and how it scored on data held out in time (or, for the Telco benchmark, held out at random).</PageHead>
      <div className="grid gap-5 lg:grid-cols-2">
        {Object.entries(m).map(([name, v]) => (
          <Panel key={name} title={name}>
            {!v.trained ? <p className="text-muted">Not trained yet.</p> : (<>
              <p className="text-sm text-muted">{v.dataset} · {v.algorithm || `k=${v.k}`} · v{v.version}</p>
              {v.test_metrics && <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">{Object.entries(v.test_metrics).map(([k, x]) => (
                <div key={k}><dt className="text-muted">{k.replace(/_/g, " ")}</dt><dd className="font-semibold">{fmt(x)}</dd></div>))}</dl>}
              {v.note && <p className="mt-3 text-sm text-muted">{v.note}</p>}
            </>)}
          </Panel>))}
      </div>
    </>
  );
}
