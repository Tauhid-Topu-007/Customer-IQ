import { useEffect, useState } from "react";
import api, { errMsg } from "../services/api.js";
import { Empty, Notice, PageHead, Panel } from "../components/ui.jsx";

export default function Datasets() {
  const [list, setList] = useState([]);
  const [msg, setMsg] = useState(null);
  const [preview, setPreview] = useState(null);
  const load = () => api.get("/datasets").then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const run = async (fn, ok) => {
    setMsg(null);
    try { const r = await fn(); setMsg({ kind: "info", text: ok(r.data) }); await load(); }
    catch (e) { setMsg({ kind: "error", text: errMsg(e) }); }
  };
  const upload = (e) => {
    const file = e.target.files[0]; if (!file) return;
    const fd = new FormData(); fd.append("file", file);
    run(() => api.post("/datasets/upload", fd), () => `Uploaded ${file.name}. Validate it next.`);
    e.target.value = "";
  };
  const showPreview = async (id) => setPreview((await api.get(`/datasets/${id}`)).data);

  return (
    <>
      <PageHead title="Data">Upload a CSV with one row per customer. Include a customer id column; other numeric columns become model inputs (for example recency_days, frequency, monetary).</PageHead>
      <Panel className="mb-5">
        <label className="label" htmlFor="csv">CSV file (up to 25 MB)</label>
        <input id="csv" type="file" accept=".csv" onChange={upload} className="text-sm" />
      </Panel>
      {msg && <div className="mb-5"><Notice kind={msg.kind}>{msg.text}</Notice></div>}
      {list.length === 0 ? <Empty>No datasets uploaded yet.</Empty> : (
        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full"><thead><tr><th className="th">Name</th><th className="th">Status</th><th className="th">Rows</th><th className="th">Issues</th><th className="th">Actions</th></tr></thead>
            <tbody>{list.map((d) => (
              <tr key={d._id}>
                <td className="td">{d.originalName}</td><td className="td">{d.status}</td><td className="td">{d.rows ?? "-"}</td>
                <td className="td max-w-xs text-muted">{d.issues?.slice(0, 3).join("; ") || "-"}</td>
                <td className="td"><div className="flex flex-wrap gap-2">
                  <button className="btn-quiet" onClick={() => run(() => api.post(`/datasets/${d._id}/validate`, {}), (r) => `Validation finished: ${r.dataset.status}.`)}>Validate</button>
                  <button className="btn-quiet" disabled={d.status !== "validated"} onClick={() => run(() => api.post(`/datasets/${d._id}/process`, {}), (r) => `Imported ${r.imported} new and updated ${r.updated} customers.`)}>Import customers</button>
                  <button className="btn-quiet" onClick={() => showPreview(d._id)}>Preview</button>
                </div></td>
              </tr>))}</tbody></table>
        </div>)}
      {preview && (
        <Panel title={`Preview: ${preview.dataset.originalName}`} className="mt-5">
          <div className="overflow-x-auto"><table className="w-full"><thead><tr>{Object.keys(preview.preview[0] || {}).map((c) => <th key={c} className="th">{c}</th>)}</tr></thead>
            <tbody>{preview.preview.map((r, i) => <tr key={i}>{Object.values(r).map((v, j) => <td key={j} className="td">{v}</td>)}</tr>)}</tbody></table></div>
        </Panel>)}
    </>
  );
}
